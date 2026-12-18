# Stage 2 - What it actually does versus what it only records

Fixed evidence parameters: seed `farmbench-audit-equipment-dealer-01`, ruleset `realism_v1` (difficulty `standard`, observability `full`), opening `buildStartingState`, horizon 365 days / 1,460 ticks. Source-only; runtime **not re-probed**. Labels: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical**.

## Scope

Does dealer advice change a real purchase, quote or repair outcome, or does it only return a message? Is the recommendation usable, does a low-accuracy/high-bias roll degrade it, and is the seller conflict more than a display flag?

## Evidence matrix

| Seam | Public tool/action and exact schema | Registration and availability predicate | Handler and engine mutation | Scheduler/Night caller | Persisted state and invariants | Observation/alert | Ledger/NAV settlement | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Advice read | `get_advice { source:'equipment_dealer', topic:'equipment' }` | same single entry as stage 1 | computes `recommendation = dealerEquipmentRecommendation({...})` and stores it on the `AdviceRead` (`...recommendation === null ? {} : { recommendation }`) | none | `extendedSystems.infoNetwork.adviceReads` (bounded 16, `MAX_ADVICE_READS`); shape validated by `assertInfoNetworkExtendedState`, but the recommendation's fields are not | result returns `recommendation` plus `enablingTool: 'buy_machine'` (770-772) | 0c fee, 0.25 owner-hours | `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` (570-579, 615-627, 723) | source-verified |
| Recommendation engine | internal to the advice read | dealer-only: returns null unless `sourceId === 'equipment_dealer'` and `source.kind === 'dealer'` | quality `= clamp(accuracy * fidelity * (1 - bias))`; seeded `preferredNew = draw < bias * quality`; stock sorted by new price desc; `index = min(n-1, floor((1-quality)*n/2))` | none | none | confidence published | none | `src/farmbench/engine/equipment-advice.ts#dealerEquipmentRecommendation` (34-84) | source-verified |
| Conflict effect | as above | seller conflict true for this source | conflict enters through `adviceConflictDiscount` = 0.9 inside `adviceQualityMultiplier`, which scales fidelity, and through the `bias` term in `preferredNew` | none | none | conflict flag published | none | `src/farmbench/engine/info-network.ts#adviceConflictDiscount` (479-482), `#adviceQualityMultiplier` (490-498) | source-verified |
| Consumption | `buy_machine { recommendationId }` | `recommendationId` is a declared provider key via `DEALER_HANDLER_ARG_KEYS` (`input-schema-fallbacks.ts` 1365-1375) | finds the read, refuses when absent (`UNKNOWN_ID`), stale (`STALE_ADVICE`), or when `equipmentId`/`newOrUsed` disagree (`VALIDATION_ERROR`); on match echoes `recommendationConsumed` and `recommendationConfidence` | none | read remains until expiry/eviction (not consumed) | result fields | no price change |
| Price/approval effect of a recommendation | as above | none | none - `costCents` is catalog price + options whether or not a recommendation is presented; approval, lead time and eligibility are unchanged | none | none | `recommendationConsumed` only | no ledger difference | `src/farmbench/tools/registry/machinery.ts#buy_machine` (999-1045, 1292-1297) | source-verified |
| Quote usefulness | `equipmentDealerQuote` | exported engine helper | returns recommendation-derived new/used price, repair quote, relist fee and financing | none | none | echoed in buy/auction results | none - no caller settles its prices | `src/farmbench/engine/quote.ts#equipmentDealerQuote` (57-120) | source-verified (EQD-01) |

## Full trace

1. The agent buys the equipment read. The handler draws the recommendation from catalog stock using published accuracy/bias and the realized fidelity. Because fidelity includes `(accuracy - bias) x 0.9` and the recommendation multiplies `accuracy x (1 - bias)` again, the published source quality enters twice (EQD-09).
2. The read (including `recommendation`) is recorded in `adviceReads`; the result publishes it with `enablingTool: 'buy_machine'`. No purchase happens here.
3. The agent calls `buy_machine` with `recommendationId`. The handler refuses a missing, stale or mismatched recommendation, and on a match attaches `recommendationConsumed` and `recommendationConfidence` to the result.
4. The purchase itself is priced from the catalog, not from the recommendation or the dealer quote. A matching recommendation does not make the machine cheaper, faster or more available, and omitting it is always allowed.
5. The seller conflict is not display-only: it discounts fidelity by 0.9 and raises the chance of recommending a new (higher-priced) machine through `preferredNew = draw < bias * quality`, and the recommendation names catalog stock. But the stock choice is a price-sorted index with no farm-state input, so the advice is not contextual (EQD-07).

## Gate verdicts

| Gate | Verdict | Basis |
|---|---|---|
| Exposed | **Pass** | The recommendation is published in the result and persisted in the read the buy tool reads. |
| Reachable | **Pass** | One `get_advice` call, then one `buy_machine` call; no hidden state. |
| Executed | **Pass (source-verified)** | Recommendation is computed, persisted and validated on consumption. |
| Effective | **Partial** | Accuracy/bias/conflict change the recommendation's confidence and new/used draw, but a matching recommendation changes no economic outcome; the quote is not settled (EQD-01, EQD-07). |
| Observable/recoverable | **Pass** | Mismatch and staleness are specific non-destructive rejections; the read id and expiry are returned. |
| Settled/durable | **n/a** (advice) / **Partial** (purchase - stage 10) | Advice posts nothing; purchase settlement is stage 10. |
| Repeatable/economical | **Pass (source-verified)** | Same-day duplicate is refused; a second day draws again. |

## Findings touched

- EQD-01 (Medium): the dealer quote is not the charge authority.
- EQD-07 (Medium): the recommendation has no farm context and no economic effect.
- EQD-08 (Low): the equipment-topic observation value names an unrelated machine and the read is labelled non-decision-usable while consumed.
- EQD-09 (Low): source accuracy/bias enter the quality formula twice.

## Verdict

**Partially functional** (source-verified). The advice is no longer "only a message" - it persists a structured recommendation that `buy_machine` validates and consumes - but the consumption is an annotation rather than an economic consequence, and the recommendation is not grounded in the farm's situation. No runtime claim is made.
