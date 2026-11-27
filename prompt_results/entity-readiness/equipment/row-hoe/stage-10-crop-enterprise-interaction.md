# Stage 10 — Interaction with the crop and enterprise served

**Stage verdict:** Partially functional. All evidence `source-verified`; runtime **not re-probed**. Persona: seed 3 / `standard` / canonical opening / 365-day horizon.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| `applyFieldOperationCompletion` reduces persisted weed pressure | `engine/crop-operations.ts#applyFieldOperationCompletion:1000-1090` (weed block `:1051-1090`); `engine/application-constraints.ts#mechanicalSeedbankAfter:772-784` (×0.5×efficacy) | `source-verified` | Effective | Pass — seedbank `0.15 → 0.075` at efficacy 1; live caller `engine/scheduler/index.ts:1611-1618` |
| Crop injury / stand penalty on wrong tool or stage | `engine/crop-operations.ts:1063-1079` (failed decision → seedbank ×1.05+0.02 and `sprayDamage` +0.15 non-row / +0.08 large weed) | `source-verified` | Effective | Pass for tool/stage mismatch; `isRowCrop` is the only row-geometry signal (`engine/application-constraints.ts:696-698`) |
| Skill- or timing-sensitive injury | repository search: no operator skill or crop-stage/canopy input in `applyFieldOperationCompletion` weed block; `operatorQualifiedForOperation` only a ≥0.5 gate for hired hands (`engine/scheduler/index.ts:206,263`) | `source-verified` | Effective | **Fail** — no canopy-closure timing window and no graded skill injury (`RH-012`) |
| Row-crop stage gates the work | `tools/registry-work-orders.ts#createOperationWorkOrder:184-420` (no weed stage gate); `tools/registry-work-order-activation.ts:522-560` (weed stage + row crop only); `tools/registry/field-work.ts:420-470` (noisy scout) | `source-verified` | Reachable | Partial — seedbank stage and crop-id membership gate activation; crop phenology stage does not gate hoeing |
| `buildObservation` reports weed status, injury risk and next enabling tool | `engine/observe-views.ts:1275-1340` (no weed/injury fields); `tools/registry/field-work.ts:590-630` (`weeds` estimate and generic advice); `engine/observe-alerts.ts:1495-1550` | `source-verified` | Observable | **Fail** — hidden `weedSeedbank` stage, row spacing and hoe injury risk are never published (`RH-011`) |
| Outcome survives `runTick` to settlement | `engine/tick.ts#runTick:80-112` (invariants at `:103`); `engine/scoring.ts:461-462,549,571` | `source-verified` | Durable / Settled | Pass — field seedbank persists; weed reduction has no direct ledger credit, only indirect yield effect through `fieldPestQuality`/yield |

## Full end-to-end trace

- **Public tool / exact schema:** `start_work_order` with `operation:'weed'`, `tool`/`implementId`, `fieldId`, `trafficOverride`; `activate_work_order` with `machineId`, `attachmentId`, `operatorId`; `scout_field` / `verify_field` (generated schemas include `fieldId`, `tool`, `rowSpacingM`, `depthMm`); `get_observation`.
- **Registration / availability:** scheduler/field-work single registrations, uniqueness at `tools/registry.ts:432-441`; no machinery availability predicate; phase M/A/E.
- **Handler:** order creation `tools/registry-work-orders.ts:184-420`; activation weed gate `tools/registry-work-order-activation.ts:522-560`; capability gate `:561-570`; completion `engine/crop-operations.ts:1051-1090`.
- **Engine mutation:** `field.weedSeedbank` and `field.sprayDamage` writes in `applyFieldOperationCompletion`; `mechanicalSeedbankAfter` (`engine/application-constraints.ts:772-784`); `weedToolDecision` (`:714-769`).
- **Scheduler / Night caller:** scheduler completion hook `engine/scheduler/index.ts:1607-1618`; zone-aware skip for `weed` when zones are committed (`:1612-1615`); C-owned op docs `lat.md/scheduler.md:23`.
- **Persisted state + invariants:** `field.weedSeedbank`, `field.sprayDamage`, `field.cropStand`, `workOrders[].configuredAttachmentId`; invariants validate field/order structure.
- **Observation / alert:** pest-quality readout `tools/registry/field-work.ts:455,599-624`; no hoe-specific observation; generic `above threshold: spray or mechanical weeding pays` advice at `:624`.
- **Ledger / NAV settlement:** no direct cash credit for weeding; fuel/wear posted by `postWorkOrderCosts` (`engine/scheduler/index.ts:1212-1246`); indirect yield/quality effect reaches crop valuation at harvest.
- **Callers / rollback / duplicates / units:** `HOE_NON_ROW_CROP`, `WEED_TOO_LARGE_FOR_MECHANICAL` reject at activation; completion failure path applies a deterministic penalty; no caller-supplied efficacy.
- **Evidence class:** all `source-verified`.

## Finding references

- `RH-002` — completion tool identity comes from a caller string, not the bound machine (High).
- `RH-011` / `RH-012` — observation and timing/skill gaps (Medium).
