# Stage 7 — Observation and alerts

**Verdict: Partially functional (source-verified).**

Capacity, due dates, fines, compost readiness and enabling tools are disclosed through `buildObservation` and `manureAlerts`. Two disclosures are incomplete: the waste Night sweep is a no-op until a `waste` seam exists (MMP-10), and `get_mmp_status.facilities` omits registered storage facilities (MMP-06).

## Evidence matrix

| Surface | Producer | What it discloses | Evidence |
|---|---|---|---|
| `Observation.manureReadiness` | `manureReadinessObservation` (`src/farmbench/engine/observe.ts:5337`, spread `:6033`) | `mmp` (planFiled, annualUpdateDue/Overdue, overduePenaltyCents, recordCount, thresholdAu, `get_mmp_status`), pollution rider, storage kinds + overflow fines, per-facility capacity/level/fillPct/freeboardKg/daysToFull/conditionPct/overflowFineCents/`manage_manure`, windrows with stage/age/cureTargetDays, massLedger, applications with enabling tool | `source-verified` |
| Observation alerts | `observe-views.ts:7625` spreads `manureAlerts(state)` | `manure:full:<id>` (medium/high), `manure:unsafe_freeboard:<id>`, `manure:reconciliation`, `manure:mmp_overdue` → `file_report`, `manure:cured:<id>`, `manure:turn_due:<id>` | `source-verified` |
| `manage_manure action=status` | `registry/manure-storage.ts:216` | dual generation estimators, facilities, windrows, haul counts/limit, `mmpCadence`, `turnDue`, alert ids | `source-verified` |
| `get_mmp_status` | `registry/compliance.ts:788` | full `manureManagementStatus` projection | `source-verified` |
| `get_nmp_status` | `registry/compliance.ts` | `complianceRequirements` includes `mmp:annual_update` rows with `dueDay`, `status`, `enablingTool: 'file_report'` | `source-verified` |
| `get_waste_status` | `registry/operations.ts:79` | `due`, `collectionDay`, source (`caller`/`state_last_collection`/`published_interval`), `lastCollectionDay`, `nightSweep` block with `enablingTool: 'collect_waste'` | `source-verified` |
| Notice enabling tools | `observe-alerts.ts:5676-5684` | `MANURE_OVERFLOW → manage_manure`, `MMP_ANNUAL_UPDATE_LATE → file_report`, `CONSTRUCTION_REVIEW_* → file_report`, `COLLECTION_MISSED → collect_waste`, `SPILL_PENALTY → contain_spill`, `NOTICE_FINE`/`WASTE_INSPECTION → get_waste_status`, `DEAD_STOCK_OVERDUE → manage_predation` | `source-verified` |
| `noticeEnablingTool` | `observe-alerts.ts` | maps every notice/alert hint through `resolveEnablingTool` (alias map) | `source-verified` |
| `buildObservation` | `observe.ts:5505` | assembled once per round; `manureReadiness` omitted when no plan/seam/records | `source-verified` |

## Gaps

- **MMP-10 (Medium):** `advanceWasteNightTick` returns immediately when `state.extendedSystems?.waste === undefined` (`waste-system.ts:491`). The standard opening has no `waste` seam (`scenario.ts` only sets `wellbeing`), so the missed-collection notice, the spill penalty accrual, the notice-to-comply fine and the seeded `WASTE_INSPECTION` duty sample are all unreachable until the agent first calls `collect_waste` or `record_spill`. Meanwhile `get_waste_status` reports `due: true` from the published 7-day interval after day 7 with no Night consequence.
- **MMP-06 (Medium):** the observation's `storage` array is populated from the storage seam, but `get_mmp_status.facilities` is not, so the compliance status read cannot explain which facility pushed `effectiveAnimalUnits` over 500.
- **MMP-17 (Low):** `conditionPct` decays monthly and is priced in NAV, but nothing in `manureAlerts` or `manage_manure status` reports low condition or offers a repair enabling tool; `manureAlerts` never mentions `conditionPct`.
- Note (not a defect): the `manure:mmp_overdue` alert only fires when `overduePenaltyCents > 0` or a penalized year is still unpaid, which is why MMP-11's zero-capacity edge case produces a silent overdue status.
