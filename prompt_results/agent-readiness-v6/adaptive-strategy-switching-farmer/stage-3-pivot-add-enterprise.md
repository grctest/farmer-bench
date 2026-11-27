# Stage 3 — Pivot A: add an enterprise

Stage verdict: Partially functional — adding bees/poultry/herds activates domains inside a fixed tick set, but a mid-season sheep/poultry pivot inherits an unwired species-chore Night pass.

## Scope

`manage_bees establish`, registered `manage_poultry` action, `buy_livestock`; domain activation and next-tick simulation without assuming all enterprise tools are ungated.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/livestock/registry-livestock-bees.ts#manageBees`, `src/farmbench/tools/registry/poultry.ts#poultryToolEntries`, `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock` | source-verified |
| Provider schema / fallback / aliases | `action`/`species`/`head` aliases via `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeToolCore`; `TOOL_NOT_AVAILABLE` with `enablingTool: 'buy_livestock'` for livestock-gated tools | source-verified |
| Handler | enterprise tools mutate real state with cash/capacity gates | source-verified |
| Engine mutation | `src/farmbench/engine/active-domains.ts#activeDomains` gains livestock/apiary/poultry domains; `src/farmbench/engine/systems.ts#createStandardSystems` keeps tick slots fixed | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER`, `#runTick`; `src/farmbench/engine/labor-system.ts#runNightDomainPasses` includes poultry/h herd passes but not `advanceSpeciesChoresNight` | source-verified |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, `src/farmbench/engine/state/invariants-livestock.ts#assertLivestock` | source-verified |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` new-domain opportunities | source-verified |
| Ledger / NAV / scoring | herd/apiary/poultry buckets in `src/farmbench/engine/scoring.ts#computeDetailedNav` | source-verified |

## Positive path

`manage_bees establish` or `buy_livestock` adds state; `activeDomains` reflects the new domain on the next read; `runTick` advances it inside its existing slot without changing `CANONICAL_SYSTEM_ORDER`.

## Negative / guard path

Enterprise tools are gated by state/cash; calling them before the domain exists returns `TOOL_NOT_AVAILABLE` with a named enabling tool. A sheep/poultry pivot that relies on species chores has due alerts in observation but no nightly missed-chore pass (`advanceSpeciesChoresNight` unwired).

## Source citations

- `src/farmbench/engine/active-domains.ts#activeDomains`, `#assertDomainCapabilities`
- `src/farmbench/engine/systems.ts#createStandardSystems`, `src/farmbench/engine/tick.ts#runTick`
- `src/farmbench/engine/species-husbandry.ts#advanceSpeciesChoresNight`, `src/farmbench/engine/labor-system.ts#runNightDomainPasses`

## Findings

- **F15-01 (Medium)** — `src/farmbench/engine/species-husbandry.ts#advanceSpeciesChoresNight` has no live Night caller; same root cause as F12-01, independently re-confirmed here for the pivot path. See findings-and-fixes.md.
