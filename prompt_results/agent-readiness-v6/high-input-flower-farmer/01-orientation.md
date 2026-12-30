# 01 — Orientation

## Scope

`get_protected_structure_status`, `get_climate`, `get_field_status`, `get_observation`, and `get_profit_levers`; whether the agent can see covered acres, climate/humidity, bloom/quality alerts, crop compatibility, and the next enabling tool before committing capital.

## Audit header

- Seed: `--seed 1` (recorded, not executed)
- Ruleset: `realism_v1`
- Opening: canonical 40-acre Home place lease, two 20-acre zones, $100,000 cash, standard opening fleet, layer flock, no apiary/protected structure/flower cooler
- Horizon: 365 days
- Probe: none; all findings below are source-verified, not runtime-probed

## Evidence matrix

| Gate | Result | Source trace | Evidence class |
|---|---|---|---|
| Exposed | Pass for all five tools | Each name has one admitted `providerVisibleTools()` entry: `get_protected_structure_status` (`field_work/*`), `get_climate` (`climate/*`), `get_field_status` and `get_observation` (`observe/*`), `get_profit_levers` (`finance/*`). | source-verified |
| Reachable | Pass | All five are read-only, phase `*` (`get_field_status`/`get_observation`/`get_profit_levers` have phase `*`; `get_protected_structure_status` and `get_climate` are also `*`), and have no `prerequisite` or state-gated `available` predicate. | source-verified |
| Executed | Source path present, not runtime-probed | `invokeTool` → `validateToolArgs` → handler → projection. `get_observation` calls `buildObservation`; the others are read-only projections over current state. | source-verified / not re-probed |
| Effective | Partial | The observation shape exposes `protected.structures[].coveredAcres`, `fields[].greenhouse.humidityPct`, `fields[].flowerCutting`, and pollination/hive state. `get_protected_structure_status` publishes structure profiles and coverage. `get_profit_levers` omits several high-input enabling tools; see F-11. | source-verified |
| Observable and recoverable | Partial | Status and observation carry enabling-tool hints (for example `manage_greenhouse action=enable`), but discovery of irrigation, transplant, cooler, and apiary establishment paths is incomplete in the lever catalog. | source-verified |
| Settled and durable | N/A for read-only tools | No cash, inventory, or ledger posting is expected. | source-verified |

## Complete stage trace

| Public tool/action | Schema / registration | Availability predicate | Handler and engine mutation | Scheduler/Night caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Source symbols | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| `get_protected_structure_status` (`action=get_protected_structure_status`) | `TOOL_REGISTRY` via `cropAnimalExpansionToolEntries`; read-only; generated closed schema; phase `*` | None | Reads `state.extendedSystems.protectedStructures`, `PROTECTED_STRUCTURES`, `protectedCoverAcres`, `protectedYieldFactor`, `frostBufferC`; no mutation | None | `assertExpansionState` validates protected-structure ids/assets | Returns one row per cover, profile, covered acres, yield factor, energy, capital and age | None | `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries`; `engine/protected-cultivation.ts#buildProtectedStructure`, `#protectedYieldFactor`, `#frostBufferC` | source-verified |
| `get_climate` | `TOOL_REGISTRY` via `advanced-systems.ts`; read-only; phase `*` | None | Returns the current climate regime view; no mutation | Night climate system mutates weather state separately | Climate state is persisted; no caller-controlled reading | Supplies seasonal context; greenhouse humidity is in `get_observation` / `manage_greenhouse status` | None | `src/farmbench/tools/registry/advanced-systems.ts` (`get_climate` entry) | source-verified |
| `get_field_status` | `TOOL_REGISTRY` via `observabilityToolEntries`; read-only; phase `*` | None | Reads field crop state, `flowerCutting` (`cutsThisYear`, `expectedCutsPerYear`, `gddToNextCut`), pollination state, and flower quality | Agronomy and flower finish write the persisted reads consumed here | Field stand, quality history, pollination and cut counters persist in `FarmState.fields` | Published as field-level reads; `flowerCutting.enablingTool = harvest_field` | None | `src/farmbench/tools/registry/observability.ts` (`get_field_status`); `engine/observe.ts` polling hooks | source-verified |
| `get_observation` | `TOOL_REGISTRY` via `observe.ts`; read-only; phase `*` | None | Calls `buildObservation`; returns `protected`, `transplants`, `flowerEnterprise`, `flowerCooler`, `fields[].greenhouse`, work orders, alerts, opportunities, finance | Scheduler/labor/markets/agronomy write state; observation only projects | `assertStateInvariants` runs on state mutations; observation uses persisted state | Exposes covered structure rows, greenhouse humidity/mode/diseaseFactor, pollination alerts, flower budget and cooler state | Reports `finance.navCents`; no mutation | `src/farmbench/engine/observe.ts#buildObservation`; `observe-views.ts` (`protectedView`, `transplantView`) | source-verified |
| `get_profit_levers` | `TOOL_REGISTRY` via `profit-levers.ts`; read-only; phase `*` | None | Projects `PROFIT_OPPORTUNITIES` through availability; lists tool, label, requirement, and optional enabling tool | No mutation | Reads current state-derived availability | Intended to be the next-tool discovery surface; high-input irrigation, transplant, cooler and apiary bootstrap levers are absent (F-11) | None | `src/farmbench/engine/profit-opportunities.ts#PROFIT_OPPORTUNITIES`; `tools/registry/profit-levers.ts` | source-verified |

## Stage findings

- **F-11 (Medium):** `get_profit_levers` exposes `protected_structure`, `greenhouse`, `postharvest_line`, `pollination_contract` and `bootstrap_machine`, but not dedicated `irrigation`, `transplants`, flower-cooler, or apiary-establishment levers. The agent can still find the raw tools and rejection hints, but the advertised discovery surface is incomplete.
- Indirect risk: F-02 (transplant capacity), F-03 (protected coverage), F-04 (grading ineffectiveness), and F-07 (cooler mismatch) are visible only after the agent has committed to a capital/input plan; `get_protected_structure_status` does show the small coverage, but the profit-lever path does not warn about the scale mismatch.

## Stage verdict

**Partially functional — source-verified.** All orientation tools are exposed and callable in source, and the key protected/greenhouse/flower reads are present. Discovery is incomplete for the high-input enabling inputs needed to make the strategy work.
