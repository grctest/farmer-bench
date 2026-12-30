# Enterprise addition

## Scope

Drive a concrete purchase such as `buy_livestock`, `manage_bees action=establish` or
`buy_machine`; does `activeDomains` grow from real state presence rather than from a config flag?

## What the code does

- `manage_bees action=establish` (`src/farmbench/tools/livestock/registry-livestock-bees.ts:336`
  onward) requires cash ≥ `hive_value_cents`, allocates a colony id, appends an apiary colony,
  posts an apiary/cash ledger entry, and returns the colony.
- `buy_livestock` (`src/farmbench/tools/livestock/livestock.ts:145`) enforces the species minimum
  batch size and creates/adjusts herd state.
- `buy_machine` (`src/farmbench/tools/registry/machinery.ts:874`) validates catalog equipment
  tiers/duplicates and mutates the machine list.
- None of these read a config flag; they mutate state that `activeDomains` re-derives.

## Probe (seed `"1"`)

| Call | Result | Domain effect |
|---|---|---|
| `manage_bees { action: "establish" }` | `OK`, colony `B-001` | + `apiary`, `bees` |
| `buy_livestock { species: "dairy_cow", head: 1 }` | `BATCH_BELOW_MINIMUM` (min 6) | none |
| `buy_livestock { species: "dairy_cow", head: 6 }` | `OK` | none (livestock already active) |
| `buy_machine { equipmentId: "planter_16row" }` | `TIER_NOT_QUALIFIED` | none |
| `buy_machine { equipmentId: "utility_tractor_75" }` | `DUPLICATE_EQUIPMENT` | none (machinery already active) |
| `build_fish_pond { fieldId: "F-001", acres: 40 }` | `FIELD_NOT_OWNED` | none |
| `file_report { report_type: "mmp" }` | `PREREQUISITE` (below AU threshold) | none |

After `manage_bees establish` the state hash changes and `get_observation.domains` grows
immediately, while the 13-name tick-system set is unchanged (probe A).

## What works / what is broken

- **Works:** `activeDomains` grows from real state presence through the live tool path, with a
  real ledger settlement; no config flag is involved.
- **Missing (F5):** on the standard opening, livestock and machinery are already active, so the
  only domain-growing enterprise purchase is the apiary. Aquaculture needs an owned field and
  manure needs enough animal units, neither reachable from the fresh seed-1 farm.
- **Defect (F4):** `build_fish_pond` is advertised as a visible opportunity even though the seed
  field is leased and the tool rejects it with `FIELD_NOT_OWNED`.

## Status

- Evidence class: `source-verified` + `runtime-probed` (seed 1)
- Outcome: **works** for apiary; other activation routes are gated.

