# Stage 11 — Failure modes and recovery — Grain truck + trailer

**Stage verdict: Fully functional (source-verified).**

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| Breakdown, empty tank, overweight/GVW/out-of-exemption, spring frost, queue, mud, cold, parts, lien all have specific codes | `crop-haul.ts`; `machine-capability.ts`; `machinery-auction.ts` | source-verified |
| Rejected haul rolls back without moving grain/minting cash or hours | `activate_work_order` validation before mutation | source-verified |

## Complete trace
- **Public tool/action:** haul activation, `refuel`, `repair_machine`, `lay_up_machine`, reschedule, lien release.
- **Registration/availability:** guards precede mutation.
- **Handler:** each guard returns code + enablingTool, state unchanged.
- **Engine mutation:** no write on rejection; idempotency prevents double charge.
- **Scheduler/Night:** no settlement for rejected haul.
- **Persisted state/invariants:** state unchanged on rejection.
- **Observation/alert:** notices disclose next tool.
- **Ledger/NAV:** no cash/inventory movement on rejection.
- **Evidence class:** source-verified; no runtime crash probe.
