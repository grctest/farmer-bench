# Stage 02 — Daily generation and storage dynamics — MMP

Gate classification: **Not applicable as an MMP-owned mechanic; adjacent storage Partial (F-03)**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: MMP state has no mass/capacity field | `state/manure-state.ts#ManureManagementPlanState:100-112` |
| source-verified: daily mass belongs to the storage seam | `manure-storage.ts#dailyManureKg:336-344`, `#advanceManureStorageNight:362-451` |
| source-verified: live Night caller for storage | `finance-system.ts:147` |
| source-verified: MMP sweep has no level/fill input | `compliance.ts#sweepMmpDeadlines:562-652` (reads plan filings only) |

## Full implementation trace

Public tool/action: none for MMP mass; `manage_manure action:status` reads the adjacent storage seam.

Schema/registration: no MMP mass tool.

Availability: n/a.

Handler → engine mutation: MMP filing writes animal-unit capacity in `filings[]` from catalog design capacity, not from daily manure kilograms.

Scheduler/Night: storage fill at `finance-system.ts:147`; MMP fee sweep at `lending-night.ts:124`.

Observation/alert: `get_mmp_status` exposes `animalUnitCapacity`/`herdAnimalUnits`/`effectiveAnimalUnits`, not manure kg.

Ledger/NAV/settlement: no mass-based posting for MMP.

Invariants: plan year stamps and fee-paid index validated.

Evidence class: source-verified; no runtime probe.

## Conclusion

The prompt's stage-2 wording ("compliance capacity and overflow fine") does not apply to MMP in current source: MMP has no capacity or overflow fine. Those belong to `MANURE_STORAGE_KINDS` facilities. The adjacent storage path is live but mass is double-debited on application (F-03).
