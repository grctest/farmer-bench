# Stage 1 - Orientation

Does `get_herd_status`, `get_welfare_report` and `get_observation` disclose procedure history, species eligibility, due follow-ups, operator qualifications and next actions?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `get_herd_status` and `get_welfare_report` are registered (`src/farmbench/tools/registry/animal-care.ts:884`; livestock read tools in `src/farmbench/tools/livestock/livestock.ts`); `get_observation` is part of the observation surface. |
| Reachable | Pass | Read tools are phase `*` and need only a livestock herd. |
| Executed | Pass | Read-only handlers return persisted herd state. |
| Effective | Partial | Procedure records and the sale multiplier are published (`src/farmbench/engine/observe.ts:519-525`), but `followUpDueDay` is never read. |
| Observable/recoverable | Fail for follow-ups | No alert or status field exposes a due complication follow-up (see RP-02). |
| Settled/durable | Pass | Reads only; no settlement. |
| Repeatable | Pass | Pure reads. |

## Trace

- Public tool/action: `get_herd_status`, `get_welfare_report`, `get_observation`.
- Registration/availability: livestock read group; `available` requires a herd.
- Handler: read-only observation builders.
- Engine mutation: none.
- Scheduler/Night caller: none.
- Persisted state/invariants: reads `HerdState.procedures`, `procedureSequence`.
- Observation/alert: `procedureSaleMultiplier` is published from `herd.procedures` in `src/farmbench/engine/observe.ts:525`.
- Ledger/NAV: none.
- Source symbols: `src/farmbench/engine/observe.ts:519`, `src/farmbench/engine/livestock-welfare.ts#procedureSaleMultiplier`.
- Evidence class: source-verified.

## Notes

Species eligibility is discoverable only indirectly: the procedure table and `procedureAllowsSpecies` live in `src/farmbench/engine/routine-husbandry.ts:39-115`, but the orientation tools do not list which procedures a herd's species can receive. Operator qualification is likewise not summarized in `get_herd_status`; the agent learns it from a rejection (`OPERATOR_NOT_QUALIFIED` with `enablingTool: manage_workforce`, `src/farmbench/tools/livestock/registry-livestock-husbandry.ts:1417-1418`). This is agent friction, not a broken loop.
