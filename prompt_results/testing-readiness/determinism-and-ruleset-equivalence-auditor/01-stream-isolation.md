# Invariant 1 — Stream isolation

**Verdict: PASS** (`source-verified` + `runtime-probed`).

## Intent (docs)

- `lat.md/simulation.md#Determinism`: each RNG stream is addressed by `seed/stream/day/phase/index`; changing one domain must never perturb another.
- `lat.md/simulation.md#Determinism`: `uniform` frames the domain string `farmbench-rng-v2-blake2b-64`, seed and stream as a cached prefix, hashes the day/phase/index suffix with blake2b and maps the high 53 bits; no mutable generator state can leak.
- `lat.md/simulation.md#Determinism`: `rngPhaseCoordinate` folds entity identity into the phase coordinate; prefix cache is capped at 1024 with oldest-first eviction and never changes a digest.

## Source verification

- `src/farmbench/core/rng.ts#RNG_STREAMS` (line 8) enumerates **79** distinct stream names, including `weather`, `markets`, `agronomy.pest`, `agronomy.yield_noise`, `livestock`, `grid.soil`, `herd.individual` and `markets.report`.
- `src/farmbench/core/rng.ts#uniform` (line 100) delegates to the stateless `drawUniform`; `src/farmbench/core/rng.ts#rngPhaseCoordinate` (line 111) validates `yearIndex` and non-empty identity parts.
- Prefix cache keys are `JSON.stringify([seed, stream])`; the uniform cache key is length-framed over seed, stream, day, phase and index, so no key can alias another (no delimiter collision).
- No cross-stream reads exist in the draw path; every `uniform`/distribution caller supplies an explicit `RNGStream`.

## Runtime probe

Probe (seed `audit-seed`, coordinate `day=12, phase='morning', index=0`):

| Draw | Value |
|---|---|
| `weather` | `0.0017139100264710327` |
| `markets` | `0.46245725111968194` |
| `livestock` | `0.28318672536025014` |

After consuming extra draws on `weather` (index 1), `grid.soil`, `herd.individual` and `markets` (index 999):

- `weather` re-read identical;
- `markets` re-read identical (`0.46245725111968194`);
- `livestock` re-read identical;
- the three streams produced 3 distinct values at the same coordinate (`crossDomainDistinct: 3`).

## Conclusion

Stream isolation holds: domain separation is structural (stream name is part of the blake2b frame) and cache state cannot change a digest. No finding.
