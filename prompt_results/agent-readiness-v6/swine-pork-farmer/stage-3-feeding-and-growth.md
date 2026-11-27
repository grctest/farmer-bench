# Stage 3 — Feeding and growth

Stage verdict: **Partially functional**.

## Scope

`manage_livestock feed/water/reserves/growth_curve`; four-component ration `cattle-grain`, `soy-meal`, `fodder-roots`, `mineral-mix`.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `manage_livestock feed/water/reserves/growth_curve`; four-component ration `cattle-grain`, `soy-meal`, `fodder-roots`, `mineral-mix`. | source-verified |
| Reachable | `manage_livestock` (livestock.ts:85); `growth_curve`/`reserves` handled in registry-livestock-depth.ts:173/190. | source-verified |
| Executed | Ration enum published by `SPECIES_RATIONS.swine` (livestock-ration.ts:84-88); `mix_tmr` is not a swine requirement. | source-verified |
| Effective | `evaluateRation`, `heatIntakeFactor`, `rationSwitchPenalty` and `assessBunkSpace` are live in livestock-husbandry.ts:214-505; `growth_curve` is an advisory read. | source-verified |
| Observable/recoverable | `get_observation` and `get_herd_status` show ration completeness, bunk and weight. | source-verified |
| Settled/durable | Feed price comes from catalog/inventory; no caller feed-price authority. | source-verified |
| Repeatable/economical | Feed the four-component ration through a full grow-out; assert ration completeness, bunk/heat effects and a processor-accepted weight. / Feed `mineral-mix` alone or omit a required component; assert an incomplete-ration rejection and no phantom gain (F13-01 makes the FCR helper advisory). | source-verified |

## Complete trace

- **Public tool / action and schema:** `manage_livestock feed/water/reserves/growth_curve`; four-component ration `cattle-grain`, `soy-meal`, `fodder-roots`, `mineral-mix`.
- **Registration and availability predicate:** `manage_livestock` (livestock.ts:85); `growth_curve`/`reserves` handled in registry-livestock-depth.ts:173/190.
- **Handler:** Ration enum published by `SPECIES_RATIONS.swine` (livestock-ration.ts:84-88); `mix_tmr` is not a swine requirement.
- **Engine mutation:** `evaluateRation`, `heatIntakeFactor`, `rationSwitchPenalty` and `assessBunkSpace` are live in livestock-husbandry.ts:214-505; `growth_curve` is an advisory read.
- **Scheduler / Night caller:** Cohort/detail ticks consume `weightAtAgeKg` and feed inventory; no live caller uses `feedForGainKg`.
- **Persisted state and invariants:** Feed inventory draw and cohort weights persist; safe-integer quantities enforced.
- **Observation / alert:** `get_observation` and `get_herd_status` show ration completeness, bunk and weight.
- **Ledger / NAV / settlement:** Feed price comes from catalog/inventory; no caller feed-price authority.

Exact source symbols: src/farmbench/engine/livestock-ration.ts#SPECIES_RATIONS; src/farmbench/engine/livestock-ration.ts#evaluateRation; src/farmbench/engine/livestock-growth.ts#weightAtAgeKg; src/farmbench/engine/calibrated-livestock.ts#feedForGainKg; src/farmbench/tools/livestock/registry-livestock-depth.ts#manageLivestockDepth.

## Positive path

Feed the four-component ration through a full grow-out; assert ration completeness, bunk/heat effects and a processor-accepted weight.

## Negative / guard path

Feed `mineral-mix` alone or omit a required component; assert an incomplete-ration rejection and no phantom gain (F13-01 makes the FCR helper advisory).

## Findings raised in this stage

none. See `findings-and-fixes.md` for the ranked fix and proposed regression scenarios.

## Evidence caveat

Source-only audit. No dispatcher call, `bun test`, CLI run or live provider was executed; runtime behavior is **not re-probed**. Persona parameters: --seed 1 (persona parameter recorded; dispatcher run NOT executed); ruleset standard; livestock detail herd; opening scenario default/base opening state; horizon 365 days (1460 ticks).
