# Stage 8 — Profit, invariants and repeatability

Goal: reconcile cost against yield/quality gain, repeat a season, confirm invariants.

## Evidence matrix

| Item | Symbol (file:line) | Evidence |
|---|---|---|
| Mycorrhizal cost / benefit | 2,600¢/acre; ×1.12 for 120 d (`soil-amendments.ts:47-55`) | source-verified |
| Seed-treatment cost / benefit | 1,500¢/acre; ×1.05 for 60 d (`soil-amendments.ts:56-64`) | source-verified |
| Combined cap | 1.2 (`soil-amendments.ts:73-74`) | source-verified |
| Record invariants | `invariants-extra.ts:469-484` | source-verified |
| Authored duration survives cap | `soil-amendments.ts:179-197` | source-verified |
| Scoring reads ledger/NAV | `engine/scoring.ts#scoreFarmRun` | source-verified (existence) |

## Arithmetic (source-derived)

- Mycorrhizal + seed treatment on the same field: 1.12 × 1.05 = 1.176 (< 1.2), so both contribute.
- A 60-day seed-treatment window is ~16% of the 365-day horizon; applied at planting it expires long before late-season demand. The benefit is a flat multiplier with no demand matching, so its cash value is uncertain.

## Assessment

Records persist across the year boundary via the authored-duration path and satisfy invariants. Economic viability is **not established**. Second-season persistence was not re-probed. Stage verdict: **partially functional**.
