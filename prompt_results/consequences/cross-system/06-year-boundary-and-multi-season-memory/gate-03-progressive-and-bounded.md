# Gate 3 — Progressive and bounded

- **Verdict: Partially functional (source-verified).**
- **Evidence class:** source-verified.
- **Question:** do legacy effects age and compound under clamps with no unbounded carry or instant reset?

## Trace tuple

| Element | Detail |
|---|---|
| Public tool/action and schema | Same triggers as gate 1; `advance_one_day`/`end_phase` advance the aging clock; `get_observation` reads the resulting state. |
| Registration / availability | As gate 1. |
| Handler | `tools/registry/field-work.ts`, `tools/registry/perennial-blocks.ts`, `tools/registry/finance.ts`, `tools/livestock/livestock.ts`. |
| Engine mutation | Aging writers: `agronomy.ts` (`advanceWeedSeedbank` +0.06/day escape, +0.01/day idle, −0.05 cover, −0.18 control; `decayHerbicideCarryover` rate `min(0.5, 0.02 + OM*0.006)` per day; compaction `*0.999`/`*1`), `soil-grading.ts` clamps (`compactionUplift` max 0.25, `compactionYieldFactor` floor 0.75, `deepCompactionCarryover` clamp [0,1] and 10-year cap), `yield.ts#soilMemoryYieldFactor` (bounded terms), `livestock-disease.ts#advanceHerdDisease` (decrement days, recovery decay), `perennial-blocks.ts` (age factor clamped 0.6..1.2; biennial bonus −0.18 max), `finance.ts`/`credit.ts` (interest accrual; overdraft fee once per year). |
| Scheduler / Night caller | Tick systems `agronomy`, `livestock`, `apiary`, `markets`, `finance` run every tick for the fixed set; Night-only blocks guard `phase === 'night'`. |
| Persisted state | Same field/state list as gate 2; all values are clamped in-code before persistence. |
| Observation / alert | `weedManagementAlerts` (stage medium/large; separate projection alert), `deepCompactionCarryoverAlerts`, `perennialBlockAlerts` (late severity escalates at >30 days), `withdrawal` count, payable wall. |
| Recovery action | Paid control/rip/prune/treat/repay; see gate 7. |
| Buyer / disposal gate | Gates read the bounded state (e.g. `livestockSaleGate`, `soilGradingQualityFactor`, `perennialBlockFactor`). |
| Ledger / NAV settlement | Bounded effects price valuation but never create an unbounded posting; obligations are per-source/year; interest accrues daily. |
| Exact source symbols | `engine/soil.ts#advanceWeedSeedbank`, `#decayHerbicideCarryover`, `#projectWeedSeedbank`; `engine/soil-grading.ts#compactionUplift`, `#deepCompactionCarryover`; `engine/yield.ts#soilMemoryYieldFactor`; `engine/agronomy.ts`; `engine/livestock-disease.ts#advanceHerdDisease`; `engine/perennial-blocks.ts#perennialBlockFactor`; `engine/credit.ts#applyOverdraftDistress`. |

## Bounds verified

| Effect | Bound |
|---|---|
| Weed seedbank | `advanceWeedSeedbank` clamps to [0,1]; daily growth/control rates fixed; `projectWeedSeedbank` iterates per season and rounds |
| Herbicide carryover | exponential decay with daily rate capped at 0.5; clamp [0,1] |
| Surface compaction | `compactionYieldFactor` floor 0.75; `compactionUplift` max 0.25 per event; `soilGradingQualityFactor` clamps wet uplift sum to [0,1] |
| Deep compaction | carry helper clamps [0,1], `yearsElapsed` capped at 10; grading penalty 0.08 max; NAV penalty 0.08 max |
| Soil memory | `soilMemoryYieldFactor` bounded [0,1]; weed 15%, carryover 10%, P stratification 16%, erosion 15% caps |
| Perennial | factor clamped [0.6,1.2]; yield grade thresholds fixed; biennial max 18%; frost injury max 50% drag; harvest history bounded `MAX_BLOCK_YIELD_HISTORY` |
| Disease | `daysRemaining` decrements; severity floor 0.1; prevalence bounded 0..100; recovery decay fixed |
| Obligations/interest | once-per-source-per-year marker; daily interest at bounded rate; no compounding beyond posted balances |
| Standing | clamp 0..100; complaint deltas bounded by published magnitude band |

## Gaps

- **F-02 (Medium):** `apiary-quality.ts#advanceHoneyStorage` resets `days` to 1 on day 1, so honey spoilage does not compound continuously across the year boundary (an instant reset, inside a clamp-heavy mechanism).
- **F-03 (Medium):** the documented 0.90 annual deep-compaction persistence is computed in `deepCompactionCarryover` for the alert only and is not applied to `field.deepCompaction`; the persisted value therefore carries at 100%, while the readout claims 90%.
- **Note:** `advanceWeedSeedbank` is always called with `controlled: false` in the tick; control only arrives through tool operations, so an untended field trends monotonically toward the clamp (bounded, but one-way).
