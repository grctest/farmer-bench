# Stage 2 — Shared input

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365-day horizon, runtime **not re-probed**.

Paths: bees+crop (`manage_bees action=place` → pollination) and cattle+crop (`manage_forage` hay lot → `manage_livestock action=feed`).

## Evidence matrix

| Gate | Source symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Bee placement tool | `src/farmbench/tools/livestock/registry-livestock-bees.ts#manageBees`; `#manageBeesPlace` in `registry-livestock-bees-actions.ts` | source-verified | `place` action registered. |
| Effective hives | `src/farmbench/engine/bees.ts#effectiveHives` (line 783) | source-verified | Computed from persisted apiary. |
| Pollination factor | `src/farmbench/engine/bees.ts#pollinationFactor` (line 690) | source-verified | Capped by hives / (acres × requirement). |
| Read by agronomy | `src/farmbench/engine/agronomy.ts:1242,2047` | source-verified | `effectiveHives(state.apiary, …)` feeds `pollinationFactor` into crop quality. |
| Read at harvest | `src/farmbench/engine/crop-completion-harvest.ts:1200` | source-verified | Same hive count at harvest settlement. |
| Pest quality | `src/farmbench/engine/agronomy.ts#fieldPestQuality` (line 984) | source-verified | Pollination/pest effects on stand quality. |
| Forage crops | `src/farmbench/engine/forage.ts#FORAGE_CROPS` | source-verified | Hay/silage sources. |
| Forage completion | `src/farmbench/engine/forage.ts#applyForageWorkOrderCompletion` | source-verified | Creates baled lots. |
| Ration | `src/farmbench/engine/livestock-ration.ts#evaluateRation` | source-verified | Feed consumption from herd. |
| Feed tools | `src/farmbench/tools/registry/inputs.ts#inputsToolEntries`; `forageToolEntries` | source-verified | Lots consumed through registered tools. |

## Trace

- Exposed: `manage_bees` and forage/feed tools each have one entry.
- Reachable: placement requires a valid site; feeding requires a hay/silage lot.
- Executed: placement persists to `apiary`; feeding consumes inventory.
- Effective: the persisted hive count is read by `pollinationFactor` in agronomy and
  at harvest, so placement is not merely observed. Feed consumes the same lots the
  ration evaluates.

## Verdict

**Fully functional (source-supported).** Placement is persisted and read by production; forage lots feed the herd through one inventory. Runtime not re-probed.
