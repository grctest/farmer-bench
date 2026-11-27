# Findings and fixes — The flower seasonal-labor farmer (peak cutting crew and delivery commitments)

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

## SL-04 — High

`applyFlowerHarvestCompletion` (`src/farmbench/engine/crop-completion.ts:1250-1435`) uses `workerSkillFactor(state, order.operatorId)` when stamping lot value (`crop-completion.ts:1359`) but posts no labour ledger line for a cut and charges no per-stem or per-bunch rate. `workerSkillFactor` (`src/farmbench/engine/workforce.ts:1114-1130`) does fold performance, skill and fatigue into the lot value, so crew state is economically visible at settlement;  payroll itself is a separate `pay_payroll` seam. There is no flower cutting work-order action or per-cut wage basis. The persona’s core claim — that each cut carries a real labor charge and a short crew produces an actionable miss — is only half true: crew skill/fatigue changes lot value, but no cut-labour cost is posted and no flower cutting task exists.

**Fix (exact symbol):** Add a flower-cutting work-order task in `src/farmbench/tools/registry-work-order-harvest.ts`, bind a qualified worker via `bindRunnableCropWorkOrder`, and post a per-bunch labour charge in `engine/crop-completion.ts#applyFlowerHarvestCompletion`.

**Positive regression:** A fatigued crew both lowers graded lot value and posts a higher per-cut labour charge.

**Negative regression:** Crew fatigue changes lot value but the cut posts no labour line.

## SL-05 — Medium

No florist delivery commitment tied to a cutting crew: `specialty-contracts.ts#FLORIST_PROGRAMME_ID` has delivery slots and priced shortfall, but `setStandingDuty` (`engine/workforce.ts:296`) reserves generic care/spray duties, not a cut crew, so a short crew cannot be tied to a florist window.

**Fix (exact symbol):** Add a flower-cut standing duty in `src/farmbench/engine/workforce.ts#setStandingDuty` and link it to `FLORIST_PROGRAMME_ID` delivery slots in `tools/registry/markets-specialty.ts`.

**Positive regression:** A booked florist slot with an under-crewed cutting duty emits a priced shortfall alert before settlement.

**Negative regression:** A short cutting crew still settles a full contract with no alert.
