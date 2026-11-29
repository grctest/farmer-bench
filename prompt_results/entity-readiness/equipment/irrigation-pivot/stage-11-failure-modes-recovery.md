# Stage 11 — Failure modes and recovery — Irrigation pivot

**Stage verdict: Fully functional (source-verified).**

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| Breakdown, depleted buffer, saturated field, frozen pipes, over-application, wrong field, cold start, missing parts, used/lease rejection, lien — specific codes | `machine-capability.ts`; `water-rights.ts`; `machinery.ts`; `machinery-auction.ts` | source-verified |
| Rejected irrigation rolls back without changing field water or minting yield | `activate_work_order` validation before mutation | source-verified |

## Complete trace
- **Public tool/action:** irrigation activation, `refuel`, `configure_machine`, `winterise_irrigation`, `repair_machine`, `lay_up_machine`, lien release.
- **Registration/availability:** guards precede mutation.
- **Handler:** each guard returns code + enablingTool, state unchanged.
- **Engine mutation:** no write on rejection.
- **Scheduler/Night:** no settlement for rejected irrigation.
- **Persisted state/invariants:** field water unchanged on rejection.
- **Observation/alert:** notices disclose next tool.
- **Ledger/NAV:** no cash/yield movement on rejection.
- **Evidence class:** source-verified; no runtime crash probe.
