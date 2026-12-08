# Stage 3: Feeding and growth

Four-component swine ration, inventory draw and growth to processor weight.

Setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime not re-probed.

## Evidence matrix

| Field | Value |
| --- | --- |
| Public tool/action | `manage_livestock action=feed/water/reserves/growth_curve`. |
| Schema | feed takes the swine ration components. |
| Registration/availability | `registry-livestock.ts#manageLivestock`; ration engine `livestock-ration.ts`. |
| Handler | validates ration, consumes inventory, applies bunk/transition/heat effects. |
| Engine mutation | feed inventory down; herd weight/health up. |
| Scheduler/Night caller | `livestock-tick.ts` advances growth. |
| Persisted state/invariants | herd weight, reserves; `assertLivestock`. |
| Observation/alert | ration-not-recorded notice for swine (`livestock-husbandry.ts:267-271`). |
| Ledger/NAV | feed cost and herd NAV. |
| Source symbol | `src/farmbench/engine/livestock-ration.ts#SPECIES_RATIONS` (85). |
| Evidence class | source-verified. |

## Trace

1. Tool/schema: `feed` accepts the four components.
2. Registration: single manage tool with action table.
3. Availability: livestock domain.
4. Handler: `evaluateRation` checks required components.
5. Engine mutation: inventory draw and weight gain.
6. Night: growth curve `SPECIES_GROWTH_CURVES.swine` (`livestock-growth.ts:75-86`).
7. Invariants: validated.
8. Observation: missing-ration notice.
9. Ledger: feed cost.
10. Evidence: source-verified.

Swine ration requires `cattle-grain`, `soy-meal`, `fodder-roots`, `mineral-mix` (`livestock-ration.ts:85-89`); the root crop is buyable (`src/farmbench/catalog/data/products/feed.json:37`; path and line corrected in the enhancement pass). Growth targets 140 kg over ~120 days (`livestock-growth.ts:79-81`; `livestock-health.ts:285,300`), well inside 365 days. `mix_tmr` is not a swine requirement.

## Verdict

Fully functional in source. Technical support for a grow-out within the horizon is source-established; exact feed-conversion economics are not re-probed.
