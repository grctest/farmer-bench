# Findings and fixes — The mixed flower + oilseed sunflower farmer (bunches and pounds)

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

## MX-04 — Medium

Separation is unit- and crop-id-based, but `get_variety_ranking` has no flower variety rows (`catalog/data/varieties/varieties.json` has no flower crop_id), so the agent cannot compare named flower varieties against oilseed varieties for the two blocks; the florist identity gate instead falls back to the seed product id (`tools/registry/markets-specialty.ts#deriveIdentityRecord`).

**Fix (exact symbol):** Add flower variety rows in `catalog/data/varieties/varieties.json` and confirm `engine/varieties.ts#varietiesForCrop` serves them, or document the seed-SKU fallback in `lat.md/flowers.md`.

**Positive regression:** A named flower variety appears in `get_variety_ranking` and can be persisted on a flower lot.

**Negative regression:** A flower block returns an empty variety ranking while oilseed returns rows.

## MX-05 — Low

No dedicated flower lot-id namespace: flower bunches mint `L-<work-order-id>` (`engine/crop-completion.ts:1358`), the same prefix oilseed lots use. Separation relies on `productId`, `unit` and `isFlowerLot`, not on a distinct id prefix.

**Fix (exact symbol):** Prefix flower lot ids in `engine/crop-completion.ts#applyFlowerHarvestCompletion` and add a namespace assertion in `engine/state/invariants-extra.ts#assertHistoryAndGradedLots`.

**Positive regression:** Flower and oilseed lots have disjoint id namespaces and a cross-namespace sale is rejected.

**Negative regression:** A flower lot id can be offered to an oilseed channel and is only rejected by the unit gate.
