# Stage 3 — Refuge

Verdict: **not functional**
Evidence: source-verified; no runtime probe.

## Question
Do order-time `refugeAcres`/`refugeTotalAcres` validation and the planting-side refuge gate persist evidence, enforce the required share, return shortfall codes and offer recovery?

## Trace

| Element | Value |
|---|---|
| Public tool/action | `order_input` with `refugeAcres`/`refugeTotalAcres`; `plant_field` (work order) with `refugePolicy`/refuge acres |
| Registration | `src/farmbench/tools/registry/inputs.ts#inputsToolEntries`; `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` |
| Handler | `src/farmbench/engine/input-market.ts#placeInputOrder` (line 636 gate); `src/farmbench/tools/registry-work-order-planting.ts` line 1557 |
| Engine helper | `src/farmbench/engine/input-market.ts#refugeOrderGate` (line 1253), `#seedOrderRefugeCheck` (line 329), `#refugeRequirementForSeedProduct` (line 1167), `#REQUIRED_REFUGE_PCT` (0.2, line 1158) |
| Requirement source | `src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` `documents` arrays + `#refugeComplianceMet`, `#REFUGE_REQUIRED_PCT` |
| Persisted state | `specialtyIdentity.refugeAcres`/`refugeTotalAcres` on inventory lots, scheduled deliveries and fields; `stewardshipAuditPassed` on the seed identity |
| Observation/alert | `SEED_REFUGE_SHORTFALL` notice |
| Ledger/NAV | none specific to refuge |
| Invariant | none specific |
| Evidence class | source-verified |

## Why it fails
`refugeRequirementForSeedProduct` only returns a requirement when a **signed** specialty contract's programme has a document matching `/refuge/i` (or its catalog terms do). I read every `documents` array in `SPECIALTY_PROGRAMME_TERMS` (ip_corn, ip_soybean, malting_barley, high_oleic_soybean, food_grade_oats, food_grade_dry_bean, ip_sorghum …): none contains a refuge record. Consequently:
- the order-time gate at `input-market.ts:636` always receives `{ code: 'OK', data: { required: false } }`;
- the planting-side gate at `registry-work-order-planting.ts:1557` is only entered when `refugePolicy === 'strict'` or `refugeRequirementForSeedProduct(...) !== undefined`, and even in strict mode `seedOrderRefugeCheck` re-enters the same dormant requirement path and returns `checked: false`;
- no persisted refuge evidence is ever demanded, so a 0% refuge planting cannot be refused by the engine.

This is finding SB-1 (M-64-2) and SB-2 (M-64-3), carried forward from the dated audit and confirmed at the current owners.
