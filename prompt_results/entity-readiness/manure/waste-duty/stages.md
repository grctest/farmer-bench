# Stages: waste duty

All rows `source-verified`. No runtime probe. Authorities: `src/farmbench/engine/waste-system.ts` (`WASTE_COLLECTION_INTERVAL_DAYS = 7` `:38`; `WASTE_SPILL_BASE_PENALTY_CENTS = 500` `:41`; `NOTICE_TO_COMPLY_DAYS = 14` `:44`; `NOTICE_TO_COMPLY_DAILY_FINE_CENTS = 500` `:53`; `SPILL_RESPONSE_HOURS = 24` `:56`; dead-stock min/max 24/72h `:69-71`; `WASTE_NIGHT_LIABILITY_CAP_CENTS = 50_000` `:238`; `WASTE_DUTY_REGULATIONS` `:772-830`; `wasteCollectionDue` `:121`).

| # | Stage | Evidence | Verdict |
|---|---|---|---|
| 1 | Identity and registration | 11 duty kinds in `WASTE_DUTY_REGULATIONS`; duties are **not** `MANURE_STORAGE_KINDS` rows (the prompt template's wording conflates them); `get_waste_status` exposes state | Pass |
| 2 | Daily generation and storage dynamics | Manure fill at `finance-system.ts:186`; waste inspection and liability on the Night tick | Pass |
| 3 | Hauling, composting, land return | Same haul/compost/amendment paths as the storage kinds | Pass |
| 4 | Compliance and deadlines | 7-day collection, 24h spill containment, 14-day notice + 500c/day, 24–72h dead stock; notices name an enabling tool | Pass |
| 5 | Application gates and setbacks | Manure spread gates shared with the storage kinds | Pass |
| 6 | Live path versus advisory | `advanceWasteNightTick` called at `lending-night.ts:168`; `wasteInspectionOutcome` at `automation.ts:486` and inside the Night duty path (`waste-system.ts:668`) | Pass |
| 7 | Observation and alerts | `wasteCollectionDue`, observation waste slices, inspection/deadline alerts | Pass |
| 8 | Failure modes and recovery | Spill penalty, Night liability capped at 50,000c/tick net of an optional rider, overdue notice fine, dead-stock deadline; each is priced and non-destructive | Partial (F-01 rider) |
| 9 | Profit, invariants and repeatability | Waste state invariant rejects out-of-order days and unconfigured status; hardcoded storage caps (F-03); no 365-day run | Not verifiable |

## Notes

- `WASTE_DUTY_REGULATIONS` maps each duty to a regulation and a requirement sentence (`:772-830`); it is the duty authority, not a storage-kind table.
- `pollutionLiabilityCents` accepts a rider cap, but the live inspection path supplies none, so the full penalty is charged (`lat.md/environmental-systems.md#Waste handling`).
