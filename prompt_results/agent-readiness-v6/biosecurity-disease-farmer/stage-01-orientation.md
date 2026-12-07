# Stage 1: Orientation

Whether disease, quarantine, arrival-standstill, certificate, treatment and withdrawal reads are consistent and name the next containment action.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Verified | `get_herd_status`, `get_livestock_movements` (phase `*`), `manage_livestock action=inspect`, `action=standstill_status` (`M/A/E`; `tools/livestock/registry-livestock-followups.ts:507-519`). |
| Reachable | Verified | Requires livestock ownership for the `manage_livestock` manage tool (`tools/livestock/livestock.ts:88-91`). |
| Executed | Verified (symbol) | `standstillStatus` (`engine/livestock-reportable.ts:285`), health/inspection payloads. |
| Effective | Verified | Reads the same `herd.disease`, `quarantineUntilDay`, `treatments`, `movements` that the gate consumes. |
| Observable | Verified | Standstill status returns `active`, `pathogen`, `daysRemaining`, `reportable`, `movementBlocked`, zones; sale refusals carry `enablingTool` (`engine/livestock-sale-gate.ts:117-138`). |
| Settled | N/A | Read-only. |
| Repeatable | Verified | Pure reads. |

## Trace

- Public tool/action: `get_herd_status`, `get_livestock_movements`, `manage_livestock action=inspect|standstill_status`.
- Registration/availability: livestock domain, read/`M/A/E` as noted.
- Handler: `standstillFollowup`, inspect branch of `manageLivestock`.
- Engine mutation: none.
- Scheduler/Night caller: none.
- Persisted state/invariants: `HerdState.disease`, `treatments`, `movements`.
- Observation/alert: standstill and herd-decision projections.
- Ledger/NAV: none.
- Source symbol: `src/farmbench/engine/livestock-reportable.ts#standstillStatus`.
- Evidence class: source-verified.

## Verdict

Fully functional. The read surface exposes the persisted containment state and the next enabling tool.
