# Daily care — chicken farmer

**Verdict: Partially functional — care handlers are live but split across tool names (CHK-03).** Evidence: source-verified (runtime not re-probed).

## Evidence matrix

| Gate / claim | Current source | Status | Evidence |
|---|---|---|---|
| Exposed | `manageLivestock` feed/water/collect, `manage_water`, `perform_species_chore`, `husbandry_task`, `manage_predation` | layered registries | source-verified |
| Executed | handlers mutate persisted care ledgers | charge once | source-verified |
| Costs / units | litter & egg units, predator efficacy | live | source-verified |
| Scheduler capacity | direct chores may bypass scheduler capacity | documented caveat | source-verified |
| Discovery | no `poultryNextActions[]` (CHK-03) | agent must know multiple tool names | source-verified |

## Trace

Care is effective and charged once, but the action surface spans several tool names without a consolidated due-action index, which is material agent friction (CHK-03).

## How to fix

Publish due actions with owning tool/action in observation and name the owner in router rejections.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — CHK-03 remains open in current source. Current relevant symbols: `src/farmbench/engine/poultry.ts#poultryNextActions`, `src/farmbench/engine/poultry.ts#poultryFlockObservation`, `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`. Historical stage analysis above is retained; no runtime probe was run.
