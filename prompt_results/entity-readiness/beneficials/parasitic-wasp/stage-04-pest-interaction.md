# Stage 4 - Pest interaction

**Scenario:** seed `wasp-audit-2026`, standard ruleset, corn on `F-001` (treated) and a second corn field without a release (control), wasp released during the vegetative rootworm window. Not run.
**Verdict:** effective in structure, **not re-probed**. The release does change the pest-quality term that settles yield, and the effect is per field, so a control field is untouched. The magnitude, however, is bounded far below the release price, and the factor is not isolated to the target guild.

## Evidence matrix

| Gate | Result | Evidence class | Exact source symbol |
|---|---|---|---|
| Target pest is a corn pest | pass | source-verified | `pests.ts#PEST_PROFILES.corn_rootworm` 340-353 |
| Relevant pressured guilds are derived | pass | source-verified | `pests.ts#pestProfileIdsForPressure` 627-661; stage filter 649-655 keeps rootworm only in emergence/vegetative (or a persisted profile id) |
| Release improves pest quality | pass (source path) | source-verified | `agronomy.ts#fieldPestQuality` 1060-1061, 1104 |
| Improvement reaches harvested yield | pass (source path) | source-verified | `phenology.ts` 798-827 (quality history -> `seasonQualityIndex`) -> `crop-completion-harvest.ts#applyHarvestCompletion` 676-679 (`biologicalYield(potential, cumulativeQuality)`) |
| Improvement reaches grade | no material path | source-verified | corn test-weight band is 56/56 (`grain-handling.json` 23), `topGradeFloorForCrop` = min(58,56) = 56 (`crop-quality.ts` 2733-2736), derived test weight `54 + 6q` (`2754-2801`): for q >= 1/3 the grade is already US No. 1 (`harvest.ts#harvestGrade` 273-295) |
| Control field unaffected | pass | source-verified | suppression reads only `field.beneficials` (`beneficials.ts` 356-379); pressure is per field (`${seed}:${fieldId}:${cropId}` hash, `agronomy.ts` 913-918) |
| Observed harvest delta | not established | runtime not re-probed | requires a dispatcher probe or tests, neither authorized |

## Complete trace

| Layer | Observed | Exact source symbol | Evidence class |
|---|---|---|---|
| Tool/schema | release precedes the tick; no probe of the interaction | `field-work.ts` 1724 | source-verified |
| Registration/availability | stage is not checked by the release tool | `beneficials.ts#beneficialTargetsCrop` 315-322 | source-verified |
| Handler | charges and records | `beneficials.ts#releaseBeneficials` 129-217 | source-verified |
| Engine mutation | pest-quality sample each phase | `agronomy.ts` 1691-1755 | source-verified |
| Scheduler/Night caller | four phases per day, quality day closed at Night | `tick.ts` 26-43; `phenology.ts#advanceCropStandTick` 700-827 | source-verified |
| Persisted state/invariants | `qualityHistory`, `cumulativeQuality`, `biologicalYieldPerAcre` | `phenology.ts` 813-827; `invariants.ts` 1089-1091 | source-verified |
| Observation | `scout_field` expected-loss read; field status | `field-work.ts` 778-806 | source-verified |
| Ledger/NAV settlement | 0.6 factor on pest loss -> quality -> yield | `yield.ts#biologicalYield` 29-34; `crop-valuation.ts` 55 | source-verified |

## Bounded effect (source-derived arithmetic)

- One release is active 25 days. A corn stand planted in the published window lives roughly 150-210 days before harvest, so the season quality mean dilutes the 25-day effect by about 25/150 to 25/210.
- The per-day pest-quality uplift is at most `0.4 x (1 - q) <= 0.1` (because `q >= pestQualityFloor = 0.75` before the seedbank penalty, and the floor for corn rootworm is `1 - 0.25`).
- With the most extreme admissible pre-release quality (`q = 0.75 - 0.2 = 0.55` from a full weed seedbank) the mean pest quality rises by at most `0.1 x 25/150 = 0.0167`; the cumulative-quality ratio is at most `(0.5667/0.55)^0.15 = 1.0045`, i.e. 0.45% of yield. On a 220 bu/ac corn ceiling at 460¢/bu that is about 1 bu/ac, about 460¢/acre.
- Even if the release covered the whole season (six releases, 15,600¢/acre), the ratio is at most `(0.65/0.55)^0.15 = 1.0254`, i.e. 2.5% of yield, about 25,700¢/acre - roughly one release's price, not six.
- The separate growth-sufficiency channel (`phenology.ts#dailyGrowthSufficiency`, 1013-1024) can add a few more percent of biological yield while the release is active, but it is capped by `yieldPotentialPerAcre` and does not change the order of magnitude.

## Findings touched

- **WSP-01 (High):** the suppression is applied to aggregate quality, so a release targeting corn_rootworm also relieves gray-leaf-spot loss and the seedbank penalty on the same field.
- **WSP-03 (Medium):** a release outside the susceptible stage or on a mature/failed stand pays the full price with a settlement factor of exactly 1.
- **WSP-07 (Medium):** the bounded recoverable value is far below 2,600¢/acre.
- The effect is real in direction: the factor enters the live `pestQuality` sample and `cumulativeQuality`, not a dead helper.
