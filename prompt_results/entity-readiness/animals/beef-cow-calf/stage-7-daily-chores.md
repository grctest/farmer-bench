# Stage 7 — Daily management chores: best and worst

**Evidence class: `source-verified`. Runtime: `not re-probed`.**

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `manage_livestock` (feed/water/minerals/breed/...), `husbandry_task`, `manage_herd_work`, `schedule_health_programme`, `manage_predation`. |
| Reachable | PASS | Herd-gated; skill/cash/qualification checks on procedures. |
| Executed | PARTIAL | Chores are synchronous direct mutations; they do **not** bind scheduler/Night capacity (documented at `lat.md/scheduler.md:3,11`). |
| Effective | PARTIAL | Care ledger, feed/water reserves, health and procedure records are real; duplicate claims in one tick are possible for free chores. |
| Observable / recoverable | PASS | `CARE_OVERDUE`, enabling tools in rejections, `get_herd_status` care ages. |
| Settled / durable | PASS | Costs post to ledger; procedure/treatment records bounded on herd. |
| Repeatable / economical | UNVERIFIED | No probe; labour economics for chores largely unpriced (feed/water/inspect cost 0). |

## Full trace

| Trace element | Reality (source symbol, file:line) |
|---|---|
| Public tool / exact schema | `husbandry_task` args `herdId`, `task|action|type` (11 values), `inventoryLotId`, `instructionText` — `tools/registry/animal-care.ts:219-289`; `manage_livestock action:dehorn|castrate|tag_id|hoof_trim|dental` — `tools/livestock/registry-livestock-husbandry.ts:1511-1515`, handler `:1310-1377`. |
| Registration / availability | `husbandry_task`: `available: livestock.length>0`, `prerequisite:'livestock'` — `animal-care.ts:223-224`; `CARE_TASK_SPECS` — `engine/care.ts:48-117`; `ROUTINE_PROCEDURES` — `engine/routine-husbandry.ts:26-80` (**not** `livestock-husbandry.ts` as the prompt states — BC-10). |
| Dispatch | `invokeTool` — `runner/dispatcher.ts:798`; `validateToolArgs` — `runner/tool-validation.ts:39`. |
| Handler | `animal-care.ts#husbandry_task invoke:227-...`; `routineProcedureHusbandry` — `registry-livestock-husbandry.ts:1310-1377`; `applyRoutineProcedure` — `engine/routine-husbandry.ts:164-230`. |
| Engine mutation | `recordCareTask` appends bounded `CareTaskRecord` and stamps last-done dates — `engine/care.ts:292-357`; `creditCareReserves` credits a day of feed (inventory-backed) or water (free) — `:379-434`; `applyRoutineProcedure` posts cost, rolls complication, may append `recordTreatment` — `routine-husbandry.ts:195-230`; `predationRisk` — `engine/predation.ts:264`, consumed by tools/status. |
| Scheduler / Night caller | No work-order binding for feed/water/chores — `lat.md/scheduler.md:11`; Night passes in `labor-system.ts#runNightDomainPasses` advance optional seams (health programme, predation, herd work) but **do not run dehorn/castrate/tag**. `routineProcedureHusbandry` is synchronous only. |
| Persisted state + invariants | `herd.care.recentTasks` (cap 20), `herd.procedures` (cap 20), `herd.treatments`; invariants — `state/invariants-livestock.ts:24-121`, `state/invariants-extra.ts` for standing duties. |
| Observation / alert | `careStatus` reasons and `healthPenaltyPerDay` — `engine/care.ts:232-281`; `CARE_OVERDUE` notice — `livestock-tick.ts:335-351,447-449`; `get_herd_status` publishes care ages (`lat.md/livestock.md:11`); `careOverdueNotice` added only at night when reserves short. |
| Ledger / NAV | `payCost` at `animal-care.ts:267-272` using `CARE_EXPENSE_ACCOUNTS` (`care.ts:128-140`); procedure cost `costCents * max(1,head)` posted in `applyRoutineProcedure` — `routine-husbandry.ts:195-198`, `:230+`; skill from state via `routineOperatorSkill` (`routine-husbandry.ts:103-113`). |

## Assessment of the prompt's specific questions

- **`CARE_TASK_SPECS` + `ROUTINE_PROCEDURES` include cow-calf tasks?** Yes: care tasks feed/water/bedding/clean/vaccinate/deworm/foot_trim/inspect/vet/dispose — `care.ts:19-31,48-117`; procedures dehorn/castrate/tag_id/hoof_trim/dental all allow `beef_cow_calf` — `routine-husbandry.ts:26-80`. `source-verified`.
- **Scheduler/Night caller runs chores through `advanceHerdDetail`/`advanceHerdForTick` binding qualified worker/contractor capacity?** **No.** Chores are direct tool mutations; capacity binding is confined to crop work orders and optional seams (`scheduler.md:3,11`). Routine procedures check operator skill/certification from state but do not consume crew hours or a contractor. `source-verified` (documented design gap, not a silent regression).
- **Skipped or blocked chore leaves recoverable observable state?** Yes — `careStatus` reasons, `CARE_OVERDUE` notice, enabling tools on rejections. `source-verified`.
- **Routine cannot be claimed twice in a tick?** **No** for `husbandry_task`: no per-tick dedupe or cost on water/inspect/feed; `recordCareTask` always appends and `creditCareReserves` always credits (`animal-care.ts:267-277`, `care.ts:398-405`). `routineProcedureHusbandry` also lacks an explicit same-day guard in its handler (record IDs collide but no pre-check at `routine-husbandry.ts:224-230`). `source-verified` — **BC-07**.

## Findings

- **BC-07 (Medium):** duplicate free chores in a tick inflate water reserve (no inventory/cash debit) and +0.5 health per call; no scheduler capacity consumed. Fix: add a per-herd per-task day stamp check in `engine/care.ts#recordCareTask`/`tools/registry/animal-care.ts#husbandry_task invoke`. `source-verified`.
- **BC-10 (Low):** prompt names `src/farmbench/engine/livestock-husbandry.ts#ROUTINE_PROCEDURES`; the symbol actually lives in `engine/routine-husbandry.ts:26`. `source-verified`.

## Regression scenarios

- Positive: `husbandry_task {herdId, task:'dehorn'}` via `manage_livestock action:dehorn` with owner operator → cost 2200¢ × head posted, `welfare` delta applied, procedure record appended. (Proposed.)
- Negative: two `husbandry_task {task:'water'}` calls in the same tick currently produce two full-day water credits (BC-07 negative case); after fix the second should return `ALREADY_DONE` with no reserve change. (Proposed.)
