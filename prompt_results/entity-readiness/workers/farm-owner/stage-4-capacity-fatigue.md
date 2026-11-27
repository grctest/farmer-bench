# Stage 4 — Scheduling, capacity, fatigue, and the 12-hour cap

Verdict: **Partially functional**. `ownerCapacityMultiplier` and `slipForOperator` genuinely change scheduled capacity and productive hours, fatigue accrues and persists nightly, and injury pauses orders. The 12-hour cap is not enforced; the published budget is 10 h and the night clamp is 24 h.

## Evidence matrix

| Trace element | Current reality (source-verified) | Exact source symbol | Class |
|---|---|---|---|
| Public tool/action + schema | `get_action_capacity` (schema from fallback keys `{action, ...ids}`), `activate_work_order`, `start_work_order`, `resume_work_order`. | `tools/registry/scheduler.ts:180-268`; `tools/input-schema-fallbacks.json` | source-verified |
| Registration / availability | Scheduler tools phase M/A/E except reads; `get_action_capacity` read-only phase `*`. | `tools/registry/scheduler.ts`, `tools/registry.ts:498-517` | source-verified |
| Handler | Activation binds owner/hired operator; `get_action_capacity` derives capacity from state, never caller input. | `tools/registry/scheduler.ts:225-264`; `tools/registry-work-order-activation.ts:150-192` | source-verified |
| Engine mutation | `runScheduler` pauses exhausted/injured owner orders (`paused_operator`, `paused_owner_injury`), advances productive hours. | `engine/scheduler/index.ts:475-547`, `:587-619` | source-verified |
| Scheduler/Night caller | `slipForOperator` → `workOrderSlipRate(wellbeing, hours)`; `ownerCapacityMultiplier(injury)` multiplies productive hours; `phaseCapacity` applies multiplier to owner crew hours. | `engine/scheduler/index.ts:175-202`, `:591-602`; `engine/scheduler/capacity.ts:106-109`, `:138-160` | source-verified |
| Persisted state + invariants | `workedHoursToday` accumulates per active/paused order at 2 h per phase and is reset to 0 at night; wellbeing seam validated finite 0..100. | `engine/labor-system.ts:632-648`, `:263-311`, `:426-440`; `engine/wellbeing-system.ts:280-299` | source-verified |
| Observation / alert | `ownerHoursForState` publishes budget 10 / used ≤24; `WORK_ORDER_PAUSED`, `PAUSED_OWNER_INJURY` notices name recovery paths. | `engine/scheduler/capacity.ts:196-208`; `engine/scheduler/index.ts:506-546` | source-verified |
| Ledger / NAV settlement | Owner hours never post wages; scheduler posts fuel/wear costs from persisted machine state. | `engine/labor-system.ts:708-886`; `engine/scheduler/index.ts` cost effects | source-verified |

## 12-hour cap check

- `catalog/data/labour/labour.json:25` → 12 h / 1.5×; consumed nowhere (source-verified).
- `engine/wellbeing-system.ts:12` → `SUSTAINABLE_DAILY_HOURS = 10` is a reporting budget only.
- `engine/labor-system.ts:307`, `:327` → night advance clamps hours at `min(24, accumulated)`.
- `engine/scheduler/index.ts:485-496` → exhaustion gate at `fatigue >= 90`.
There is no `workedHoursToday > 12` rejection or overtime band anywhere in the tool/scheduler path. Pushing beyond the cap yields either ordinary progress with extra fatigue/slip or a fatigue pause at 90 — not a priced overtime state.

## Gate assessment

- **Exposed / Reachable / Executed / Observable / Settled** — pass.
- **Effective** — partial: capacity/slip/injury effects are real; daily hour cap and overtime band are not.
- **Repeatable / economical** — not probed.

Finding: **FO-02** (High).
