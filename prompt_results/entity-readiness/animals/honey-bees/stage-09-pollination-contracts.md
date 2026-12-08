# Stage 9 - Pollination contracts and crop sensitivity

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Sensitivity table | `src/farmbench/engine/bees.ts#POLLINATION_EFFECT_SENSITIVITY` (line 603) - `strong: 1`, `fs25_boosted: 0.5`, `light: 0.25`; crop map at `:626-647` | source-verified |
| Effective hives | `effectiveHives`/`pollinationFactor` consume persisted colony count, health and bloom | source-verified |
| Contract income | bees.ts posts rent-out pollination income (prompt note resolved) | source-verified |
| Bloom spray | `contractBloomSpray` breaches/kills on spraying a contracted bloom (prompt note resolved) | source-verified (symbol) |
| Settlement risk | `POLLINATION_SETTLEMENT_RISK_FACTORS` (`bees.ts:466`) | source-verified |

## Findings

None new. The service is not advertised-capability-dead: the factor flows into crop yield and contract settlement.

### HB-F03 (Low) - **invalidated in the enhancement pass**

The weights were re-read: pumpkin 1, canola/sunflower 0.5, alfalfa 0.5, soybean 0.25 (`src/farmbench/engine/bees.ts:603-647`). One prompt correction: potato has no row in `CROP_POLLINATION` and its catalog `pollination_effect` is null (`src/farmbench/catalog/data/crops/potato.json:71`), so it receives zero pollination credit - the prompt's "potato 0.5" does not match engine or catalog.
