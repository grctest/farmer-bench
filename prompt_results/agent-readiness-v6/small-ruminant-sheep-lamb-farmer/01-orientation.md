# Stage 1 — Orientation

Tools in scope: `get_herd_status`, `get_species_status`, `get_welfare_report`, `manage_predation` `status`, `get_observation`, `get_profit_levers`. Question: are hoof/shear/drench due dates, care reasons, BCS, pasture/feed cover, predator risk and enabling tools visible from the public read surface?

## Evidence class

`source-verified` only. No runtime probe was executed; all rows are derived from the current tree on 2026-12-28.

## Evidence matrix

| Tool / action | Schema | Registration & availability | Handler → engine read | Night caller | Persisted state / invariants | Observation / alerts | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| `get_herd_status` | generated closed schema (`herdId`, `detail`, `cursor`, `limit`) from `fallbackArgKeysFor` + `COMMON_TOOL_ARG_KEYS` | `foundationToolEntries`, order `get_herd_status`, domain `livestock`, phase `'*'`, no `available` predicate (always visible) | `herdStatus` → `reserveQualityReport`, `herdWelfare`, `careStatus`, `herdWorkFor`, `housingOccupancy` | none (read) | reads `HerdState`, `housings`, `scheduled`; no write | publishes care ages/neglect reasons (`careStatus`), reserves/cover, housing, wool block via `speciesChoreProjection` consumer, BCS trend (`bcsTrend` when tracking) | none | `src/farmbench/tools/registry/foundation.ts#herdStatus`; `src/farmbench/tools/registry/foundation.ts#get_herd_status` | source-verified |
| `get_species_status` | generated closed schema (common keys; `herdId` optional) | `speciesHusbandryToolEntries` order 94.8, domain `livestock`, phase `'*'`, `readOnly: true`, no `available` predicate | lists every herd with `speciesDetail`; `due: speciesChoreAlerts(state).length`; `contaminatedEggLots` | none (read) | reads `HerdState.speciesDetail` | `speciesChoreAlerts` carries `dueDay`, `choreId`, `enablingTool` (`register_species_detail` or `perform_species_chore choreId=…`) | none | `src/farmbench/tools/registry/species-husbandry.ts#speciesHusbandryToolEntries`; `src/farmbench/engine/species-husbandry.ts#speciesChoreAlerts` | source-verified |
| `get_welfare_report` | generated closed schema | `animalCareToolEntries` order 91, domain `livestock`, phase `'*'` (no explicit readOnly) | `herdWelfare` / `farmWelfare`, `careDutyCoverage`, `bcsTrend`, `mineralBalanceReport` | read | derived from persisted herd care/health/reserves | reports care-duty coverage and BCS trend | none | `src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries` | source-verified |
| `manage_predation` `action=status` | built-in handler read (`manage_predation` closed schema via fallback + common keys) | `predationToolEntries` order 95.4, domain `livestock`, phase `M/A/E` | returns registered herds' `events`, `controls`, `disposalMethod`, `beddingConditionPct`, `pestCount`, `lastHygieneDay`, plus `predationAlerts(state)` | none (read) | reads `HerdState.predation` | `predationAlerts` names enabling tools; `predationRiskView` for `action=risk` carries band + protection effect | none | `src/farmbench/tools/registry/predation.ts#predationToolEntries`; `src/farmbench/engine/predation.ts#predationAlerts` | source-verified |
| `get_observation` | generated closed schema | `observeToolEntries` order 0, domain `observe`, phase `'*'` | `buildObservation` merges `observe-views` tail: `speciesChoreAlerts`, `predationAlerts`, `herdHealthAlerts`, `wool` block, `speciesChoreView` | read | reads all persisted state, includes derived blocks | `speciesChoreProjection` (bounded 8 rows) with `dueDay`, `requires`, `enablingTool`; per-sheep `wool` block exposes `grade`, `daysSinceShear`, `clipTakenThisYear`, `clipLb`, `priceCentsPerLb`, `clipValueCents`; guard dog `guardianWalk` age | none | `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/engine/observe-views.ts` (speciesChoreView, wool block) | source-verified |
| `get_profit_levers` | hand-written closed schema (`focus`) | `profitLeversToolEntries` order 151.5, domain `finance`, phase `'*'`, `readOnly: true` | `visibleValidatedProfitOpportunities` → includes `id: 'wool'` (`tool: shear_wool`, requires a sheep flock) | read | reads state + catalog | lists lever prerequisites | none | `src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries`; `src/farmbench/engine/profit-opportunities.ts` | source-verified |

## What is actually discoverable

- **Hoof / shear / drench due dates**: `speciesChoreAlerts` emits `hoof_check` (60d) and `parasite_check` (45d) alerts for small-ruminant herds with `dueDay` and `enablingTool`; the sheep `wool` block reports `daysSinceShear` and `clipTakenThisYear`; `parasiteProgramme` (`fecEpg`, `lastFec`) is exposed through `manage_livestock action=programme_status` and `programme_status`'s `lastFec`. `manage_herd_work action=status` reports pending sessions and `drenchResistance`. Verified in source; no single read aggregates `fecEpg` age onto `get_herd_status`.
- **Care reasons**: `careStatus` derives `reasons`/`neglected` from the care ledger, surfaced by `get_herd_status` and `get_species_status` (neglect alert) — verified in source.
- **BCS**: `conditionScore`/`conditionScoreHistory` exist on `HerdState`; `get_welfare_report` adds `bcsTrend` only when tracking is active (`track_condition`); `get_herd_status` exposes the score but the trend requires enabling `track_condition` first. This is disclosed via the tool description (`track_condition`) — minor friction only.
- **Pasture / feed cover**: `reserveQualityReport` in `get_herd_status` gives feed/water cover days; `grazingReserveView` feeds observation; `manage_forage budget/status` is registered (`registry-work-order-forage.ts`).
- **Predator risk**: `manage_predation action=risk` returns `predationRiskView` (band, avoided risk, recovery path); `manage_predation action=status` returns per-herd events/controls; `predationAlerts` feed observation.
- **Enabling tools**: every alert examined names `enablingTool`.

## Gaps observed (non-blocking)

- `get_species_status` only lists herds that already have `speciesDetail`; a newly bought sheep flock is invisible there (but visible via `get_observation`/`get_herd_status` alerts and `speciesChoreAlerts`, which include the `register_species_detail` hint). Low friction.
- No single orientation read surfaces drench/FEC age on the sheep herd without a separate `programme_status` or `manage_herd_work status` call.

## Stage verdict

**Mostly functional (source-verified).** All orientation reads exist, are reachable without hidden state, and disclose the relevant sheep/guard-dog facts and enabling tools. Runtime observability was not probed.

