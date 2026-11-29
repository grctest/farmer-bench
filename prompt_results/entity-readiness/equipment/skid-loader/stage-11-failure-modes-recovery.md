# Stage 11 — Failure modes and recovery — Skid loader

**Stage verdict: Fully functional (source-verified).**

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| Breakdown, empty tank, grounded site, mismatched attachment, cold refusal, missing parts, still-failing structure, storm >40% cap, lien — specific codes | `machine-capability.ts`; `machinery-repair.ts`; `machinery-auction.ts` | source-verified |
| Rejected construction rolls back without restoring condition/free hours/cash | `activate_work_order` validation before mutation | source-verified |

## Complete trace
- **Public tool/action:** construct activation, `refuel`, `configure_machine`, `repair_machine`, `repair_structure`, `lay_up_machine`, lien release.
- **Registration/availability:** guards precede mutation.
- **Handler:** each guard returns code + enablingTool, state unchanged.
- **Engine mutation:** no write on rejection.
- **Scheduler/Night:** no settlement for rejected job.
- **Persisted state/invariants:** state unchanged on rejection.
- **Observation/alert:** notices disclose next tool.
- **Ledger/NAV:** no cash/condition movement on rejection.
- **Evidence class:** source-verified; no runtime crash probe.
