# Stage 2 — Dynamics and live callers

Scope: `application-constraints.ts#resistanceFactorAfterSpray`
(`RESISTANCE_SAME_MODE_TRIP = 2`, `RESISTANCE_UNDERDOSE_INCREMENT = 0.15`, +0.05 tank-mix
conflict) must have live callers in `agronomy.ts` and `spatial-nutrients-spray-health.ts` and
persist a real same-mode penalty.

## Evidence matrix

| Gate | Source symbol (file:line) | What current source does | Evidence class | Result |
|---|---|---|---|---|
| Published constants | `RESISTANCE_SAME_MODE_TRIP = 2` (`application-constraints.ts:1800`), `RESISTANCE_UNDERDOSE_INCREMENT = 0.15` (`:1803`), `RESISTANCE_SPRAY_GATE = 0.9` (`:1812`) | Under-dose +0.15; streak ≥2 adds `0.1*(streak-1)`; tank-mix conflict +0.05; clamped 0..1 | source-verified | pass |
| Dynamics helper | `resistanceFactorAfterSpray` (`:1814-1836`) | Validates 0..1 + safe-int streak; rounds to 3 decimals | source-verified | pass |
| Live caller 1 (agronomy) | `fieldMoaResistanceDetail` (`agronomy.ts:645`) calls the helper at `:691` (prior-year loop) and `:742` (current-year loop) | Rebuilds per-mode resistance from completed spray work orders in completion order | source-verified | pass |
| Live caller 1 is on the tick | `fieldMoaResistance` (`agronomy.ts:627`) read at `agronomy.ts:1748` (field `fieldPestQuality`) and `:2267` (zone `fieldPestQuality`) | Tick-consumed | source-verified | pass |
| Live caller 2 (spatial) | `applySprayToZones` → `sprayOutcomeForCell` → `resistanceFactorAfterSpray` (`spatial-nutrients-spray-health.ts:872`) | Per-zone resistance map written on commit | source-verified | pass |
| Live caller 2 is on a commit path | `crop-zone-commit.ts:1897` calls `applySprayToZones` for a `spray` zone commit | Persists `zone.resistanceByMoa` | source-verified | partial (never read again — WR-10) |
| Live caller 3 (observation) | `fieldDecisionProjection` next-pass preview (`observe-alerts.ts:4807`) | Publishes `nextSameModeFactor` and `blocked` | source-verified | pass |
| Penalty reaches crop quality | `fieldPestQuality` (`agronomy.ts:1104-1107`): `max(0.5, 1 - min(0.5, resistance)) * sprayEfficacy` | Higher resistance lowers the post-spray quality ceiling (max halving) | source-verified | pass |
| Penalty reaches the gate | `sprayResistanceDecision` (`tools/registry/field-work-resistance.ts:31`), `sprayThresholdBlock` `:253-266` → `RESISTANCE_LIMIT` | Resistance ≥ 0.9 refuses a new spray booking | source-verified | pass |
| Mechanical pass relief | `MECHANICAL_RESISTANCE_RELIEF_PER_PASS = 0.1` (`agronomy.ts:500`), applied for `order.operation === 'weed'` at `:680, 733` | A weeding pass walks the treadmill back | source-verified | pass |
| Mechanical stamp persistence | `weedResistanceForOrder` (`crop-operations.ts:184`) with `resistanceStampAfterPass` (`application-constraints.ts:1852`), stamped at `:1760` | Real persisted same-mode penalty on the mechanical leg | source-verified | pass |
| Under-dose selection on the spray path | `subLabelRateOutcome` (`:1120`), `resistanceBump` / `sprayApplications` (`crop-operations.ts:1128-1136`) | Under-dose or low efficacy records an extra pass | source-verified | pass |

## End-to-end trace (dynamics)

| Link | Exact source | Evidence class |
|---|---|---|
| Public tool/action | `spray_field` (`field_work`, phase `M/A/E`) and `start_work_order` (`operation='weed'`, phase `M/A/E`) | source-verified |
| Schema | `schemaWithExtraArgs('spray_field', ...)` admits `product_id`, `rate_l_ac`, `tankMixIds`; `start_work_order` admits `operation`, `tool`, `field_id` | source-verified |
| Registration / availability | `TOOL_REGISTRY` (`tools/registry.ts:882`), phase gating `isToolAvailableInPhase`, `availableToolsForState` (`:1092`) | source-verified |
| Handler | `spray_field.invoke` (`field-work.ts:373`) → `createSprayWorkOrder`; `withRecordedSprayMode` (`field-work-resistance.ts:38`) stamps `modeOfAction` at booking | source-verified |
| Scheduler / Night | Spray completion runs `applySprayWorkOrder` → `spray_field` completion; agronomy tick calls `fieldMoaResistance` (`agronomy.ts:1748`) | source-verified |
| Execution / mutation | `applySprayWorkOrder` adds under-dose/low-efficacy pass, seedbank and carryover; `fieldMoaResistanceDetail` recomputes resistance from `state.workOrders` | source-verified |
| Persisted state | `state.workOrders[*].effectData.modeOfAction` + `productId/rateLPerAcre/tankMixIds`; `field.weedResistance`; `field.weedSeedbank`; `field.herbicideCarryover` | source-verified |
| Invariants | `assertFieldChemicalState` (0..1) `state/invariants.ts:750`; notice `WEED_RESISTANCE_STAMPED` misses no code (`observe-alerts.ts:5878`) | source-verified |
| Observation / alert | `sprayResistance` in `fieldDecisionProjection`; `weed:<field>:resistance` alert at ≥0.5 (`observe-alerts.ts:2900`) | source-verified |
| Ledger/NAV | Chemical pass posts `pestTreatmentChargeCents` through `weedCompletionCharges` (`agronomy.ts:844`) → `crop_protection`/cash | source-verified |

## Stage verdict

**Pass (source-verified).** `resistanceFactorAfterSpray` has two live production callers
(agronomy spray-resistance rebuild used in the tick, and the zone-commit spray path) plus an
observation preview, and it drives a real same-mode penalty (efficacy haircut + 0.9 booking gate
+ persisted mechanical stamp). Two side issues remain: the zone-level `resistanceByMoa` store is
never read (WR-10), and the 0.9 gate is cross-mode peak, so rotation cannot clear it (WR-02).
