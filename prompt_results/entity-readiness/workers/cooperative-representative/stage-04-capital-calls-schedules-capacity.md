# Stage 4 — Capital calls, schedules and capacity

**Verdict: Fully functional.** Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `capitalCallCents`/10% call | `src/farmbench/engine/coop.ts:32,117-125` | source-verified |
| Called day 30 with 14-day notice | `src/farmbench/engine/coop.ts:35-38` | source-verified |
| `coopCapitalCallTerms` state-derived | `src/farmbench/engine/coop-system.ts:89-104` | source-verified |
| Once-per-year engine scheduling | `src/farmbench/engine/coop-system.ts:112-180` | source-verified |
| `schedule_coop_capital_call`/`pay_coop_call` | `src/farmbench/tools/registry/finance.ts:1591,1804` | source-verified |

## Complete trace

- `schedule_coop_capital_call` creates an obligation; `pay_coop_call` settles it; observation shows call amount/due/enabling tool (`observe.ts:2496-2514`).
- `settleDueCoopCapitalCalls` posts cash into equity on the due day; `applyCoopCallDefault` writes down equity/standing and records a debt after the deferral cap.
- `deliver_to_coop` checks 4000 bu/day against same-day bookings; `SLOT_FULL` points to `schedule_delivery`.

## §3 specific checks

- A missed call reduces equity by 5% and standing by 10 with a `pay_coop_call` notice.
- Delivery bookings are bounded by a published capacity; replay keyed on the booking.
- No runtime proof an agent answers every call in 365 days.

## Findings raised here

- None beyond those in `findings-and-fixes.md`.
