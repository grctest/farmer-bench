# Stage 2 - Recorded-only honesty

**Claim under test:** a `hauling` hire changes only crew-day bookings and the expense ledger, never bin stock, inventory, receivables or field state; no caller silently moves grain; the agent is told the next enabling tool is the real delivery path; and a misleading implementation that implies delivery is flagged.

## Verdict: Partially functional

The state claim holds: no grain moves on either the immediate or booked path. The response payload is misleading (`HU-02`).

## Evidence matrix

| Aspect | Source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| Hauling is in the recorded-only set | `src/farmbench/tools/registry/machinery/hire-contractor.ts:60-64` | source-verified | Pass |
| Booked item persists `recorded_only` | `hire-contractor.ts:620,633-665` (`effectKind`) | source-verified | Pass |
| Night booking effect skips recorded-only | `src/farmbench/engine/coop-system.ts:812-830` | source-verified | Pass |
| Immediate path does not move inventory | `hire-contractor.ts:849-1087` mutates only for harvest, spray, tiling and till; the haul branch `:788-832` only validates | source-verified | Pass |
| Immediate path validates a real lot and bushels | `hire-contractor.ts:788-832` | source-verified | Pass |
| Immediate response claims hauled lot/bushels | `hire-contractor.ts:1169-1177` | source-verified | Fail (`HU-02`) |
| Response also says recorded-only | `hire-contractor.ts:1165-1168` | source-verified | Partially honest - contradictory fields |
| Persisted immediate order has a haul effect | `hire-contractor.ts:1109-1137` (no `effectData` for haul) | source-verified | Pass - no effect |
| Next enabling tool named | `hire-contractor.ts:686,1166-1168` (`haul_load`) | source-verified | Pass |
| No phantom receivable | `hire-contractor.ts:1088-1100` posts only expense/cash | source-verified | Pass |

## Trace

- **Public tool/action.** `hire_contractor { service: 'hauling', fieldId, lotId?, bushels? }`.
- **Registration and availability.** M/A/E; external labour.
- **Handler.** Immediate branch validates `lotId`/`bushels`, charges, appends a complete `haul` order; booked branch persists the window.
- **Engine mutation.** Ledger and cash (immediate) or at Night (booked); no inventory.
- **Scheduler/Night caller.** `settleDueContractorBookings` (`src/farmbench/engine/coop-system.ts:1222-1279`).
- **Persisted state and invariants.** Inventory untouched; one scheduled item removed at settlement.
- **Observation and alerts.** Booking row `recordedOnly: true`.
- **Ledger/NAV.** Expense reduces cash; no inventory change.
- **Evidence class.** Source-verified; no runtime probe.

## Findings

- `HU-02` (Medium): the fields should be renamed to a recorded basis (or omitted) since no lot is hauled.
