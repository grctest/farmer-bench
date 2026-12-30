# Stage 07 — Daily chores: best and worst

## Scope

`CARE_TASK_SPECS` feeding/watering/cleaning/ventilation/observation/movement;
worker binding; persisted herd state; wages once; recoverable skips; no
feed/animal minting.

## Evidence matrix

| Gate | Result | Evidence class | Notes |
|---|---|---|---|
| Exposed | Pass | source-verified | `husbandry_task` (16 tasks), `manage_livestock` (`feed`,`water`,`microclimate`,`movement`) |
| Reachable | Partial | source-verified | feed/water/clean/inspect/vet/dispose exist; **no ventilation or herd-movement care task** |
| Executed | Pass | source-verified | `husbandry_task` binds operator; unknown operator → `PRECONDITION_FAILED` `hire_worker`; owner path `W-owner` |
| Effective | Pass | source-verified | care ledger stamps (`lastFed*`, `lastWaterCheck*`, `recentTasks`), health delta, feed/water reserves, feed component penalty |
| Observable | Pass | source-verified | `careStatus` (due feed/water/bedding/vet/inspect, neglect) in `get_herd_status` |
| Settled & durable | Pass | source-verified | ledger postings once per task (`careTaskClaimedThisTick/Day`); her records persist |
| Repeatable | Pass | source-verified | per-phase chore cap `HERD_CHORE_PHASE_CAP`, overtime pricing |

## Trace

| Layer | Detail | Symbol | Evidence |
|---|---|---|---|
| Task specs | 16 tasks with hours/cost/healthDelta/dutyId; no ventilation, no move | `care.ts:54-180` | source-verified |
| Tool / schema | `husbandry_task` task/operatorId; `manage_livestock` actions | `animal-care.ts:370`; `livestock.ts` | source-verified |
| Handler | `husbandry_task`: validates task, binds operator (owner or hired), applies health delta and ledger via `payCost`, records care task | `animal-care.ts:660-800` | source-verified |
| Worker binding | owner hours unpriced; hired crew wages; per-herd phase chore allowance | `herd-work.ts`; `scheduler/capacity.ts` | source-verified |
| Engine mutation | care stamps; feed/water reserve; `feedLot.components` | `registry-livestock.ts`; `care.ts` | source-verified |
| Night tick | `careStatus` derives overdue feed/water/bedding/vet/inspect; health penalty per day; `beddingScore` in welfare | `care.ts:careStatus`; `livestock-welfare.ts:160` | source-verified |
| Observation | `get_herd_status` care ages/neglect flag/reasons | `observe.ts`; `livestock.ts` | source-verified |
| Ledger / NAV | expenses posted on feed/water/clean/vet; no animal/feed minting (components debited) | `registry-livestock.ts:860-980` | source-verified |
| Recovery | a skipped/blocked chore leaves care ages to drift and the next task remains callable; `enableTool` hints name the hiring tool | `animal-care.ts` | source-verified |

## Findings

- **SW-10 (Low)** — `CARE_TASK_SPECS` omits ventilation and herd-movement
  chores; they exist only as `manage_livestock` actions.
- **SW-05 (Medium)** — facility capacity not used by welfare/chores.

## Verdict

**Fully functional** for feed/water/clean/observe chores with real worker
binding and durable care state. Ventilation and move are reachable as direct
actions but not bound chores (SW-10).

