# Stage 11 - Observation and the next enabling tool

**Claim under test:** observation discloses eight-week quotes, booked share, remaining crew-days, booked week and field, locked cost, whether the enabling application ran and whether external labour is allowed; alerts name the exact gate.

## Verdict: Partially functional (Low `SP-08`)

## Evidence matrix

| Aspect | Source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| Eight-week spraying quotes | `src/farmbench/engine/observe-views.ts:4823-4846` | source-verified | Pass, but year omitted (`SP-08`) |
| Quote uses current year | `src/farmbench/engine/observe-views.ts:4827` (`contractorWeekQuote(sprayingSeed, 'spraying', weekIndex)`) | source-verified | Fail (`SP-08`) |
| Booked share / remaining | `observe-views.ts:4828-4846` | source-verified | Pass |
| Booking rows | `observe-views.ts:4747-4821` | source-verified | Pass |
| Booking capacity year | `observe-views.ts:4771-4782` | source-verified | Fail (`SP-08`) |
| Locked cost | `observe-views.ts:4804-4806` | source-verified | Pass |
| Enabling application ran | `observe-views.ts:4814-4820` (`enablingApplied`) | source-verified | Pass with a caveat: it accepts a completed `plant_crop` order with the same booking id, not only `spray_field` |
| External labour allowed | `src/farmbench/engine/observe.ts:3677` | source-verified | Pass |
| Alert names `spray_field` | `src/farmbench/engine/observe-alerts.ts:3803` | source-verified | Pass for spraying |

## Trace

- **Public tool/action.** `buildObservation` contractor slice; `get_contractor_market`.
- **Registration and availability.** Reporting pass.
- **Handler.** `v6ObservationViews(state, seed)`.
- **Engine mutation.** None.
- **Scheduler/Night caller.** Not applicable.
- **Persisted state and invariants.** Reads bookings and reputation.
- **Observation and alerts.** As matrix.
- **Ledger/NAV.** Not applicable.
- **Evidence class.** Source-verified; no runtime probe.

## Findings

- `SP-08` (Low): pass `clock.yearIndex` to the quotes.
- Related Low (folded into `SP-08`): `enablingApplied` is service-agnostic, so a plant order carrying the booking id could mark a spray booking as applied even though Night's `boundSprayApplication` would reject it.
