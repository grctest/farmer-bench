# Stage 7 - Observation and alerts

**Verdict: Fully functional.**
**Evidence class: source-verified.** No runtime probe was performed.

## Question

Do the alert and status surfaces disclose capacity, due dates, fines and the next tool?

## Evidence matrix

| Trace item | Evidence |
|---|---|
| `manureAlerts` | Near-capacity, freeboard, reconciliation, MMP overdue, cured/turn-due windrows, each with an enabling tool (`src/farmbench/engine/manure-storage.ts:1168-1279`). |
| Observation | `mmp` block with penalty and tool, per-facility `fillPct`/`daysToFull`/tool (`observe.ts:3227-3265`); alerts appended (`observe-views.ts:4411`). |
| Status tools | `manage_manure status`, `get_mmp_status`, `get_waste_status`, `get_spill_status`. |
| Waste deadlines | `wasteCollectionDue`/`nextCollectionDay` (`waste-system.ts:124-150`), Night notices with enabling tools. |
| Fines | Overflow fine in ledger + notice; MMP penalty in ledger + notice + alert. |
| Exact symbols | `manureAlerts`, `mmpCadenceView`, `wasteCollectionDue`, `buildObservation`. |

## Trace

1. Status and observation read the same records.
2. Each alert has an id, severity and tool.
3. Waste due dates mirror the Night sweep's persisted pickup.

## What holds

- Capacity, due dates, penalties and next tools disclosed; no caller labels.

## Gaps

- Overflow notice lacks a tool and is not in `manureAlerts` (minor, MNP-STK-04).

## Finding links

MNP-STK-04 (Low).
