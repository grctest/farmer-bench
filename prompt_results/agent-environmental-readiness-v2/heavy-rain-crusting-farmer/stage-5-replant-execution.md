# Stage 5 — Replant execution

**Design intent.** `lat.md/tool-domains.md#Work-order tools` and `lat.md/scheduler.md#Work orders` describe planting work orders that bind resources and settle real cost; the prompt asks for a fresh stand with second seed/labor cost and new window effects.

**Exposed / reachable / functional**

- `plant_field` accepts `replant: true` (generated schema key present in `input-schema-fallbacks.json`; parsed at `src/farmbench/tools/registry-work-order-planting.ts:263-266`, `:992-995`). A failed stand without the flag is refused with `REPLANT_REQUIRED` and priced `replantEconomics` advice (`:275-296`).
- `applyPlantCompletion` explicitly supports replanting: `effectData.replant === true && (stand.stage === 'failed' || stand.replantRecommended === true)` clears the prior stand, re-books seed/population and re-runs window/germination factors (`src/farmbench/engine/crop-completion.ts:435-475`, `:580-646`).
- A scheduler path can mint a replant order from advice (`src/farmbench/tools/registry/scheduler.ts:752-770`), and realism zones have `replantZone` + `canReplantZone` GDD feasibility (`src/farmbench/engine/crop-zones.ts:663-784`, `crop-zone-commit.ts:198-205`).
- Seed/labor costs are real ledger postings through the scheduler (`lat.md/scheduler.md:35`, `src/farmbench/engine/scheduler/index.ts`), not notices.

**Broken / missing for an AI agent**

- Because the population trigger rarely fires (stage 4), the practical replant route requires the stand to be **failed** by frost/drought/drown/hail (`agronomy.ts:1060-1121`) rather than thinned by crusting; a crust-thinned but living stand cannot be replanted through `plant_field` without the hard trigger.
- `get_replant_advice` advertises `enablingTool: 'plant'` (`observability.ts:1317`), but the registered tool name is `plant_field` (`field-work.ts:91`). A literal tool-name-following agent will call a nonexistent tool.

**Fix.** Accept `replant: true` for any stand below a published thin-stand fraction (not only `replantRecommended`/`failed`), and change the advisory's `enablingTool` to `plant_field`.
