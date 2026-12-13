# Stage 7 - Observation and alerts

**Verdict: Fully functional.**
**Evidence class: source-verified.** No runtime probe was performed.

## Question

Do `manureAlerts`, `mmpCadenceView`, `wasteCollectionDue`, `buildObservation` and the inspection/deadline alerts disclose capacity, due dates, fines and the next enabling tool?

## Evidence matrix

| Trace item | Evidence |
|---|---|
| `manureAlerts` | Near-capacity (`fill >= 0.8` or `daysToFull <= 7`, severity high at 0.95), insufficient freeboard, herd/storage reconciliation, MMP overdue with penalty, cured windrow, turn-due windrow - each with an enabling tool (`manure-storage.ts:1168-1279`). |
| Observation | `manureReadinessObservation` publishes `mmp { planFiled, annualUpdateDue, annualUpdateOverdue, overduePenaltyCents, recordCount, enablingTool }`, per-facility `fillPct`, `daysToFull`, `enablingTool`, applications (`observe.ts:3227-3265`); `manureAlerts` are appended to the alert stream (`observe-views.ts:4411`). |
| Status tools | `manage_manure status` (facilities, windrows, hauls, cadence, turn-due, alerts), `get_mmp_status`, `get_waste_status` (`wasteCollectionDue`/next collection from persisted pickup), `get_spill_status`. |
| Waste deadlines | `wasteCollectionDue`/`nextCollectionDay` (`src/farmbench/engine/waste-system.ts:124-150`), Night notices for a missed pickup/uncontained spill/overdue regulator notice with enabling tools. |
| Fines | Overflow fine appears in the ledger and the `MANURE_OVERFLOW` notice; MMP penalty appears in the `mmp_overdue` alert with its cents. |
| Exact symbols | `manureAlerts`, `mmpCadenceView`, `wasteCollectionDue`, `buildObservation`. |

## Trace

1. Status and observation project the same persisted records.
2. Each alert carries a stable id, a severity and an enabling tool.
3. Waste deadlines derive from the persisted last-collection day, matching the Night sweep.

## What holds

- Capacity, due dates, penalties and next tools are disclosed.
- Alerts are derived, not caller labels.
- The observation stream is bounded and neutral when the seam is absent.

## Gaps

- The overflow notice itself (in `state.notices`) carries no enabling tool and is not mirrored in `manureAlerts`, so an agent reading only alerts sees the fill warning but not the past fine (minor; the ledger shows it).

## Finding links

MNP-PIT-04 (Low).
