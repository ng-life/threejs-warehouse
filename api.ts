import { gateway } from "./gateway";
import { entries, labels, status } from "./inventory";
import { DatabaseSync } from "node:sqlite";
import { homedir } from "node:os";
import { join } from "node:path";
import type { Connect } from "vite";
import { readLayout } from "./inventory";
let db: DatabaseSync;
export const api: Connect.NextHandleFunction = async (req, res, next) => {
  const path = req.url?.split("?")[0] || "";
  if (!path.startsWith("/api/warehouses/")) return next();
  const tags = path.endsWith("/tags");
  const adapter = path.endsWith("/gateway");
  const id = path.slice(16, adapter ? -8 : tags ? -5 : undefined);
  function reply(status: number, data: unknown = {}) {
    res.writeHead(status, {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    });
    res.end(JSON.stringify(data));
  }
  if (!/^[a-f0-9]{32}$/.test(id)) return reply(404);
  if (req.headers["sec-fetch-site"] === "cross-site") return reply(403);
  try {
    if (adapter) return await gateway(req, id, reply);
    if (!db) {
      db = new DatabaseSync(
        process.env.WAREHOUSE_DB || join(homedir(), ".warehouse.sqlite"),
      );
      db.exec(
        "CREATE TABLE IF NOT EXISTS warehouses(id TEXT PRIMARY KEY,name TEXT NOT NULL,objects TEXT NOT NULL,revision INTEGER NOT NULL)",
      );
    }
    if (tags && req.method !== "GET") return reply(405);
    if (req.method === "GET") {
      const row = db
        .prepare("SELECT name,objects,revision FROM warehouses WHERE id=?")
        .get(id);
      if (tags && row) {
        const devices = entries(readLayout(String(row.objects)))
          .filter((v) => v.c.tag)
          .map(({ c, id }) => ({
            ...c.tag,
            bin: id,
            state: labels[status(c)],
            name: c.inventory?.name || "",
            sku: c.inventory?.sku || "",
            qty: c.inventory?.qty || 0,
          }));
        return reply(200, { revision: row.revision, devices });
      }
      return row
        ? reply(200, { ...row, id, objects: JSON.parse(String(row.objects)) })
        : reply(404);
    }
    if (req.method !== "PUT") return reply(405);
    if (!req.headers["content-type"]?.startsWith("application/json"))
      return reply(415);
    let size = 0;
    const chunks: Buffer[] = [];
    for await (const chunk of req) {
      size += chunk.length;
      if (size > 5 * 1024 * 1024) return reply(413);
      chunks.push(chunk);
    }
    const { name, objects, revision } = JSON.parse(
      Buffer.concat(chunks).toString(),
    );
    if (
      typeof name !== "string" ||
      !name.trim() ||
      name.length > 24 ||
      !Array.isArray(objects) ||
      !Number.isSafeInteger(revision) ||
      revision < 0
    )
      return reply(400);
    const json = JSON.stringify(objects);
    readLayout(json);
    const result =
      revision === 0
        ? db
            .prepare("INSERT OR IGNORE INTO warehouses VALUES(?,?,?,1)")
            .run(id, name, json)
        : db
            .prepare(
              "UPDATE warehouses SET name=?,objects=?,revision=revision+1 WHERE id=? AND revision=?",
            )
            .run(name, json, id, revision);
    return result.changes ? reply(200, { revision: revision + 1 }) : reply(409);
  } catch (e) {
    return reply(e instanceof Error && "code" in e ? 500 : 400);
  }
};
