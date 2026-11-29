# Stage 11 — Failure modes and recovery — Milking parlor

**Stage verdict: Fully functional (source-verified).**

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| Over-capacity, full tank, missing operator, grounded/broken, mastitis/withdrawal holds, cold start, rejected repair, failed auction — specific codes | `registry-livestock.ts`; `machine-capability.ts`; `machinery-auction.ts` | source-verified |
| Retry rebinds cow/labour/tank without double-posting milk/cash; no failed milking becomes saleable | `activate_work_order` validation; `registry-livestock.ts` | source-verified |

## Complete trace
- **Public tool/action:** milk collect, `configure_machine`, `repair_machine`, `lay_up_machine`, lien release.
- **Registration/availability:** guards precede mutation.
- **Handler:** each guard returns code + enablingTool via `buildObservation`.
- **Engine mutation:** no write on rejection; idempotency prevents double charge.
- **Scheduler/Night:** no settlement for rejected milking.
- **Persisted state/invariants:** state unchanged on rejection.
- **Observation/alert:** notices disclose next tool.
- **Ledger/NAV:** no cash/milk movement on rejection.
- **Evidence class:** source-verified; no runtime crash probe.
