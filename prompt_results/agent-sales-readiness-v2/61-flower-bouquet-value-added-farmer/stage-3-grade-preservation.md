# Stage 3 — Grade preservation

Intent: the finished bouquet inherits the source flower grade, and a cull-input bouquet must price below a sound-input bouquet (`lat.md/flowers#Quality, storage, and postharvest`, `lat.md/crops#Crops and soil#Crop quality and rotation memory`).

**Probe:** `bun src/farmbench/cli.ts run --seed 1`, five attempts, seed 1. **Observed ledger delta:** none observable (injected `EIO` in CLI modules before dispatch). The numeric check below is a **runtime-probed pure-helper execution** (not a dispatcher probe, no ledger effect).

**Source symbols inspected:** `processValueAddedBatch` (`engine/value-added-processing.ts:762-770`), `GRADE_DISCOUNTS`/`CANONICAL_GRADE_DISCOUNTS`/`DEFAULT_GRADE_DISCOUNT` (`engine/grade-discounts.ts:21-83`), `qualityAdjustedPriceCents` (`engine/market-sale-paths.ts:158-166`), `GRADE_MULTIPLIERS`/`gradeMultiplier` (`:305-320`), `FLOWER_GRADES` (`engine/flower-contract.ts:33-39`).

- For `flowerSource` lots with a non-null grade, the output lot's `grade` is `source.grade`; non-flower lots take `profile.grade` (`value-added-processing.ts:762-767`). Ornamental `storageQuality` is also copied (`:768-770`).
- Runtime probe result: `GRADE_DISCOUNTS === CANONICAL_GRADE_DISCOUNTS === true`; florist rates `florist_a=0, florist_b=0.08, florist_c=0.22, cull=0.65`; default `0.05`. Applied to the bouquet register price 4,200c/kg this yields 4,200 / 3,864 / 3,276 / 1,470c/kg through `qualityAdjustedPriceCents` — a strict monotone ladder, not the default.
- Caller chains: `qualityAdjustedPriceCents` is called by `settledLotPriceCents` (`market-sale-paths.ts:215`) and `marketing-contracts.ts:1142`; `GRADE_DISCOUNTS` is read by `crop-quality.ts:782` (flower value factor), `elevator.ts:302`, `crop-zones.ts:978` and `quotes.ts:376`.
- Stale comment: `market-sale-paths.ts:119-122` still says the table covers "grain … apiary and grain handling" and omits ornamentals, although the object it aliases contains the four florist keys. Doc drift only; no functional defect (F-05, Low).

**Verdict:** `works` for inheritance and haircut ordering; the suspected "all flower grades fall to 5% default" defect is **not present**.

**Findings:** F-05 (stale doc comment), plus F-02 for the uncalibrated price base.
