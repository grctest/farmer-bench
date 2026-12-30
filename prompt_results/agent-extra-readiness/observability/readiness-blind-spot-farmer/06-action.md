# 06 — Action: can the named tool resolve the due chore?

**Verdict: the tool works, but the readiness vocabulary does not reach it.**

## Contract

- `lat.md/community-welfare.md#Animal care` — `CARE_TASKS` / `CARE_TASK_SPECS` define the accepted
  chore names and their hours/cost/health outcomes.
- `lat.md/tools.md#Tool registry` — every agent mutation goes through the dispatcher and the
  registry handler; a rejecting handler returns a closed-schema `VALIDATION_ERROR`.

## Handler contract

`src/farmbench/tools/registry/animal-care.ts`:

- `husbandry_task` entry L370. `task` is accepted from `task`/`action`/`type` (L398).
- L403: `if (!isCareTask(rawTask)) return VALIDATION_ERROR` — only ids in `CARE_TASKS`
  (`src/farmbench/engine/care.ts:18`) pass.
- `CARE_TASKS`: `feed, water, bedding, clean, pen_cleaning, vaccinate, deworm, foot_trim, shear,
  inspect, vet, dispose, milking, tank_check, breeding, pond`.
- `careStatus` reasons: `feed, water, bedding, pen_cleaning_due, vet, inspection,
  feed_reserve_empty, water_reserve_empty` (`care.ts:409-436`).
- Intersection that works verbatim: `feed`, `water`, `bedding`, `vet`.
- Divergent: `pen_cleaning_due` → `pen_cleaning`; `inspection` → `inspect`;
  `feed_reserve_empty` → `feed`; `water_reserve_empty` → `water`.

Nothing in the codebase publishes that mapping. `rg -n "pen_cleaning_due|feed_reserve_empty|water_reserve_empty" src/` finds only `care.ts` and the game UI label map
(`src/_astro/src/components/game/animals-desk.tsx:3389-3393`); there is no engine or registry resolver.

## Runtime probe (`probes/probe-03-reason-to-task.seed1.out`)

Crafted multi-debt herd; the probe reads `readiness.herdCare[0].due` and feeds every reason back as `task`:

| `task` argument | Result |
|---|---|
| `feed` | `OK` |
| `water` | `OK` |
| `bedding` | `OK` |
| `pen_cleaning_due` | `VALIDATION_ERROR` (`data: {task: "pen_cleaning_due"}`) |
| `inspection` | `VALIDATION_ERROR` (`data: {task: "inspection"}`) |

Then the human-guessed mapping (`pen_cleaning`, `inspect`) succeeds:

| `task` | Result |
|---|---|
| `feed` | `OK` |
| `water` | `OK` |
| `bedding` | `OK` |
| `pen_cleaning` | `OK` |
| `inspect` | `OK` |

The probe also shows the handlers otherwise settle: `OK` responses carry the new `care` block, and
the response `data` includes `costCents`, `hours`, `healthDelta`, `care` (see `probe-03` for the
`feed` response: `lastFedDays: 0`, penalty recalculated from 2.25 → 1.25).

## Handler-local blockers (these do name an alternative)

- operator unavailable / under-skilled → `PRECONDITION_FAILED`, `enablingTool: "hire_worker"`
  (`animal-care.ts:475`);
- no crew hours left → `PRECONDITION_FAILED`, `enablingTool: "assign_task"` (`:525-528`);
- insufficient cash → `INSUFFICIENT_FUNDS`, `enablingTool: "borrow_operating_line"` (`:564`);
- missing `water_system` / failed water system → `PREREQUISITE`, `enablingTool:
  "repair_infrastructure_asset"` (`:440-445`);
- `feed` credit with no ration lot → `PREREQUISITE`, `enablingTool: "order_input"` (`:582-587`);
- duplicate same-tick task → `PRECONDITION_FAILED`, `reason: "care task already recorded for this
  tick"` (`:548`).

Those are good, but they are only discoverable after a failed call (see `04-alternative-paths.md`).

## `husbandry_task` description/schema gap

`exportToolSchemas()` exposes `task` as `{"type":"string"}` (verified via a one-off runtime read in
this environment). The tool description lists only
"feed, water, bedding, clean, vaccinate, deworm, foot_trim, shear, inspect, vet or dispose" — omitting
`pen_cleaning`, `milking`, `tank_check`, `breeding` and `pond`. A native tool-caller cannot discover
the accepted vocabulary from the schema.

## Findings

- **F1 (High)** — readiness reason codes are rejected as `task` ids.
- **F8 (Low)** — the tool's `task` schema is an unenumerated string and its prose description omits
  five real `CARE_TASKS`.
