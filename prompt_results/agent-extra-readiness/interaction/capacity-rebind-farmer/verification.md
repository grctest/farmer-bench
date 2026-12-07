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
