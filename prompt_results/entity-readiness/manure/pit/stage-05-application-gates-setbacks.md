# Stage 05 — Application gates and setbacks — manure pit

Gate classification: **Partial** — gates are priced, not prohibitive (F-04).

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: `MANURE_SETBACK_M` water 30 m, well 30 m, house 90 m | `engine/manure-application.ts:527-531` |
| source-verified: 200/50/800 ft table and water classes | `manure-application.ts#MANURE_SETBACK_FT:540-546`, `#manureSetbackMetres:554-580` |
| source-verified: winter windows 296–32 (snow) and 338–32 (frozen), liquid CFO >500 AU | `manure-application.ts#MANURE_WINTER_RULES:142-160`, `#manureWinterSpreadAssessment:172-248` |
| source-verified: breach stays committable, cuts efficacy, records violation | `tools/registry/manure.ts:397-540`; `manureSetbackCheck:592-654` returns `efficacyFactor:0.5` on breach |
| source-verified: violations settle via 10% nightly inspection lottery | `engine/finance/compliance-night.ts#inspectionLotteryNight:17-120`; fines `INSPECTION_FINE_CENTS` `manure_window:10000`, `manure_frozen:7500`, `manure_runoff:5000` at `engine/compliance.ts:764-766` |
| source-verified: `animalUnitCapacity` is state-derived, caller value ignored | `tools/registry/manure.ts:289-301` (`ignoredArgs` echoed) |
| source-verified: `emergencyDnrVariance`, `waterClass`, `incorporatedWithin24hSameDate`, `permanentVegetatedBufferFt` are caller-supplied | `tools/registry/manure.ts:302-362`, `:417-427`, `:473-494` |

## Full implementation trace

Public tool/action: `apply_manure` (field_work, phase `*`) with `field_id`, `herd_id`, `manure_kg`, `application_method` and optional gate arguments.

Schema/registration: one entry at `tools/registry/manure.ts:647-659`; all aliases present in closed schema artifact (verified in `input-schema-fallbacks.json`).

Availability: requires a live field and herd; inventory is `herd.manureKg`, acres ≤ `field.acres`; no work order binding and no setback/winter precondition.

Handler → engine mutation: `applyManure` derives AU from `manureManagementStatus`, computes nutrients, evaluates winter and setback rules, multiplies `efficacyFactor` for each breach, calls `recordViolation`, writes a `ManureApplicationRecord` with **gross** nutrients plus `efficacyFactor`, applies **scaled** nutrients and organic matter to the field, reduces `herd.manureKg`, and calls `drawManureFromStorage`.

Scheduler/Night: no scheduler action; penalties arrive later in `inspectionLotteryNight` from the finance Night system.

Observation/alert: warnings are returned in tool data (`winter_rule:…`, `setback_breach:…`, `frozen_ground:…`, `heavy_rain:…`); `winterRuleAssessment`, `setbackBreach` and `efficacyFactor` are published. No alert is raised in `buildObservation`.

Ledger/NAV/settlement: no direct fine at application time; caught violations post `fines`/`cash` at Night; field nutrient state persists and is read by agronomy.

Invariants: `validateManureApplicationRecordUnits` runs before commit and throws a `TypeError` (harness fault) on unit mismatch; `state/manure-invariants.ts#assertManureApplicationRecords` validates retained records.

Evidence class: source-verified; no runtime probe.

## Conclusion

Setbacks and winter bans do change the field's nutrient state (efficacy cut) and create real financial exposure, but they never block the work order. The emergency-DNR-variance and mitigation flags are caller-controlled booleans/values with no state authority, so an agent can suppress the efficacy cut and violation. The prompt's "prohibition rules gate a real spread work order" is only partially satisfied.
