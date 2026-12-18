# Stage 6 - Action

**Question:** can the named tool actually resolve the due chore and settle it in
state?

**Verdict: MOSTLY.** The underlying chores settle real state, but the ids the
readiness row publishes are not the ids the tool accepts, and two care
authorities account differently (H1, M1, M5, M6).

## Design-doc expectations

- `lat.md/community-welfare.md#Animal care`: care tasks are recorded, aged and
  checked; `CARE_TASK_SPECS` publishes hours, cash cost and health delta.
- `lat.md/livestock-systems.md#Routine procedures`: `manage_livestock`'s action
  table dispatches routine procedures including `pen_cleaning`.
- `lat.md/scheduler.md` (Work orders): "Routine care actions remain immediate
  but increment a per-herd phase chore counter up to `HERD_CHORE_PHASE_CAP`".

## Evidence

`husbandry_task` handler: `src/farmbench/tools/registry/animal-care.ts:360-880`.
It validates `isCareTask` (396-404), gates water (405-443), operator (444-495)
and crew hours (496-535), pays `CARE_TASK_SPECS.costCents`
(care.ts:54-162) plus bound wages (536-560), calls
`care.ts#recordCareTask` (515-592) and `care.ts#creditCareReserves` (615-703),
and returns the post-action `careStatus` (860-870).

Per published reason:

| Readiness reason | Accepted task | Settles? | Notes |
|---|---|---|---|
| `feed` | `feed` | yes | stamps last-fed, credits one day of feed from a kg ration lot |
| `water` | `water` | yes | stamps last water check, credits one day of water; needs working `water_system` |
| `bedding` | `bedding` | yes | stamps last bedding; also clears `pen_cleaning_due` |
| `pen_cleaning_due` | **not an id**; `pen_cleaning`/`clean`/`bedding` work | yes if translated | `pen_cleaning` is accepted (routine-husbandry.ts:364-365) but omitted from the description |
| `vet` | `vet` | yes | health +5, costs 15,000 |
| `inspection` | **not an id**; `inspect` works | yes if translated | stamps last inspection |
| `feed_reserve_empty` | **not an id**; `feed` works | yes if ration lot covers the day | silent no-op credit when the lot is short (M5) |
| `water_reserve_empty` | **not an id**; `water` works | yes | |

Additional action paths: `manage_livestock action=feed|water` (opening script
uses this, scripted-day-loop.ts:34-56, 149-160), `manage_livestock
action=pen_cleaning` (registry-livestock.ts:3628, routine-husbandry.ts:364-365),
and `manage_workforce action=roster|run_round` for standing duties
(workforce.ts:97-101, 527-585).

## What works

- Chores are real mutations: the care ledger, health delta, reserves, wages,
  ledger postings and disposal/deadstock clearance all settle.
- Idempotency is enforced (`careTaskClaimedThisTick`, care.ts:478-490; the
  handler checks before paying at 536-547).
- A successful call returns the updated `careStatus`, so the agent can see the
  reason clear.

## What is broken or missing

- Four reason ids are rejected with `VALIDATION_ERROR` (H1). `manage_workforce
  roster` rejects them too.
- `pen_cleaning` (the natural fix for `pen_cleaning_due`) is absent from the
  tool description and there is no task enum (M1).
- `husbandry_task` can return `OK` while `feed_reserve_empty` persists because
  `creditCareReserves` silently no-ops on a short lot (care.ts:653-666, M5).
- `husbandry_task` does not charge the per-herd phase chore overtime that
  `manage_livestock` direct actions charge (`recordDirectHerdChore`,
  registry-livestock.ts:355-365; herd-work.ts:143-190), and it does not clear a
  matching standing duty (`runDutyRound`, workforce.ts:527-585) (M6).

## Fix

Map reasons to tasks at the source (H1), publish the full task enum (M1),
pre-check the reserve lot or return a partial-credit result (M5), and route
both direct-care tools through one engine entry point that owns chore capacity
and duty completion (M6).
