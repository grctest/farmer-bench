# Stage 11 — Failure modes and recovery — TMR mixer wagon

**Stage verdict: Fully functional (source-verified).**

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| Missing component, empty feed, empty diesel, mud/frozen pad, grounded, broken/serviced wagon, cold start, rejected repair, failed auction — specific codes | `inputs.ts`; `machine-capability.ts`; `machinery-auction.ts` | source-verified |
| Retry rebinds resources without double charge; no failed mix becomes milk/cash | `activate_work_order` validation; `mixTmr` | source-verified |

## Complete trace
- **Public tool/action:** `mix_tmr`, `refuel`, `configure_machine`, `calibrate_equipment`, `repair_machine`, `lay_up_machine`, lien release.
- **Registration/availability:** guards precede mutation.
- **Handler:** each guard returns code + enablingTool via `buildObservation`.
- **Engine mutation:** no write on rejection; idempotency prevents double charge.
- **Scheduler/Night:** no settlement for rejected mix.
- **Persisted state/invariants:** state unchanged on rejection.
- **Observation/alert:** notices disclose next tool.
- **Ledger/NAV:** no cash/inventory movement on rejection.
- **Evidence class:** source-verified; no runtime crash probe.
