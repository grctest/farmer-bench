# 06 — Manure and compliance

## Scope

`get_mmp_status`, `apply_manure`, `manage_manure` `register`/`status`/`haul`/`sell`/
`pile`/`turn`/`apply`, waste/dead-stock duties, setbacks, winter bans, and Night
fees; reconcile nutrient units, facility volume, application records, alerts and
penalties.

## Stage verdict

**Partially functional (source-verified).** MMP status, field application, storage,
compost and overflow are all implemented with real Night callers, invariants and
alerts. The disclosure gap (COW-04: synthetic NMP threshold has no enforcement) and
the absence of a fixed-seed manure cost reconciliation (COW-01) keep this stage
short of "fully functional" for the persona.

## Evidence matrix

| Gate | Action | Registration → availability | Handler / engine | Night caller | Persisted state | Evidence |
|---|---|---|---|---|---|---|
| Exposed | `get_mmp_status` | `complianceToolEntries` (`src/farmbench/tools/registry/compliance.ts:788`) | `manureManagementStatus` (`manure-management.ts:215`) | — | read-only | source-verified |
| Exposed | `apply_manure` | `manureToolEntries` (`src/farmbench/tools/registry/manure.ts:842`, order 19) | `manureSetbackCheck`, `manureWinterSpreadAssessment` | — | `extendedSystems.compliance.manureApplicationRecords` | source-verified |
| Exposed | `manage_manure` | `manureStorageToolEntries` (`src/farmbench/tools/registry/manure-storage.ts:125`); cases at :186/:211/:262/:303/:329/:391 | register/status/haul/sell/pile/turn/dispose/apply | `advanceManureStorageNight` | `extendedSystems.manure.storage`, `massLedger`, `windrows` | source-verified |
| Effective | winter/setback gate | `manureSetbackCheck` (`manure-application.ts`), `manureWinterSpreadAssessment` | read by `apply_manure` before mutation | — | `setbackBreach`/`setbackWarnings` on the record | source-verified |
| Effective | overflow/fees | `manureManagementStatus` + `SYNTHETIC_NMP_THRESHOLD_ENFORCEMENT` | `advanceManureStorageNight` | per Night | `overflowFineCents` | source-verified |
| Invariant | application records | `assertManureApplicationRecords` (`src/farmbench/engine/state/manure-invariants.ts:27`) | called from `assertStateInvariants` | — | rejects malformed records | source-verified |
| Observation | manure standing | `manureReadinessObservation` (`observe.ts:5337`) | merged into `buildObservation` | — | MMP/storage/windrow/application + enabling tools | source-verified |
| Compliance | MMP cadence | `mmpCadenceStatus` (`manure-management.ts:152`) | `manureManagementStatus` | anniversary fee due | annual update cadence, fees | source-verified |

## Trace detail

- **MMP applicability:** `mmpApplicable(animalUnits)` uses
  `MMP_ANIMAL_UNIT_THRESHOLD`; `mmpConstructionPermitRequired` at 1,000 AU;
  `manureManagementStatus` reads both the configured facilities and any housing
  catalog facility, so a pen's AU counts without a second seam.
- **Nutrient units:** `apply_manure` records `appliedNitrogenLb`,
  `phosphorusP2o5Lb`, `potassiumK2oLb`, `manureKg`, `acres` and `applicationMethod`;
  `manureSetbackCheck` enforces buffers and `manureWinterSpreadAssessment` enforces
  the winter ban; the record carries `setbackBreach` and `setbackWarnings`.
- **Storage / compost:** `manage_manure` handles `register`/`status`/`haul`/`sell`/
  `pile`/`turn`/`dispose`/`apply`; `advanceManureStorageNight` advances fill and
  windrow state; `MANURE_STORAGE_KINDS` sets per-kind overflow fines and
  `daysToFull` is published by the observation.
- **Dead stock:** `disposalCompoundingCharge` compounds nightly up to
  `DISPOSAL_COMPOUND_CAP_CENTS`, with `DISPOSAL_COMPOUND_PATHOGEN` outbreak risk;
  `husbandry_task action=dispose` clears the dead rows (and the disposition sale
  gate once recorded).
- **Fees:** `manureManagementAnnualFeeCents` and `manureManagementAnnualFeeDueYears`
  derive the due years from the filed anniversary; `manureManagementStatus`
  publishes `annualFeeDueCents`.
- **Compliance disclosure:** `manureManagementStatus` publishes
  `syntheticNThresholdEnforcement` and `concrete` cadence; `get_mmp_status` returns
  them. `SYNTHETIC_NMP_THRESHOLD_ENFORCEMENT` remains `'disabled'`. See COW-04.

## Gaps

- COW-04: synthetic NMP threshold enforcement is disclosed but not enforced.
- No fixed seed 365-day manure-cost reconciliation exists (COW-01).
