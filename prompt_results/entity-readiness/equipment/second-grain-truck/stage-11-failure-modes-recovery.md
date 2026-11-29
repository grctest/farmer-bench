# Stage 11 — Failure modes and recovery — Second grain truck

**Stage verdict: Fully functional (source-verified).** One-unit fault leaves the other productive.

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| Breakdown of one, empty tank, weight/axle/GVW/exemption, shared queue, mud, cold, parts, lien — specific codes | `crop-haul.ts`; `machine-capability.ts`; `machinery-auction.ts` | source-verified |
| Rejected haul rolls back without moving grain/minting cash or hours | `activate_work_order` validation before mutation | source-verified |

## Complete trace
- **Public tool/action:** haul activation per truck, `refuel`, `repair_machine`, `lay_up_machine`, reschedule, lien release.
- **Registration/availability:** guards precede mutation, keyed by machine ID.
- **Handler:** each guard returns code + enablingTool, state unchanged.
- **Engine mutation:** no write on rejection; idempotency prevents double charge.
- **Scheduler/Night:** no settlement for rejected haul.
- **Persisted state/invariants:** state unchanged on rejection; other unit unaffected.
- **Observation/alert:** notices disclose next tool.
- **Ledger/NAV:** no cash/inventory movement on rejection.
- **Evidence class:** source-verified; no runtime crash probe.
