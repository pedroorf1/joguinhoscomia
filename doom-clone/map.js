export const LEVEL = {
  name: "FASE 1 - BASE UAC",
  wall: "#",
  player: "P",
  exit: "E",
  enemies: { "i": "imp", "d": "demon", "b": "baron" },
  pickups: { "A": "ammo", "H": "health", "S": "shotgun", "C": "chaingun", "G": "plasma" },
  rows: [
    "################################",
    "#......#........#........#.....#",
    "#.i....#.................#S....#",
    "#......#..#.A...#........#.....#",
    "#...............#........#.....#",
    "#......#..d.....#..H.....#.....#",
    "#......#........#..............#",
    "#......#........#........#.....#",
    "#..............................#",
    "#......#...C....#........#.....#",
    "#......#.................#..A..#",
    "#......#..i.....#........#.....#",
    "#...#...........#..b.....#.....#",
    "#..A...#.H......#..............#",
    "#......#........#...d....#.....#",
    "#......#........#........#.....#",
    "#..............................#",
    "#......#........#....G...#.....#",
    "#......#.................#H....#",
    "#......#....i...#........#.....#",
    "#.P.........#...#........#.....#",
    "#......#........#....A...#.....#",
    "#......#d.......#..............#",
    "#......#........#........#.....#",
    "#..............................#",
    "#..............................#",
    "#.........................i....#",
    "#..H................#......A...#",
    "#....b.........................#",
    "#............................E.#",
    "#..............................#",
    "################################"
  ]
};

export function validateLevel(map = LEVEL) {
  const rows = map.rows;
  const h = rows.length;
  if (!h) return ["mapa vazio"];
  const w = rows[0].length;
  const errors = [];
  rows.forEach((r, i) => {
    if (r.length !== w) errors.push(`linha ${i}: tamanho ${r.length} != ${w}`);
  });
  if (errors.length) return errors;
  let sx = -1, sz = -1;
  rows.forEach((r, z) => {
    const x = r.indexOf(map.player);
    if (x >= 0) { sx = x; sz = z; }
  });
  if (sx < 0) return ["jogador (P) nao encontrado"];
  const seen = new Set();
  const q = [[sx, sz]];
  seen.add(sx + "," + sz);
  while (q.length) {
    const [x, z] = q.shift();
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, nz = z + dz;
      if (nx < 0 || nz < 0 || nx >= w || nz >= h) continue;
      if (rows[nz][nx] === map.wall) continue;
      const k = nx + "," + nz;
      if (!seen.has(k)) { seen.add(k); q.push([nx, nz]); }
    }
  }
  let total = 0;
  rows.forEach(r => { for (const ch of r) if (ch !== map.wall) total++; });
  if (seen.size !== total) errors.push(`area nao conectada: ${total - seen.size} celulas inacessiveis`);
  if (!rows.some(r => r.includes(map.exit))) errors.push("saida (E) nao encontrada");
  return errors;
}
