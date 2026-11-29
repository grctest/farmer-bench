# Stage 11 — Failure modes and recovery — Combine (used class 7)

**Stage verdict: Fully functional (source-verified).** Enumerated failures have specific, non-destructive codes and enabling tools.

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| Empty tank / full grain / mismatch / out-of-window / overdue / rock / mud / frost / cold / parts / lien | `scheduler/machine-capability.ts`; `machinery.ts`; `machinery-auction.ts` | source-verified |
| Rejected harvest rolls back; no lot/hours/cash/inventory minted | `activate_work_order` validation before mutation; `harvest.ts` | source-verified |
| Enabling tools disclosed | `buildObservation` `infrastructure.machines.enablingTool`; rejection `data` | source-verified |

## Complete trace
- **Public tool/action:** harvest activation, `refuel`, `unload_grain`, `configure_machine`, `calibrate_equipment`, `repair_machine`, `lay_up_machine`, lien release.
- **Registration/availability:** gates run before mutation in activation path.
- **Handler:** each guard returns a code + `enablingTool` and leaves state unchanged.
- **Engine mutation:** no engine write on rejection; idempotency key prevents double charge on retry.
- **Scheduler/Night:** no settlement for rejected orders.
- **Persisted state/invariants:** state unchanged on rejection.
- **Observation/alert:** notices/alerts disclose the next enabling tool.
- **Ledger/NAV:** no cash/inventory movement on rejection.
- **Evidence class:** source-verified; no runtime crash probe performed.
