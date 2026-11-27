# Stage 1 — Orientation

Before harvesting or selling, the agent needs to see spray intervals, wet-held lots and residue/grade status. The current observation layer publishes PHI flags, mycotoxin risk and sample-grade suspicion on saleable lots, with a `sell_spot` enabler. What it does not publish is a residue-test read or a PHI calendar tool.

## What works

- `saleableLots` rows (`src/farmbench/engine/observe-views.ts:325-375`) expose `grade`, `phiViolated`, `mycotoxinRiskIndex`, `sampleGradeSuspected`, `wetHoldingHours`, `wetHoldingLimitHours` and `enablingTool: 'sell_spot'`; the risk is computed with `mycotoxinRiskIndex(moisture, 20, wetHoldingHours)` at `:340-345`.
- `harvestReport.phiViolated` is persisted on the lot (`src/farmbench/engine/crop-completion.ts:1148`) and read back by `readGrainLotQuality` (`src/farmbench/engine/harvest.ts:461`), so the observation flag is state-derived, not inferred. [[lat.md/compliance-trade#Food safety]]
- Wet-holding hours and their conservative limit are stamped at harvest (`src/farmbench/tools/registry/storage.ts:1274-1281`) and advanced nightly (`src/farmbench/engine/storage-logistics.ts:293-315`), so the agent can see how long a lot has been held wet.
- Product label PHI days live in `CROP_PROTECTION_LABELS` (`src/farmbench/engine/application-constraints.ts`), and the work-order spray gate blocks zoned applications inside PHI (`src/farmbench/tools/work-order-label-checks.ts`). [[lat.md/tool-domains#Work-order tools]]

## What is broken or missing for an AI agent

- **F-05 — no residue-test read/tool.** `residueTestOutcome` is invoked only inside the livestock `sell_product` path (`src/farmbench/tools/livestock/registry-livestock-sales.ts:362`); no pre-sale tool returns the outcome, so an agent cannot check residue status without committing to a sale.
- There is no tool that enumerates active PHI intervals per field or days-remaining before the harvest work order; the agent must remember spray dates from its own history.
- `sampleGradeSuspected` is a boolean derived from the same risk index the sale uses, but the exact threshold and haircut are not included in the observation row.

## How to fix

- Add a `get_food_safety_status` read tool returning active PHI days per field, wet-held lots with risk/threshold, and a preview of `residueTestOutcome` (seed-stable) without mutating state.
- Include `sampleGradeThreshold`, `sampleGradeDiscountRate` and `phiViolated` with `enablingTool: 'sell_spot'` in the saleable-lot row.

## Evidence

Source-verified: `observe-views.ts:325-375`; `crop-completion.ts:1148`; `harvest.ts:461`; `storage.ts:1274-1281`; `storage-logistics.ts:293-315`; `registry-livestock-sales.ts:362`. Runtime probe unavailable (EIO), see folder README.
