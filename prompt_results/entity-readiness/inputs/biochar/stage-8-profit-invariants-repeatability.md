# Stage 8 — Profit, invariants and repeatability

Goal: reconcile a year of biochar cost vs yield/quality gain, repeat a second season, and confirm `assertStateInvariants` holds.

## Evidence matrix

| Item | Symbol (file:line) | Evidence |
|---|---|---|
| Cost per acre | 9,800¢ (`soil-amendments.ts:41`; catalog `soil_amendment.json:31-40`) | source-verified |
| Uptake benefit | ×1.07, capped 1.2 (`soil-amendments.ts:42`, `:73-74`, `:488-490`) | source-verified |
| Water benefit | +0.12 capped 0.3 (`soil-amendments.ts:43`, `:494-505`) | source-verified |
| N credit | 0 kg/ha for biochar (`soil-amendments.ts:44`) | source-verified |
| Duration | 730 days (`soil-amendments.ts:45`, `:179-197`) | source-verified |
| Record invariants | `invariants-extra.ts:469-484` | source-verified |
| Scoring includes costs | `finance` ledger posts; `scoreFarmRun` reads ledger/NAV (`engine/scoring.ts`) | source-verified (existence), magnitude not re-probed |

## Arithmetic (source-derived, fixed setup)

- One acre of biochar: −9,800¢ immediately, +7% uptake while active for ~730 days.
- The uptake multiplier only helps when uptake is the limiting factor. With a second same-id application the multiplier is `1.07²=1.1449` (still < 1.2); a third adds 1.225 → capped 1.2, plus a 900¢/acre penalty and 9,800¢ cost for **no** additional uptake multiplier. Water holding still rises, though: two active records give 1.24 and a third reaches the 0.3 cap (1.30), so the third is not strictly dominated - it buys +0.06 water factor for 10,700¢/acre (corrected in the enhancement pass; see BC-06).

## Assessment

Persistence across the year boundary is supported by `amendmentDurationDays` reading the authored span rather than the capped `untilDay` stamp, and by the invariant accepting the record. Repeatability is structurally possible. **Economic viability is not established** from source: no payback calculation exists for an amendment, and the benefit is a multiplicative quality term whose cash value depends on the crop and market. Runtime second-season persistence was not re-probed.

Stage verdict: **partially functional / not economically verifiable**. Findings BC-04 (inclusive end day) and BC-06 (dominated stacking).
