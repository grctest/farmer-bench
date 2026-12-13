# Stage 2 - Recorded-only honesty

**Claim under test:** the hire changes only crew-day bookings and the expense ledger, not bin stock, inventory, receivables or field state; no hidden caller moves grain; the observation points at the real delivery path; and a payload implying grain was trucked is flagged.

**Verdict: Partially functional (`TR-02`).**

The state claim holds. The response is misleading.

## Evidence matrix

| Aspect | Source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| Trucking is recorded-only at hire | `hire-contractor.ts:60-64,620,643` | source-verified | Pass |
| Night settlement skips recorded-only | `src/farmbench/engine/coop-system.ts:812-830` | source-verified | Pass |
| Immediate branch moves no inventory | `hire-contractor.ts:849-1087` (no haul mutation) | source-verified | Pass |
| Lot/bushels validated | `hire-contractor.ts:788-832` | source-verified | Pass |
| Response claims hauled lot/bushels | `hire-contractor.ts:1169-1177` | source-verified | Fail (`TR-02`) |
| Response also says recorded-only | `hire-contractor.ts:1165-1168` | source-verified | Contradictory |
| No hidden feed/grain effect | no inventory write on the path; the completed order has no effect data (`:1109-1137`) | source-verified | Pass |
| Next enabling tool | `hire-contractor.ts:686,1166-1168` (`haul_load`) | source-verified | Pass |
| No phantom receivable | `hire-contractor.ts:1088-1100` | source-verified | Pass |

## Trace

- **Public tool/action.** `hire_contractor { service: 'trucking', fieldId, lotId?, bushels? }`.
- **Registration and availability.** M/A/E; external labour.
- **Handler.** Immediate validation, charge, appended complete haul order; booked window persisted.
- **Engine mutation.** Ledger/cash; no inventory.
- **Scheduler/Night caller.** `settleDueContractorBookings`.
- **Persisted state and invariants.** Inventory untouched.
- **Observation and alerts.** Booking row `recordedOnly: true`.
- **Ledger/NAV.** Expense only.
- **Evidence class.** Source-verified; no runtime probe.

## Findings

- `TR-02` (Medium).
