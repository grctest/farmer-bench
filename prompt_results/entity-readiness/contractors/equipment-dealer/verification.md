# Verification - equipment dealer

## Method

Source-first audit of the current tree. Verified in this session:

- `src/farmbench/engine/info-network.ts#PUBLISHED_ADVICE_SOURCES`: `equipment_dealer` row (0.65 accuracy, 0.20 bias, 0c, 0-day lag, 0.25 owner-hours, sellsRecommendation true), plus the `AdviceSource` shape and `adviceSource()` lookup.
- `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` exposes the advice tools (`lat.md/tool-catalog.md`).

## Not verified

- The exact advice-generation draw and its persistence format.
- Any economic outcome (no probe).

## Enhancement pass

Re-verified against the current tree, source-only (no dispatcher probe; runtime not re-probed).

Re-verified (source-verified):
- `src/farmbench/engine/info-network.ts:105-114` - the `equipment_dealer` row: kind `dealer`, accuracy 0.65, bias 0.2, cost 0, lag 0, owner-hours 0.25, `sellsRecommendation: true`; `adviceSource` at `:138-146`.
- `src/farmbench/tools/registry/info-advice.ts:234` - `infoAdviceToolEntries`; the dealer conflict is published (`conflictOfInterest`) at `:369` and `:767`.
- `src/farmbench/engine/equipment-advice.ts:39-89` - the exact recommendation draw: `quality = accuracy * fidelity * (1 - bias)`, seeded `uniform` on the `dealer` stream, `preferredNew = draw < bias * quality`, chosen from catalog stock. This resolves the original "not verified" item.
- `src/farmbench/tools/registry/info-advice.ts:568-577,613-625,721` - the recommendation is attached to the persisted `AdviceRead`; `src/farmbench/tools/registry/machinery.ts:988-1034,1277-1282` - `buy_machine` consumes it by `recommendationId` and reports `recommendationConsumed`.
- `src/farmbench/engine/quote.ts:56-119` - `equipmentDealerQuote` exists with an ignored-caller-price key list; live callers now exist at `src/farmbench/tools/registry/machinery.ts:896-904` and `src/farmbench/tools/registry/machinery-auction.ts:37-40,131-134,364-369`. The prompt's remaining M-1 caveat ("no live caller") no longer holds in this tree.
- `src/farmbench/engine/machinery.ts:639,652-669` and `src/farmbench/tools/registry/machinery.ts:1154-1156` - used units arrive at condition 58 / 2,000 hours; new-unit lead time comes from the catalog row or the 14/28-day fallback.
- `src/farmbench/engine/reputation.ts:18-42` - `COUNTERPARTY` has no `dealer` key, so dealer paths are standing-neutral.

Corrected:
- M-1 ("no live caller of `equipmentDealerQuote`") -> resolved by four live call sites; the quote's `relistFeeCents` is actually charged (`machinery-auction.ts:368-369`).
- Stage-5 helper parenthetical -> the advice draw is in `equipment-advice.ts`, not info-network.ts.
- "The exact advice-generation draw ... not verified" -> now source-verified as above.

Queries used: `grep equipment_dealer`, `grep equipmentDealerQuote`, `grep recommendationId|EquipmentAdviceRecommendation`, `grep USED_MACHINE_CONDITION`, `grep lead_time_days`, `grep dealer_financing|CREDIT_PRODUCT_TERM_DAYS`, `grep accuracy|bias`; reads of `info-network.ts`, `info-advice.ts`, `equipment-advice.ts`, `quote.ts`, `machinery.ts`, `machinery-auction.ts`, `credit.ts`, `reputation.ts`, `lat.md/machinery-labor.md`, `lat.md/information-programs.md`.

Evidence classes: 9 source-verified, 0 committed-artifact, 0 runtime-probed, 0 historical. Runtime not re-probed.

### NEW-01 (Low, source-verified) - equipment topic charges non-dealer sources with no recommendation

- File/symbol: `src/farmbench/tools/registry/info-advice.ts#get_advice` (`:345-360,568-577,768-770`); `src/farmbench/engine/equipment-advice.ts#dealerEquipmentRecommendation` (`:42-44`).
- Why: `topic=equipment` is accepted for any source, but the recommendation is null unless `sourceId === 'equipment_dealer'`. A paid source such as `crop_consultant` (15,000c, 1 owner-hour) or `market_analyst` (50,000c) still charges the visit and returns a generic noisy observation with no recommendation and no `enablingTool`.
- Fix: before charging, refuse `topic=equipment` for a non-dealer source with a specific `VALIDATION_ERROR` naming `sourceId: 'equipment_dealer'` and `enablingTool: 'get_advice'` (or route the request to the dealer).
- Positive regression: `get_advice(source: 'crop_consultant', topic: 'equipment')` -> refusal, no cash or owner-hours charged; the same call with the dealer returns a persisted recommendation.
- Negative regression: the dealer's free 0-day read still persists exactly one recommendation per crop-year day and `buy_machine` consumes it.
