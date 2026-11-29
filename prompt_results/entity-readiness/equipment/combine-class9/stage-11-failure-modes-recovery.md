# Stage 11 — Failure modes and recovery — Combine (class 9)

**Stage verdict: Fully functional (source-verified).** Includes a 35-day-lead acquisition arriving after harvest.

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| All enumerated failures have specific codes + enabling tools | `machine-capability.ts`; `machinery.ts`; `machinery-auction.ts` | source-verified |
| Late 35-day lead arrival refused/queued, not silently bypassed | `buy_machine` lead gates; `latePlantingWindowVerdict` | source-verified |
| Rejected harvest rolls back without lot/hours/cash/inventory | `activate_work_order` validation before mutation | source-verified |

## Complete trace
- **Public tool/action:** harvest activation, `refuel`, `unload_grain`, `configure_machine`, `calibrate_equipment`, `repair_machine`, `lay_up_machine`, lien release.
- **Registration/availability:** gates precede mutation.
- **Handler:** each guard returns code + enablingTool, state unchanged.
- **Engine mutation:** no engine write on rejection; idempotency prevents double charge.
- **Scheduler/Night:** no settlement for rejected orders.
- **Persisted state/invariants:** state unchanged on rejection.
- **Observation/alert:** notices disclose next enabling tool.
- **Ledger/NAV:** no cash/inventory movement on rejection.
- **Evidence class:** source-verified; no runtime crash probe.
