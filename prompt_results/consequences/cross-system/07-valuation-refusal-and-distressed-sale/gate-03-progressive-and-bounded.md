# Gate 3 - Progressive and bounded

**Verdict: PASS**

**Evidence class: source-verified**

Run identity: seed `1`, `realism_v1`, canonical opening, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days; 730 days for the multi-year bounds below.

## Trace tuple

| Degradation | Progressive driver | Published clamp / bound | Integer settlement |
|---|---|---|---|
| Stored-crop grade decay | `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` on the Night pass | cumulative loss capped at `0.95`; zero-quantity lots dropped; root clamps scale rot `1/1.8/2.4/3`; frost `0.5%/sub-zero degree` capped `5%` | lot quantity stays a safe integer; grade regraded in place |
| Wet/heat damage | `src/farmbench/engine/drying.ts#mycotoxinRiskIndex`, `#effectiveGradeForLot`; `#coStoredContagionUplift` under `#CO_STORAGE_CONTAGION_SHARE` | mycotoxin index clamped `0..100`; sample grade at `SAMPLE_GRADE_MYCOTOXIN_THRESHOLD`; co-storage uplift capped to the wettest mate's share | risk index is a bounded number; dockage is whole cents |
| Moisture dock / shrink | `src/farmbench/engine/elevator.ts#elevatorScaleShrink`, `#elevatorMoistureDisposition` | severe gate rejects, drying gate dries, otherwise accepts; shrink cannot exceed delivered bushels (`buildSettlementTicket` throws) | `paidQuantityBu` and `shrinkQuantityBu` reconcile to gross |
| Grade haircut | `src/farmbench/engine/market-sale-paths.ts#gradeDiscountFromPriceCents`, `#qualityAdjustedPriceCents` | table-bounded `0..0.65` plus `DEFAULT_GRADE_DISCOUNT` `0.05`; price floored at zero | `Math.round` at each step |
| Buyer standing drift | `src/farmbench/engine/market-system.ts#applyDeliveryWindowMisses` -> `#deliveryWindowStandingDelta`; `src/farmbench/engine/direct-channels.ts#deliveryWindowStandingDelta` | standing clamped `0..100` by `#clampStanding` / `src/farmbench/engine/reputation.ts#REPUTATION_MIN_SCORE`/`#REPUTATION_MAX_SCORE`; late delta `-min(15, 5+ceil(daysLate))` | integer point deltas |
| Reputation price effect | `src/farmbench/engine/reputation.ts#reputationPriceMultiplier`, `#reputationTermsMultiplier` | price `0.95..1.05`; terms `0.9..1.1` around neutral `50` | rounded to 3 decimals |
| Withdrawal countdown | `src/farmbench/engine/livestock-health.ts#withdrawalTicksRemaining` = `max(0, start + withdrawal - currentTick)` | absolute ticks, no negative remainder | integer ticks |
| Processor capacity | `src/farmbench/engine/livestock-processing.ts#processorCapacityGate`, `#processorCapacityForState` | daily capacity `0.6 × total herd head`, at least the largest herd, capped `500`; overflow published as `deferredHead` | integer head |
| Debt and fines | `src/farmbench/engine/finance.ts#accrueInterest`, `src/farmbench/engine/ledger.ts#payOrAccrue`, `#postCappedLiabilityOnce` | capped liabilities bounded by their published cap; uncovered remainder to `accounts_payable` | safe-integer cents through `src/farmbench/core/money.ts#assertSafeInteger` |
| Forced-liquidation mark | `src/farmbench/engine/scoring.ts#FORCED_LIQUIDATION_HAIRCUTS`, `#forcedLiquidationBreakdown` | fixed factor per bucket (`inventory 0.85`, `machinery 0.75`, `structures 0.5`, `land 0.9`, `livestock/apiary/perennial 0.85`, receivables/margin/coop/prepaid `1`, environmentalQuality/certification `0`) | NAV is reconciled by `#reconcileNavBreakdown` |

## Gate checks

- **No unbounded growth.** Grade decay, mycotoxin risk, moisture shrink, standing, withdrawal ticks, processor head and liability postings each stop at a published bound; no loop appends without a cap (`processorSlotLedger` is keyed per processor-day, `MAX_PREDATION_EVENTS`-style caps exist in adjacent seams).
- **Integer cents and quantities.** Settlement helpers use `Math.round` plus `src/farmbench/core/money.ts#assertSafeInteger`; `buildSettlementTicket` rejects non-safe-integer or negative line values and computes `netCents` as the sum of named lines.
- **Aging runs downward, never upward.** `advanceStoredCropQuality` only lowers; `settledLotPriceCents` resolves DON/germination/bruise/severe moisture toward worse grades; `worstGrade` picks the deepest haircut. No path regrades to premium from a degraded stamp (gate 5).
- **Multi-year bounds.** The 730-day horizon is handled by `src/farmbench/engine/soil-amendments.ts#isActiveAmendment` and `#amendmentDurationDays` (authored duration kept across the year line), `src/farmbench/engine/water-rights.ts` absolute-day leases/rights, and the committed wheat 730-day baseline (`docs/reference/consequence-wheat-730d-baseline.json`, committed-artifact). Stored amendment `untilDay` is capped at 730 while the real `untilYearIndex` persists.
