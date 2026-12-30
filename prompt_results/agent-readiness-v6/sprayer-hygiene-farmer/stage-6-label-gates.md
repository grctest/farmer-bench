# Stage 6 — Label gates

**Goal:** `spray_field` (`M/A/E`) with product, rate, zones, setup, operator and ticket terms — trace rate/crop/stage/drift/buffer/wind/REI/PHI/plant-back/resistance checks, specific blocking reasons, advisory priced violations, inventory reservation, activation, completion, and the contamination debit. Compare whole-field and zoned behaviour; verify sale/harvest outlets enforce PHI/residue/quality.

**Evidence parameters:** seed — none exercised; ruleset — `realism_v1`; opening — canonical catalog opening; horizon — 365 days; no dispatcher probe. Evidence class: `source-verified`.

## Public surface trace

| Gate | Tool / schema | Handler / authority | Mutation / persisted | Enforcement level |
|---|---|---|---|---|
| Product/rate/crop/stage | `spray_field` (order 15, `field_work`, `M/A/E`), required `field_id`/`fieldId`, `product_id`/`productId`, `rate_l_ac`/`rateLPerAc` | `createSprayWorkOrder` → `checkStandardSprayBlocks` / `checkZoneSprayBlocks` → `checkApplicationLabel(productLabel, conditions)` | none on block | `CROP_UNLABELED`, `MAX_RATE` etc. depend on policy (`BLOCKING_LABEL_REASONS` = PHI/REI/PLANT_BACK/BUFFER/CROP_UNLABELED); strict adds stage/pollinator/rate/annual/RUP/wind/drift/rainfast/inversion |
| Label table | `CROP_PROTECTION_LABELS` (`application-constraints.ts:714`) + `CROP_STAGE_LADDER` (813), `stageAllowed` (397) | `checkApplicationLabel` (`application-constraints.ts:538`) | read-only | engine authority |
| Drift / wind / buffer | `DRIFT_MIN_WIND_MPH = 5`, `bufferMet`, `sprayDriftDecision` (`application-constraints.ts:40`) | `spray_field` handler `driftComplaintRisk` + `sprayDriftDecision`; label checks use `sprayDecisionWeather` | none | wind drift gate refuses `PRECONDITION_FAILED`; `BUFFER` masks as `LABEL_VIOLATION` |
| REI / PHI / plant-back | `reiUntilTickFromHours` (1403), `harvestAllowedOrdinal` | `applySprayWorkOrder` writes `field.rei`, `plantBackUntil*`; harvest completion checks PHI (`crop-completion-harvest.ts:955`) | PHI violation → lot downgraded to `sample` + violation | priced (dockage + fine), not blocking |
| Resistance | `resistanceFactorAfterSpray` (1814), `RESISTANCE_SAME_MODE_TRIP = 2`, `sprayThresholdBlock` (`field-work-resistance.ts`) | `spray_field` precondition; `fieldMoaResistance` in agronomy | `field.sprayApplications`, `sprayRateByProduct` | `RESISTANCE_LIMIT` refusal at booking |
| Advisory priced cuts | `applySprayLabelChecks` | `recordViolation(kind)` on standard policy for wind/rate/stage/pollinator/etc.; warnings array | `extendedSystems.compliance.violations` | priced at Night lottery; bookings proceed |
| Inventory reservation | `createSprayWorkOrder` | asks `state.inventory` litres vs `rate × acres`, returns `QUEUED` w/ `INSUFFICIENT_INVENTORY` | no reservation record, no consumption | refuses to book when short; consumes at completion |
| Activation | `activate_work_order` / `maybeActivateCropWorkOrder` (`requireRunnable: true`) | `activateOperationWorkOrder` re-derives capacity and certifications | binds machine/operator | no changeover re-check (`SH-03`) |
| Completion | `applySprayWorkOrder` (`crop-operations.ts:1384`) → core `applySprayWorkOrderCore` | consumes inventory (L), posts ledger, computes `sprayCoverageEfficacy`, `sprayEfficacyMultiplier`, REI/plant-back, contamination | persisted lots, `field.rei`, `plantBack*`, residue on machine | efficacy debit for contamination/under-rate/streaky setup/drift |
| Zones | `acresForZoneCreate` + `checkZoneSprayBlocks` | per-zone legal-mirror blocks; per-zone annual rate reads | zone spray rate maps | zoned and whole-field share the standard check |

## Behaviours verified

| Check | Result | Evidence |
|---|---|---|
| Rate/crop/stage/drift/buffer/wind/REI/PHI/plant-back checks exist in one authority | yes, `checkApplicationLabel` | `source-verified` |
| Blocking taxonomy matches docs | yes — `BLOCKING_LABEL_REASONS` exactly `PHI, REI, PLANT_BACK, BUFFER, CROP_UNLABELED`; `isBlockingLabelReason` adds `STRICT_BLOCKING_LABEL_REASONS` only when `strict` | `source-verified` |
| Specific blocking reasons | yes — `LABEL_VIOLATION` with `{blocks:[{zoneId, reason}]}` | `source-verified` |
| Advisory cuts post once / non-blocking | yes — `recordViolation` per reason; priced at Night | `source-verified` |
| Harvest enforces PHI | yes — downgrades to `sample` grade and records violation | `source-verified` |
| Sale outlets enforce PHI/residue | PHI via lot grade; **residue refusal dead**: `sprayResidueRefusal`/`RESIDUE_REFUSAL` has zero callers, so contamination never blocks a sale (SH-04) | `source-verified` |
| `sprayDriftDecision` tolerance/authority | `application-constraints.ts#sprayDriftDecision` uses tolerance 0.35; `field-work.ts` gate calls it with `dailyWeather` (regional) while label checks use `sprayDecisionWeather` (field) (SH-07) | `source-verified` |
| Zoned vs whole-field | zoned uses `checkZoneSprayBlocks` + standard pass; zone acres from persisted geometry; differing caller acreage echoed | `source-verified` |
| Setup bounds | pressure 15–120, boom 0.3–1.5 m, water 20–400 L/ac → `SPRAYER_SETUP_OUT_OF_BOUNDS`; tank mix >4 → `TANK_MIX_TOO_LARGE`; conflict → `TANK_MIX_INCOMPATIBLE` | `source-verified` |
| Ticket terms | `extractSprayTicketFields`, strict `INCOMPLETE_TICKET`; stop-rule breach priced | `source-verified` |
| Contamination debit path | `applySprayWorkOrder` → `recordContamination` on override → `sprayEfficacyMultiplier` | `source-verified` |
| Production efficacy reads per-machine? | **no** — `sprayEfficacyForField` calls `sprayEfficacyMultiplier` with no machine id; `contaminationFactor` falls back to field roll-up (SH-05) | `source-verified` |

## Stage verdict

**Partially functional.** The label engine, blocking taxonomy, advisory priced cuts, setup bounds, resistance gate, PHI harvest dockage and contamination debit are all live in source. Two advertised guarantees are not: severe residue never refuses a sale (SH-04), and the drift gate reads a different weather authority from the label check (SH-07). Production efficacy also ignores per-machine contamination (SH-05).

## Relevant source symbols

`src/farmbench/engine/application-constraints.ts#CROP_PROTECTION_LABELS` · `#checkApplicationLabel` · `#LABEL_VIOLATION_CODE` · `#CROP_STAGE_LADDER` · `#stageAllowed` · `#DRIFT_MIN_WIND_MPH` · `#bufferMet` · `#reiUntilTickFromHours` · `#resistanceFactorAfterSpray` · `#RESISTANCE_SAME_MODE_TRIP` · `#sprayDriftDecision` · `src/farmbench/tools/work-order-label-checks.ts#applySprayLabelChecks` · `#checkZoneSprayBlocks` · `#checkStandardSprayBlocks` · `#BLOCKING_LABEL_REASONS` · `#isBlockingLabelReason` · `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder` · `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder` · `src/farmbench/engine/agronomy-spray-efficacy.ts#sprayEfficacyForField` · `src/farmbench/engine/sprayer-hygiene.ts#sprayResidueRefusal`
