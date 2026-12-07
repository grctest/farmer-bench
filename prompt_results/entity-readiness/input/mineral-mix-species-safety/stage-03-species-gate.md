# Stage 3: Species gate

## Evidence matrix

| Gate | Observation | Symbol (file:line) | Evidence class |
| --- | --- | --- | --- |
| Default refusal | cattle mineral to sheep refused unless `allowHazard` | `tools/livestock/registry-livestock.ts:706-725` | source-verified |
| Rejection code | `FEED_HAZARD_REFUSED` with `hazard: COPPER_TOXICITY`, enabling action | `registry-livestock.ts:710-724` | source-verified |
| Ration forbidden list | sheep forbids `mineral-mix` → `FORBIDDEN_COMPONENT` | `engine/livestock-ration.ts:79-84,237-253` | source-verified |
| Species normalization | `normalizeLivestockSpeciesId` | `engine/calibrated-livestock.ts`; `livestock-nutrition.ts:547` | source-verified |
| Scope check | poisoning only when species is sheep and product not scoped to sheep | `livestock-nutrition.ts:547-556` | source-verified |
| Published limit | `COPPER_TOXIC_MG_PER_HEAD = 50`; health span constants | `livestock-nutrition.ts:87-98` | source-verified |

The species gate is real and enforced in two independent places: the ration evaluator marks cattle mineral as forbidden for sheep, and the feed handler refuses the copper hazard unless the agent explicitly overrides. The check is against the published copper constants, not a silent acceptance.

**Stage 3 verdict: Fully functional.**
