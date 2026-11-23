# Stage 5 — Physics gating

An explicit standard flag does **not** allocate rasters, create zones, or enable grid-tick physics. This half of the lens passes cleanly, including under hostile overrides.

## What actually gates realism physics

- `gridTickEnabled` (`src/farmbench/engine/spatial/grid-tick.ts:217-222`) returns `false` when `state.runConfig?.rulesetId === 'standard'`, otherwise requires a field carrying both `gridRef` and `zones`. Its live caller is `applyGridTickToState` (`:670-679`), which returns the state unchanged when disabled; that is called by the agronomy tick (`src/farmbench/engine/agronomy.ts:1259`, imported at `:52`). `lat.md/spatial-realism.md#Grid truth` describes this gate.
- `catalogSystemOptions` (`src/farmbench/engine/systems.ts:68-100`) returns only `climateCatalog` for a non-realism ruleset; realism additionally receives equipment, supply shocks and ecosystem programmes. No spatial flag participates.
- `standardSystemNames`/`createStandardSystems` (`:124-200`) never register a grid/zones/cohort/individual tick system; those are data-driven paths inside agronomy/livestock, not named systems.

## `--seed 1` probe results

| Run | Field `gridRef` count | Field `zones` count | `gridTickEnabled` |
|---|---|---|---|
| implicit standard (opening and after 1460 ticks) | 0 | 0 | false |
| explicit standard (opening and after 1460 ticks) | 0 | 0 | false |
| `rulesetId:'realism_v1'` opening | 1 | 1 | true |

- Edge probe with `spatial:{cellM:1, zonesEnabled:true, gridEnabled:true}` under `standard`: resolver forces zones/grid off, opening has 0 `gridRef`s / 0 zones and `gridTickEnabled:false`. The `--seed 1` persona probe after a full year again reported `gridRefsAfter: {implicit:0, explicit:0}` and `gridTickEnabledAfter: {implicit:false, explicit:false}`.
- `standardIndividualDetail` edge probe recorded `livestock.detail:'individual'` in config but produced no realism structures (0 rasters/zones, grid tick off), consistent with the `run-config.ts:131-132` comment that PRE records non-herd detail without changing behaviour.

## What works / what is broken

- Works: data-presence gating plus the `rulesetId === 'standard'` short-circuit make realism-only physics unreachable from any standard flag combination. This directly answers stage 5's question in the negative for "does a flag enable realism physics?"
- Caveat (not a physics defect): because `zonesEnabled`/`gridEnabled` are never read by an engine system (Stage 3), the standard flags are cosmetic *except* for their hash side effect. The worst outcome is achieved: no benefit, only comparability damage.
- Fix: none needed for gating. Preserve the short-circuit when implementing the Stage 4 fix; if `runConfig` is removed from scored state, `gridTickEnabled` must keep reading ruleset from non-hashed run provenance (or from field data alone) so the gate cannot be lost.
