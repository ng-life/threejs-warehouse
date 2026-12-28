export interface Bin {
  tag?: { id: string; lit: boolean };
  i: number;
  n: number;
  rows?: number;
  inventory?: { state: 1 | 2 | 3 | 4; name: string; sku: string; qty: number };
}
export interface Part {
  kind?: number;
  asset?: string;
  bundle?: string;
  beam?: boolean;
  y?: number;
  outline?: [number, number][];
  color?: string;
  id: number;
  name: string;
  t: number;
  x: number;
  z: number;
  angle: number;
  w: number;
  d: number;
  h: number;
  r: number;
  c: number;
  cells: Bin[];
  wParts?: number[];
  hParts?: number[];
  hidden?: boolean;
  locked?: boolean;
  stock?: boolean;
}
export interface Warehouse {
  jobs?: Job[];
  versions?: Version[];
  movements?: Movement[];
  id: string;
  name: string;
  objects: Part[];
  revision: number;
}
export interface Movement {
  at: number;
  code: string;
  sku: string;
  name: string;
  delta: number;
  after: number;
  note: string;
}
export interface Version {
  at: number;
  objects: Part[];
}
export interface PickLine {
  order: string;
  qty: number;
}
export interface Stop {
  bin: string;
  sku: string;
  name: string;
  expected: number;
  device?: string;
  lines: PickLine[];
  actual?: number;
  confirmed?: number;
}
export interface Job {
  id: string;
  kind: "pick" | "count";
  owner: string;
  at: number;
  state: "active" | "done" | "cancelled";
  stops: Stop[];
  path: { x: number; z: number }[];
  distance: number;
}
