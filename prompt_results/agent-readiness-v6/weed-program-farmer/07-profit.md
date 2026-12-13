# Stage 7 - Profit

**Verdict: Cost and quality paths are source-supported; persona economics are not verifiable without an authorized run.**

Every weed decision has a posted cost (chemical at spray completion, mechanical at the Night weed charge, tillage fuel and labour) and a quality path (seedbank penalty, rotation quality, pest quality at harvest, harvest grade, lot value, sale cash, NAV). The resistance gate bounds the treadmill.

## Trace

| Gate | Tool/action | Handler / engine | Evidence |
| --- | --- | --- | --- |
| Effective | chemical cost | spray completion inventory + input cost (`crop-operations.ts` spray branch), weed charge for non-chemical and chemistry fallback (`agronomy.ts:773-815`) | source-verified |
| Effective | mechanical cost | `WEED_TOOL_ECONOMICS` per acre (`application-constraints.ts:1627-1637`) posted at Night (`agronomy-charges.ts:83-107`) | source-verified |
| Effective | tillage cost | fuel multiplier (`scheduler/index.ts:2475-2483`), machine wear | source-verified |
| Effective | yield/quality effect | seedbank penalty (`agronomy.ts:1032`), rotation quality (`crop-quality.ts:673`), harvest grade (`harvest.ts#harvestGrade`) | source-verified |
| Effective | resistance treadmill | gate at 0.9 (`field-work-resistance.ts:28`) reduces future passes | source-verified |
| Settled | cash at sale | `sellSpotLot` (`markets.ts`) | source-verified |
| Settled | NAV | `scoreFarmRun` (`scoring.ts`) | source-verified |
| Reconcile | rotated vs mechanical vs treadmill | structurally distinguishable, not measured | not re-probed |
| Runtime | seed-42 P&L | not executed | not re-probed |

## Evidence matrix

| Claim | Symbol | Class |
| --- | --- | --- |
| Pass charges are priced once per order | `weedCompletionCharges` + structured tags (`agronomy.ts:773-815`, `:741-775`) | source-verified |
| Failed mechanical pass still costs and raises seedbank | `crop-operations.ts:1786-1796` plus charge path | source-verified |
| Seedbank worsens pest quality | `seedbankPenalty = 0.2 * seedbank` (`agronomy.ts:1032`) | source-verified |
| Resistance can stop further chemistry | `SPRAY_RESISTANCE_GATE` (`field-work-resistance.ts:28`) | source-verified |
| Profit for this persona is unestablished | no run | not re-probed |

## Gaps

- Economic result: **not verifiable**. No rotated-chemistry season, mechanical-control arm or treadmill control was run. The projection-model disagreement (WEED-02) means a planning agent could mis-budget a season's control passes.
- Neither seed 1 profitability nor generic reference profitability would establish this persona's viability.

Setup: seed 42 recorded, `realism_v1`, default opening scenario, 365-day horizon. Runtime not re-probed.
