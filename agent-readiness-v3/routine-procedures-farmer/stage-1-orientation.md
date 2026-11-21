# Stage 1 — Orientation

## Intended behavior (lat.md)

The agent should see what routine work is due, who is skilled enough to do it, and what has already been banked on each herd. `lat.md/livestock-systems.md#Routine procedures` says procedures leave bounded records on the herd; `lat.md/livestock.md#Herds` says `get_herd_status` publishes ledger-derived care ages/reasons; `lat.md/tools.md#Observations` says the compact view exposes herds, care-due reasons and a `readiness` view of each hand's skill; `lat.md/community-welfare.md#Owner work capacity` says `buildObservation` adds an owner view with capabilities and delegation alternatives.

## What works now

- `get_observation` (seed 1) publishes `herds[]` with `healthPct`, `breeding` due dates, `treatments` and care `due` reasons, plus `readiness.crew` carrying each worker's `skill` (`src/farmbench/engine/observe.ts:684-830`, `:1209`). A technician can see herd health and available skill.
- `manage_livestock action=inspect` returns the raw `HerdState` (`src/farmbench/tools/livestock/registry-livestock.ts:85-104`), which **does** include the `procedures` array once a procedure has been posted. Probe: after one `tag_id`, inspect returned `[{id:"PROC-0-1",procedureId:"tag_id",yearIndex:0,day:1,complication:false}]`.
- Opening herds are visible (`get_herd_status` returns H-001 layer, 60 head); a cattle/sheep herd must be bought for the four non-tag procedures.

## What is broken / missing now

- **No "due" concept exists.** `ROUTINE_PROCEDURES` (`src/farmbench/engine/routine-husbandry.ts:16-70`) carries cost, skill floor, welfare delta, complication rate and species — but no interval, due day or last-done age. There is nothing for an orientation tool to surface as "due"; the agent can only guess from `day` on old records.
- **The procedure catalog is not exposed by any read tool.** `get_herd_guide` is housing economics only (`src/farmbench/tools/registry/housing.ts:525-540`). There is no `get_routine_procedure_status`/`get_procedure_catalog` tool; costs and skill floors live only in source and `lat.md`.
- **Standard status reads hide procedure history.** `get_herd_status` builds `base` from many herd fields but never `procedures` (`src/farmbench/tools/registry/foundation.ts:142-225`); `buildObservation` similarly omits it (`src/farmbench/engine/observe.ts:684-830`). The agent must know to use `inspect`.
- **No skill-gap or hazard prompt.** The observation's opportunity list is generic (`"herd"` -> `manage_livestock`, `"livestock_processing"` -> `send_to_processing`) and never names a procedure or an under-skilled operator.
- **Acquisition is a hidden prerequisite for the core loop.** `manage_livestock` description advertises care/sale/water but not the five procedures or their species gates; the opening layer herd only allows `tag_id`.

## Exact fixes

1. Add `routineProcedureAlerts(state, clock)` to `src/farmbench/engine/routine-husbandry.ts` that returns, per herd, legal procedures never/overdue-recorded, each procedure's `costCents`/`minSkill`/`complicationRate`, and the best available operator (worker id + skill) with a `SKILL_GAP` flag; call it from `buildObservation` (`src/farmbench/engine/observe.ts:915-945`) alongside `herdHealthAlerts`/`herdWorkAlerts`.
2. Add a read-only `get_routine_procedure_status` tool in `src/farmbench/tools/livestock/livestock.ts` that projects `ROUTINE_PROCEDURES` plus each herd's `procedures` (bounded 20) and complication flags; expose it in `LIVESTOCK_ONLY_TOOLS`-style gating only when a herd exists.
3. Add `procedures` (last 5 records, id/procedureId/day/complication) to `herdStatus()` in `src/farmbench/tools/registry/foundation.ts:142`, so the named status tool matches its `lat.md` contract.
4. Extend `manage_livestock` description in `src/farmbench/tools/livestock/livestock.ts` to name all five procedures, their species gates, and that buying cattle/sheep/swine is required for the non-tag procedures.
5. Add an explicit `dueDays`/`intervalDays` to each `ROUTINE_PROCEDURES` entry only if the product wants periodicity; otherwise document them as one-off paid actions and alert on "never performed" rather than "overdue".
