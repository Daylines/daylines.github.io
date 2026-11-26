// Deterministic randomness. Everything in Daylines is drawn from seeds so the
// same object always draws the same way (chunks line up, boil frames repeat).

export function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Integer hash of up to three ints -> uint32.
export function hash(a, b = 0, c = 0) {
  let h = 0x811c9dc5 ^ (a | 0);
  h = Math.imul(h, 0x01000193); h ^= b | 0;
  h = Math.imul(h, 0x01000193); h ^= c | 0;
  h = Math.imul(h, 0x01000193);
  h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15;
  return h >>> 0;
}

// Hash -> float in [0, 1).
export const hf = (a, b, c) => hash(a, b, c) / 4294967296;
