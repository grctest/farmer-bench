# Findings and fixes (NAV forced liquidation)

No Critical findings: the two NAV bases share one fold and reconcile, and the haircut table is live and applied to a real terminal payout.

## F-28-1 (Medium) Haircuts are flat policy constants, not tied to realized sale proceeds

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/scoring.ts:798-820` (`FORCED_LIQUIDATION_HAIRCUTS`), applied by `assembleNav` (`:674-722`) through `navCore` (`:767-773`); terminal cash use `terminalSettlementPayout` (`:1430-1487`) and `season/attempt.ts:155-187`. Sale outlets price independently (spot `counterpartySalePriceCents`, `market-system.ts:1321`; machinery resale `resaleValueCents`, `scoring.ts:574-577`).
- **Why it matters:** the bankruptcy basis assumes e.g. inventory fetches 85% and machinery 75% of book, but actual outlets pay market/resale prices. The NAV forced mark can therefore over- or under-state what the farm would really realize, and the two numbers are never reconciled.
- **Fix:** either derive each haircut from the observed realization of the corresponding outlet (e.g. compare `resaleValueCents` to auction proceeds), or document explicitly that the table is a policy estimate and add a reconciliation report against sale prices.
- **Regression scenarios:** positive — for a lot sold at spot, the realized cash/quantity is within the published band of `valueCents × haircut`; negative — a manipulated caller price cannot change either the book bucket or the haircut.

## F-28-2 (Medium) Growing/perennial NAV has no direct realization path

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/crop-valuation.ts:47-103`; callers `scoring.ts:1190-1220`, `zone-observability.ts:175-200`, `realism/zone-nav.ts:60-67`; haircut `scoring.ts:805-806`.
- **Why it matters:** these buckets contribute to NAV and to the forced payout, but no sale outlet sells a standing crop or perennial stand. Their value realizes only indirectly through harvest. The forced-liquidation basis therefore prices an asset the agent cannot actually liquidate in place.
- **Fix:** document the harvest-only realization, or add a perennial removal/standing-crop sale outlet whose proceeds are compared to the mark.
- **Regression scenarios:** positive — a stand valued at X harvests into inventory whose sale realizes a documented share of X; negative — an abandoned/failed stand contributes zero (`crop-valuation.ts:48`).

## F-28-3 (Low) Duplicated ecosystem NAV field

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/scoring.ts:696-697` sets `ecosystemCreditsNavCents = ecosystemCredits`; both keys exist in `FORCED_LIQUIDATION_HAIRCUTS` (`:814-815`) and in `navAssetTotalCents` via `??` (`:1135`).
- **Why it matters:** two names for one bucket is a latent double-count hazard for any future consumer that adds both; today `total` adds only `ecosystemCredits` (`:718`).
- **Fix:** keep one field (or mark the alias read-only and assert equality in `reconcileNavBreakdown`).
- **Regression scenarios:** positive — reconciliation still balances with the alias; negative — a consumer summing both fields is caught by an assertion.

## F-28-4 (Low) Completed-run profit uses the holding basis while leaderboards use forced

- **Evidence class:** source-verified + committed-artifact.
- **Where:** `scoreFarmRun` terminal basis `:1058-1059`; `lat.md/scoring.md:41` (median NAV reads forced).
- **Why it matters:** an agent could optimize a completed run's `profitCents` (holding) while being ranked on forced NAV, so the two signals can disagree on an illiquid farm.
- **Fix:** report both explicitly in the score card (already partly done via `terminalBases`) and document which drives rank.
- **Regression scenarios:** positive — a completed holding-basis profit and a forced-basis rank are both published; negative — neither basis can be silently substituted for the other.
