# Stage 6 — Manure and compliance — cow farmer

**Verdict: Partially functional. Evidence: source-verified.**

MMP status, field application, storage/compost and waste duties must reconcile nutrient units, facility volume, records, alerts and penalties.

## Evidence matrix

| Gate | Tool / action | Registration & availability | Handler → state | Evidence |
|---|---|---|---|---|
| Exposed | `get_mmp_status`, `apply_manure`, `manage_manage register/status/haul/sell/pile/turn/apply` | `tools/registry/compliance.ts`, `tools/registry/manure.ts#manureToolEntries`, `tools/registry/manure-storage.ts#manureStorageToolEntries` | three distinct registries, no duplicate | source-verified |
| MMP status | `engine/manure-management.ts#manureManagementStatus` | returns fees, cadence, `syntheticNThresholdEnforcement` (`:213`), `syntheticNmpThresholdEnforcementStatus()` (`:355`) | product decision now disclosed | source-verified |
| Application | `engine/manure-application.ts#manureSetbackCheck`, `#manureWinterSpreadAssessment` | engine-derived N/P/K; winter/setback rejection | engine-owned units (`:456`) | source-verified |
| Storage | `engine/manure-storage.ts#advanceManureStorageNight` | live Night caller | fill, overflow, fees | source-verified |
| Invariant | `engine/state/manure-invariants.ts#assertManureApplicationRecords` | commit-time | bounded records | source-verified |
| Merged view | none | — | no `manureReadiness` projection (COW-03) | source-verified |

## Trace

- **Exposed / reachable:** four manure paths registered; beef farms below `MMP_ANIMAL_UNIT_THRESHOLD = 500` avoid MMP fee deadlines.
- **Executed / effective:** each path mutates distinct persisted state; N/P/K units engine-derived; winter/setback fail closed.
- **Observable / recoverable:** alerts and deadlines exist per surface, but an agent must stitch three readouts together (COW-03).
- **Settled / durable:** fees and volume reconciled; invariants hold after Night.
- **Repeatable:** repeat applications respect records and bans.
- **Product decision:** `SYNTHETIC_NMP_THRESHOLD_ENFORCEMENT = 'disabled'` (`manure-management.ts:81`) is now disclosed but remains a compliance gap if an agent relies on status as proof of nutrient safety (COW-04).

## What works
Four distinct paths with engine-derived nutrients, winter/setback rejection, invariant checks and disclosed enforcement status.

## What is broken or missing
COW-03 (Medium) — no merged manure readiness. COW-04 (Medium) — threshold enforcement still disabled.

## How to fix
Add `manureReadiness` to `engine/observe.ts#buildObservation` combining `mmpCadenceView`, `daysToFull` and application records with enabling tools. For COW-04, either enable enforcement in `manure-management.ts` or keep `syntheticNThresholdEnforcement: 'disabled'` prominently in `get_mmp_status` and in compliance alerts.
