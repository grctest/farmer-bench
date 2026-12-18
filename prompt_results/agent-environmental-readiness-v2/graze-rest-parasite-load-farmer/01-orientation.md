# Stage 1 — Orientation

**Question:** does the paddock readout expose parasite load, days grazed and days rested *before allocation*?

Persona note: the agent starts with no paddocks in the opening state (`scenario.ts` has no
`paddocks` seam), so the loop is: `assign_pasture` → `establish_paddock` → `rotate_pasture`
(or `move_herd`) → `graze_paddock`. It needs a load/rest readout to choose where to graze.

## Design intent (docs)

- `lat.md/livestock-systems.md#Housing and grazing` — `grazing.ts#grazePaddock`,
  `restPaddockGrowth`, `PARASITE_DECAY_PER_REST_DAY`; rotation and residual bounds; the nightly
  rest clock `advancePaddocksNight`; `move_herd`/`rotate_pasture` persist `HerdState.paddockId`
  and `graze_paddock` refuses a mismatched location.
- `lat.md/livestock-systems.md#Welfare and husbandry` — `drenchEfficacy`, FEC validity window.
- `lat.md/tools.md#Agent tools` — the observation is the agent's ground truth; a read must be
  on `Observation` or a registered read tool to be visible.

## What works (source-verified)

- `src/farmbench/engine/grazing.ts#26-46` — `PaddockState` carries `parasiteLoad` (0..1),
  `restDays`, `forageKgHa`, ceiling fields, `residualCm`, `fenceOk`, `waterHeated`. `assertPaddock`
  (219-240) bounds load to 0..1 and rest days to a non-negative integer.
- `src/farmbench/engine/observe-views.ts#595-619` — `PaddockCleanReadout` is a complete
  per-paddock view: `parasiteLoad`, `parasiteLoadFloor`, `daysToClean`, `restDays`,
  `restDaysRequired`, `parasiteBand`, `residualBand`, `herdId` and the shared `rotation` gate.
- `src/farmbench/engine/observe-views.ts#866-943` — `paddockCleanReadout(...)` computes it, using
  `PARASITE_CLEAN_FLOOR` (676), `PARASITE_DECAY_PER_REST_DAY`, `PADDOCK_REST_DAYS_REQUIRED` and
  `rotationGate`. It is assembled in `projectEnvironmentalDerived` (1011, graze at 1060-1065)
  from `state.paddocks` plus `field.coverGrazingPaddock`.
- `src/farmbench/engine/livestock-husbandry.ts#989-1022` — `parasiteLoadForHerd(state, herd)`
  resolves the herd's paddock (assigned `paddockId`, else `housingId`) and returns the load with
  derived `intakeFactor`, `healthPenaltyPerDay` and `fecTargetEpg`.
- `src/farmbench/tools/registry/housing.ts` — allocation is real and validated:
  `establish_paddock` (1155) starts a paddock at `restDays: PADDOCK_REST_DAYS_REQUIRED` (1252,
  1285) so it is immediately enterable; `rotate_pasture` (1129) and `graze_paddock` (1295) call
  `checkRotation` (703/891) and refuse a fence-down, frozen-water or under-rested paddock;
  `graze_paddock` refuses a herd standing in a different paddock (873-885).
- `src/farmbench/tools/registry/foundation.ts#492-508` — `get_herd_status` publishes the
  assigned `paddockId` and a `drench` block (resistance / last product).

## Broken / missing for an AI agent

- **[High] The paddock readout is built but never reaches the agent.** `buildObservationTail`
  (`observe-views.ts#2799`) returns `derived: projectEnvironmentalDerived(...)`, but
  `observe.ts#buildObservation` (4013) destructures `tail` at 4054-4106 **without** `derived`,
  and the returned `Observation` (interface at 2674; return at 4331) has no `derived` field.
  `buildObservationTail` has only one caller (`buildObservation`), so `PaddockCleanReadout` is
  dead for providers — exercised only by tests.
- No registered read tool exposes it: `get_observation`, `get_fields`, `get_soil_report` and
  `manage_pasture action=status` (`field-work.ts#1525-1537`, which returns only pasture acres and
  forage) omit it; `get_field_status`'s `derivedForField` (`observability.ts#2341-2362`) returns
  nectar/vernalization/drainage/population/drift but **not** `graze` or `stocking`.
- The only pre-allocation load hints are indirect: `get_herd_status` gives `paddockId` but not
  its load; the Night `PADDOCK_PARASITE_LOAD` notice (`livestock-tick.ts#965-977`) fires only
  once `load >= 0.3` and carries no `enablingTool`.
- **Days grazed is not persisted per paddock** — `PaddockState` has `restDays` but no graze-day
  counter; the per-herd `lastGrazeYearIndex`/`lastGrazeDay` stamps are written only on the animal
  (`housing.ts#763-766`, `930-935`). An agent cannot see *why* a load is high.
- Per-herd derived consequences (`intakeFactor`, `healthPenaltyPerDay`, `fecTargetEpg`) are not
  surfaced in any read; they exist only inside the tick and in the notice message text.

## Fix (exact file/symbol)

1. `src/farmbench/engine/observe.ts#Observation` — add `derived?: EnvironmentalDerivedReadout`
   and include `derived` from `buildObservationTail` in the `buildObservation` return (after the
   4054-4106 destructure). This publishes `derived.graze` and `derived.stocking` to providers.
2. `src/farmbench/tools/registry/observability.ts#derivedForField` — append `graze`/`stocking`
   rows for the field (or register a `get_paddock_status` read in
   `src/farmbench/tools/registry/housing.ts#housingToolEntries`) so an agent can query one paddock.
3. `src/farmbench/engine/observe-views.ts#paddockCleanReadout` — add `grazeDays`/
   `lastGrazeYearIndex`/`lastGrazeDay`; add them to `grazing.ts#PaddockState` and to the
   `graze_paddock`/`rotate_pasture` state writes (`tools/registry/housing.ts#734-744`, `939-950`).
4. `src/farmbench/engine/observe-views.ts#paddockCleanReadout` — add the per-herd derived
   `intakeFactor`/`healthPenaltyPerDay`/`fecTargetEpg` for any `herdId` in the paddock.
5. `src/farmbench/engine/livestock-tick.ts` (`PADDOCK_PARASITE_LOAD` notice, 965-977) — set
   `enablingTool: 'manage_livestock action=drench'` so the text-only agent gets a structured next
   step (as `HERD_ATTRITION` already does at 961-963).

**Status:** math and tool reachability are live; pre-allocation observability is the gap.
