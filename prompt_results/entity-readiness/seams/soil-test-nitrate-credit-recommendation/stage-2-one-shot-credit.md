# Stage 2 — One-shot credit

**Stage verdict: Partial.** The per-record settlement stamp is one-shot and invariant-checked, and a second settlement of the *same* record adds nothing. But the settlement logic tops the soil nitrate pool back up to its own measured value, creating phantom N, and a *second* test on the same nitrate can re-credit it. No consumer checks the settlement stamp, so the same measurement is also subtracted from the N recommendation.

## Complete trace

| Element | Source-verified detail |
|---|---|
| Public tool | No direct settlement tool; settlement is Night-internal. The enabling tool is `soil_test` (`field-work.ts:1033`). |
| Handler / mutation | `settleSoilTestNitrateCredits(state)` (`src/farmbench/engine/soil-test.ts:528-578`). For each available, unstamped test: `credit = soilTestNitrateCredit(test, clock, field.cropStand !== undefined)` (`:546-550`); `nitrateGapKgHa = max(0, credit.measuredKgHa − soil.nitrateNitrogenKgHa)` (`:552-555`); `appliedKgHa = min(credit.creditedKgHa, nitrateGapKgHa)` (`:556`); `applyNutrientFlux(soil, {applied:{nitrogenKgHa: appliedKgHa}, ...})` (`:557-563`); stamp `nitrateCreditSettlement = {creditedKgHa, settledAt}` (`:565-571`). |
| Night caller | `finance-system.ts:189` `next = settleStripTrialsNight(next, ctx.seed)` → `strip-trials.ts:333` `const credited = settleSoilTestNitrateCredits(state)`. Live Night chain confirmed. |
| Observation | `get_soil_report` (`observe.ts:946-...`) projects every test's `nitrateCredit` but does **not** project `nitrateCreditSettlement`; `soil_test` result data reports `appliedNitrateCreditKgHa` (`field-work.ts:1353`) from the submission-time credit, not the settlement. |
| Ledger effect | None — settlement mutates only `field.soil` pools; no posting, no cash move. **source-verified**. |
| Exact symbols | `soil-test.ts#settleSoilTestNitrateCredits` (`:528-578`), `#soilTestNitrateCredit` (`:485-526`), `SoilTestRecord.nitrateCreditSettlement` (`:171-174`), `assertSoilTestRecord` settlement validation (`:661-672`), `soil.ts#applyNutrientFlux` (`:767-808`). |
| Evidence class | **source-verified** (source arithmetic), no runtime probe. |

## Evidence matrix

| Claim | Evidence class | Source symbol | Finding | Gate |
|---|---|---|---|---|
| Same-record second settlement adds nothing | source-verified | guard `test.nitrateCreditSettlement !== undefined` at `:540-545` | none | Settled and durable |
| Stamp is structurally validated | source-verified | `assertSoilTestRecord` (`:661-672`): finite, ≥0, `settledAt ≥ availableAt` | none | Settled and durable |
| Settlement is Night-coupled and live | source-verified | `finance-system.ts:189` → `strip-trials.ts:333` | none | Executed |
| Settlement re-adds the measured nitrate to the pool | source-verified | `nitrateGapKgHa = measured − pool`, `applied = min(credit, gap)` (`:552-556`) | **F-01** | Settled and durable / Repeatable |
| A second test can re-credit the same nitrate | source-verified | measurement reads the pool (`measureComposite:791-794`); settlement tops it back to the measurement (`:552-556`) | **F-01** | Repeatable |
| Consumers ignore the settlement stamp | source-verified | `soilTestNitrateCredit` has no `nitrateCreditSettlement` check (`:485-526`); `observe.ts:771,953`, `registry-work-orders.ts:1620` also do not check it | **F-02** | Effective |
| Settlement never posts a ledger entry | source-verified | whole function mutates `fields` only (`:528-578`) | none (informational) | Ledger |

## Assessment

The `nitrateCreditSettlement` marker is correctly one-shot per record and survives the tick and year boundary (absolute-run-day comparison, `:1197-1201`). However, the settlement's purpose is defeated by its own arithmetic: the measurement is a *read* of `field.soil.nitrateNitrogenKgHa` at sampling time, so topping the pool back up to `measuredKgHa` re-credits nitrate that the crop already took up or that leached. Because the stamp is per record, filing a second test that measures the (topped-up) pool opens the same gap again on its next Night settlement. Combined with F-02 (no consumer honours the stamp), the same measured nitrogen is counted in the soil pool and again in the recommendation rate — the exact three-count failure this seam audit exists to detect.
