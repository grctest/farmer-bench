# Stages: manure management plan

All rows `source-verified`. No runtime probe. Authorities: `src/farmbench/engine/manure-management.ts` (`MMP_ANIMAL_UNIT_THRESHOLD = 500` `:17`; `MMP_INITIAL_FILING_FEE_CENTS = 25_000` `:19`; `MMP_ANNUAL_FEE_CENTS_PER_AU = 15` `:21`; min 1,500 `:23`; cap 50,000 `:25`; `mmpApplicable` `:145-147`; `mmpCadenceStatus` `:152-180`; `manureManagementStatus` `:204-326`; `manureManagementAnnualFeeCents` `:328-340`).

| # | Stage | Evidence | Verdict |
|---|---|---|---|
| 1 | Identity and registration | MMP is a compliance duty, not a `MANURE_STORAGE_KINDS` row; 25,000c initial + 15c/AU annual; `MMP_RECORD_RETENTION_YEARS = 5`; exposed through `get_mmp_status` | Pass |
| 2 | Daily generation and storage dynamics | Effective AU = max(design + storage AU, live herd AU); Night fill at `finance-system.ts:186` | Pass |
| 3 | Hauling, composting, land return | Same `haulManure`/compost/`applyFinishedCompost` path as the storage kinds | Pass |
| 4 | Compliance and deadlines | Threshold 500, min/cap 1,500/50,000, late penalty 10% up to 45,000c; `mmpCadenceStatus` publishes P-Index/soil-test/anniversary due dates; construction review maps to `file_report` | Pass (F-02 boundary note) |
| 5 | Application gates and setbacks | `manureSetbackCheck` + `manureWinterSpreadAssessment` gate the spread path | Pass |
| 6 | Live path versus advisory | `classification: mmp_required|safo_exempt`, `initialFilingStatus`, `annualUpdateStatus` derived from state; disclosed as `feeCollection: implemented_provisional_simulation_only`, `filingWorkflow: simulation_recorded_unverified`, `externalSubmission: not_performed` | Pass (honest limits) |
| 7 | Observation and alerts | `mmpCadenceView`/`annualUpdateCadence` in status and observation alerts; no field-scout row (F-03) | Partial |
| 8 | Failure modes and recovery | Late fee and penalties are posted, not destructive; arrears are summed into a safe-integer-checked quote | Pass |
| 9 | Profit, invariants and repeatability | 5-year retention invariant (`assertManureManagementPlanState`); hardcoded storage caps (F-04); no 365-day run | Not verifiable |

## Notes

- `effectiveAnimalUnits` is persisted by filings while `animalUnitCapacity` stays the design figure for the winter gate (`:190-196`).
- A stale housing facility reference is skipped with a warning instead of aborting the read (`:225-240`).
- `syntheticNThresholdEnforcement` remains disabled, as documented.
