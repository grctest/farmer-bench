# Stage 7 - Observation and alerts

**Verdict: Fully functional.**
**Evidence class: source-verified.** No runtime probe was performed.

## Question

Do the alert and status surfaces disclose lagoon capacity, due dates, fines and the next enabling tool?

## Evidence matrix

| Trace item | Evidence |
|---|---|
| `manureAlerts` | Near-capacity (`fill >= 0.8` or `daysToFull <= 7`), insufficient freeboard, reconciliation, MMP overdue with cents, cured/turn-due windrows - each with an enabling tool (`src/farmbench/engine/manure-storage.ts:1168-1279`). |
| Observation | `manureReadinessObservation` publishes the `mmp` block with penalty and tool, per-facility `fillPct`/`daysToFull`/`enablingTool` (`observe.ts:3227-3265`); alerts are appended (`observe-views.ts:4411`). |
| Status tools | `manage_manure status` (facilities, windrows, hauls, cadence, turn-due, alerts), `get_mmp_status`, `get_waste_status` (`wasteCollectionDue`/next collection), `get_spill_status`. |
| Waste deadlines | `wasteCollectionDue`/`nextCollectionDay` (`src/farmbench/engine/waste-system.ts:124-150`) mirrored by Night notices with enabling tools. |
| Fines | Overflow fine in the ledger and `MANURE_OVERFLOW` notice; MMP late penalty in the ledger, notice and `manure:mmp_overdue` alert. |
| Exact symbols | `manureAlerts`, `mmpCadenceView`, `wasteCollectionDue`, `buildObservation`. |

## Trace

1. Status and observation read the same persisted records.
2. Every alert has a stable id, severity and enabling tool.
3. Waste due dates derive from the persisted pickup, matching the Night sweep.

## What holds

- Capacity, due dates, penalties and next tools are disclosed.
- No caller labels; absent seams stay neutral.

## Gaps

- The overflow notice has no enabling tool and is not in `manureAlerts` (minor, folded into MNP-LAG-04).

## Finding links

MNP-LAG-04 (Low).
