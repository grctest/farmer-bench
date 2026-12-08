# Verification

## Fixed setup

- Seed: 42 (persona example `--seed 1`; brief fixes 42)
- Ruleset: `realism_v1`
- Opening scenario: `standard diversified farm`
- Horizon: 365 days
- Runtime: **not re-probed** (no dispatcher probe authorized)

## What was verified

- `capacityResourcesForState` derives crew/machines/trucks from live state
  (`capacity.ts:326-389`).
- `runScheduler` recomputes it every tick (`scheduler/index.ts:684`), and
  `get_action_capacity` does the same (`tools/registry/scheduler.ts:199-212`).
- `phaseCapacity` multiplies window hours by derived counts
  (`capacity.ts:432-478`).
- `DEFAULT_CAPACITY_RESOURCES` is only a base; crew and trucks are overwritten
  (`capacity.ts:78-82`, `:368-388`).
- Purchases mutate the arrays the derivation reads
  (`tools/registry/machinery.ts#buy_machine`).

## What was not verified

- No runtime before/after dispatch counts were measured over a season.
- No `--seed 1` dispatcher probe was authorized.

## Search queries used

- `rg "capacityResources|capacityResourcesForState|phaseCapacity\(" src/farmbench`
- `rg "schedulableCrewSlots|availableCrewHours|capacityTruthView|capacityWithChoreReserve" src/farmbench`

## Evidence summary

Source-verified: 3 findings (1 Medium, 2 Low). The prompt's suspected
"capacity frozen at session creation" seam is **not** present on the dispatch
path; the remaining defect is the empty-fleet fallback.

## Enhancement pass

Re-verified against the current tree:

- `capacityResourcesForState` still derives crew/machines/trucks from live state
  (`capacity.ts:326-389`); the empty-fleet branch is `capacity.ts:374-377`.
- `createSession` still defaults `capacityResources` to
  `DEFAULT_CAPACITY_RESOURCES` (`dispatcher.ts:380`) and stores it on the session
  (`:436`); the `phaseCapacity` call at `:395-398` still discards its result.
- Live `createSession` callers still pass `undefined` for the base
  (`runner/play.ts:115`, `runner/scripted.ts:263`,
  `runner/dispatcher-scripted.ts:74`, `season/attempt.ts:450`), so F03-1's
  "stale session snapshot" wording was corrected to "published floor".
- `lat.md/scheduler.md#Capacity` still documents `DEFAULT_CAPACITY_RESOURCES` as
  a floor/fallback and a "machine floor".

Queries/reads used: grep `capacityResourcesForState|phaseCapacity|DEFAULT_CAPACITY_RESOURCES`
over `src/farmbench`; grep `createSession\(`; reads of
`engine/scheduler/capacity.ts`, `runner/dispatcher.ts`,
`engine/scheduler/index.ts`, `tools/registry/scheduler.ts`, and the capacity
stages.

Could not re-verify: runtime dispatch counts before/after a purchase (no
dispatcher probe authorized; runtime not re-probed).

Evidence-class summary: all enhancement claims are **source-verified**;
none are runtime-probed. Counts: confirmed 2, corrected 1, invalidated 0,
new 0.
