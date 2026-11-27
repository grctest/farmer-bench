# Findings and fixes — The high-input premium flower farmer (protected, irrigated, contracted stems)

Audit control: seed **1** (recorded, **not executed**); ruleset **`standard`** (default, `README.md:13`; `realism_v1` is opt-in for zones, `README.md:14`); opening scenario **`standard`** (`CANONICAL_OPENING_ID`, `src/farmbench/engine/state/opening-scenarios.ts:23`); opening state is the canonical `buildStartingState` with farm/machinery/storage domains active (`src/farmbench/engine/active-domains.ts:10-27`); horizon **365 days / 1460 ticks**. No fixed-seed dispatcher probe was run (no operator authorization): every runtime claim is **not runtime-probed**. Economic viability is reported separately from technical support and is **not verifiable** from source-only evidence in this audit.

Findings are ranked Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), and Low (localized schema/document/helper drift). No fix below was applied during this audit.

## AUD-01 — High

Stale premise / prior-report drift (source-verified): the prompt text and the older `agent-readiness-v6` flower reports assert that FarmBench has no flower crop id, no stem/bunch unit, no florist channel and no cut-flower tool. Current source contradicts all four claims (see evidence above and the channel/market citations below). The prompt's warning against citing hypothetical symbols is honored: every flower symbol used in this audit exists in the current tree. Prior reports are consulted only as **historical** leads. Fix (proposal, not applied): regenerate the prompt premise and the prior audit folders from current source before they are used as status evidence. Positive regression: a source scan finds each cited flower symbol. Negative regression: a scan of an earlier commit finds none.

**Fix (exact symbol):** Update the prompt premise and supersede the dated flower audit folders in `prompt_results/agent-readiness-v6/` once current-source re-audits are published; keep `lat.md/flowers.md` as the current design map.

**Positive regression:** A fresh source scan resolves every cited flower symbol and shows florist channels in `markets.json`.

**Negative regression:** A scan against the pre-flower commit resolves none of them and the old verdict is the correct one there.

## AUD-02 — Medium

`floweringHeatGroup` (`src/farmbench/engine/crop-zones.ts:1338-1372`) has no branch for either flower id and returns `undefined`; `FLOWERING_HEAT_RULES` (`src/farmbench/engine/timing-curves.ts:595`) has no flower key. Flower heat pressure therefore reaches quality only through the generic sensitivity weights (`phenology.ts:745-746`) and `dailyQualityProduct`, not through the dedicated flowering-heat gate used by corn/soybean/sunflower.

**Fix (exact symbol):** Add flower branches to `floweringHeatGroup` in `src/farmbench/engine/crop-zones.ts` and flower keys to `FLOWERING_HEAT_RULES` in `engine/timing-curves.ts`, then wire the result into `flowerHarvestGrade` inputs.

**Positive regression:** A hot flowering window on `cut_flowers` reduces graded price versus a cool control at the same seed.

**Negative regression:** A hot flowering window leaves grade and price unchanged, proving the gate is still dead.

## AUD-03 — Medium

`sell_direct` resolves `getBuyerStanding(state, channelId)` and feeds standing into `directSalePriceCents` and delivery-miss penalty (`tools/registry/market-channels.ts:725-735,933-946`), but it never calls `buyerStandingBlock` (`engine/buyer-standing.ts:129`), which is only used by the elevator/spot/processor paths. A blacklisted florist buyer therefore still receives bunches at a reputation-discounted price rather than being blocked.

**Fix (exact symbol):** Call `buyerStandingBlock(state, channelId)` in the `sell_direct` handler in `src/farmbench/tools/registry/market-channels.ts` before capacity/price is applied, with `BUYER_SUSPENDED` and `appeal_contract_default` as the recovery path.

**Positive regression:** A blacklisted florist buyer rejects a bunch sale with `BUYER_SUSPENDED`.

**Negative regression:** A blacklisted florist buyer still settles cash at a discounted price.

## HI-04 — High

`TRANSPLANT_CROPS` (`src/farmbench/engine/transplants.ts:15-50`) publishes only pumpkin, dry_bean, potato and sugar_beet. Neither `cut_flowers` nor `sunflower_flowers` is a transplant crop, so `raise_transplants`/`plant_transplants` (`registry/crop-animal-expansion.ts`) cannot establish a flower stand; direct seeding through `order_input` + `plant_field` is the only live flower establishment path. The high-input persona explicitly buys plugs/transplants; that establishment route is dead for both flower ids, so the paid input cannot reach stand establishment.

**Fix (exact symbol):** Extend `TRANSPLANT_CROPS` in `src/farmbench/engine/transplants.ts` with flower profiles (cell cost, days to ready, establishment bonus) and wire `useTransplantBatch` into the flower planting work order at `tools/registry/crop-animal-expansion.ts`.

**Positive regression:** A plug batch of `cut_flowers` establishes a stand with the advertised establishment bonus.

**Negative regression:** A plug batch of `cut_flowers` is rejected as an unknown transplant crop.

## HI-05 — Medium

No flower-specific pollination contract exists: `assess_hive_siting` and `manage_livestock(species=apiary)` use generic bloom rules, and `bees.ts#POLLINATION_EFFECT_SENSITIVITY` already carries flower ids (`:529-530`), so the paid hive reaches yield through the generic factor rather than a flower contract. `apiaryBloomActive`/`bloomSprayHiveRisk` have no flower-only gate.

**Fix (exact symbol):** Add a flower pollination seam in `src/farmbench/engine/bees.ts` and an apiary gate in `engine/apiary-gates.ts` keyed to `FLOWER_CROP_IDS` and `stage === "flowering"`.

**Positive regression:** A rented hive on a flowering flower field changes stem grade/quantity versus an unpollinated control.

**Negative regression:** A rented hive leaves flower grade and quantity unchanged.
