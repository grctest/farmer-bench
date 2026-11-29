# Stage 02 — Work enabled and compatibility — TMR mixer wagon

**Stage verdict: Fully functional (source-verified).** `construct` is reachable; no shadow registration.

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| `construct` in `EQUIPMENT_OPERATIONS`; registry/schema/availability | `equipment.ts#EQUIPMENT_OPERATIONS:8`; `machinery.ts#machineryToolEntries`; `machinery-configure.ts` | source-verified |
| `checkMachineConfigure` treats T1 specialist correctly | `machinery.ts#checkMachineConfigure:701` | source-verified |
| Handler binds wagon, operator skill, enabling feed inventory | `scheduler/machine-capability.ts`; `inputs.ts#mixTmr` | source-verified |
| No second `construct` registration shadowing it | `TOOL_REGISTRY` single entry per action | source-verified |

## Complete trace
- **Public tool/action:** `configure_machine`, `start_work_order`/`activate_work_order` (`construct`), `mix_tmr`.
- **Registration/availability:** one entry per action; specialist domain gate.
- **Handler:** activation binds wagon/operator/feed; missing feed queues with actionable next step.
- **Engine mutation:** `mixTmr` draws feed lots, posts fuel/wear, persists ration state.
- **Scheduler/Night:** construct order progresses through scheduler.
- **Persisted state/invariants:** feed lot quantities persist.
- **Observation/alert:** specific rejection codes with enabling tools.
- **Ledger/NAV:** feed/fuel valued from persisted state.
- **Evidence class:** source-verified.
