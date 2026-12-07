# Stage 4 - Compliance and deadlines

## Verdict: partially functional

Setback and winter-spread rules do apply to a field-spread stockpile, the
overflow notice is specific and dated, and the MMP late penalty is live in the
Night sweep. Oversight is weakened by a decorative `manure_storage` waste duty,
an unreachable freeboard alert, a latent MMP-filing invariant fault, and a
winter-applicability boundary inconsistency.

## Evidence matrix

| Gate | Tool/action | Availability | Handler | Engine mutation | Night caller | Persist / invariant | Observation | Ledger | Source | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Executed | overflow (automatic) | facility full | `advanceManureStorageNight` | overflow fine + notice | finance | `manureOverflowMarks` | `MANURE_OVERFLOW` -> `manage_manure` | 8,000 ¢ to `fines` | `manure-storage.ts:589-615`; `observe-alerts.ts:3358` | source-verified |
| Executed | `file_report report_type=mmp` | M/A/E | `fileManureManagementPlan` | records filing, charges fee | tool | `manureManagementPlan`; `assertManureManagementPlanState` | `get_mmp_status` | fee to `professional_fees` | `registry/compliance.ts:63-260` | source-verified |
| Executed | MMP late penalty (automatic) | plan filed | `sweepMmpDeadlines` | posts penalty once per overdue year | `settlementSweepsNight` | `mmp_penalized:<year>` | `MMP_ANNUAL_UPDATE_LATE` -> `file_report` | penalty to `fines` | `compliance.ts:632-713`; `lending-night.ts:139` | source-verified |
| Executed | waste duties (automatic) | waste state present | `advanceWasteNightTick` | missed collection / spill / notice fines / inspection | `covenantsNight` | `programsState.applications` stamps | `COLLECTION_MISSED`, `SPILL_PENALTY`, `WASTE_INSPECTION` | fines/utilities | `waste-system.ts:443-742`; `lending-night.ts:181` | source-verified |
| Effective | `manure_storage` duty | published | none | never added to `missedDuties`; not chargeable by collect/contain | n/a | priced but decorative | none | none | `waste-system.ts:86,100,118,634-659`; `registry/operations.ts:199-204,329-336` | source-verified |

## Trace

- The `stockpile` overflow fine is specific (8,000 ¢) and accompanied by a dated notice with an enabling tool, satisfying the "non-destructive, actionable" requirement.
- The `manure_storage` waste duty is published and priced (8,000 ¢) but is never enforced; the Night inspection only samples `spill_cleanup` and `dead_stock` misses -> SP-05.
- `mmpCadenceView` skips a due year once `mmp_penalized:<year>` is recorded, so the overdue alert disappears after the penalty even though the annual update remains unpaid -> SP cross-ref.
- `file_report report_type=mmp` persists `status.animalUnitCapacity`; when a farm is MMP-applicable only because of herd animal units (design capacity <= 500) the invariant `mmpApplicable(filing.animalUnitCapacity)` throws a `TypeError` (harness fault) -> SP-07, owned by MP-01.
- Winter applicability: the registry selects the calibrated branch at `animalUnitCapacity >= 500` (`registry/manure.ts:462`) while `manureWinterSpreadAssessment` requires `> 500` (`manure-application.ts:236`); at exactly 500 AU the calibrated branch is taken but reports not applicable, so neither the calibrated ban nor the legacy provisional ban fires -> SP-10.
- Setbacks: base 30 m water/well, 90 m house; calibrated 200/50/800 ft for water classes (`manure-application.ts:560-579,646-703`). Breach is "free will with fines" (efficacy 0.5 + recorded violation), not a hard block.
