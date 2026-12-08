# Findings and fixes (NAV forced liquidation)

No Critical findings: the two NAV bases share one fold and reconcile, and the haircut table is live and applied to a real terminal payout.

## F-28-1 (Medium) Haircuts are flat policy constants, not tied to realized sale proceeds

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/scoring.ts:798-820` (`FORCED_LIQUIDATION_HAIRCUTS`), applied by `assembleNav` (`:674-722`) through `navCore` (`:767-773`); terminal cash use `terminalSettlementPayout` (`:1430-1487`) and `season/attempt.ts:155-187`. Sale outlets price independently (spot `counterpartySalePriceCents`, `market-system.ts:1321`; machinery resale `resaleValueCents`, `scoring.ts:574-577`).
- **Why it matters:** the bankruptcy basis assumes e.g. inventory fetches 85% and machinery 75% of book, but actual outlets pay market/resale prices. The NAV forced mark can therefore over- or under-state what the farm would really realize, and the two numbers are never reconciled.
- **Fix:** either derive each haircut from the observed realization of the corresponding outlet (e.g. compare `resaleValueCents` to auction proceeds), or document explicitly that the table is a policy estimate and add a reconciliation report against sale prices.
- **Regression scenarios:** positive — for a lot sold at spot, the realized cash/quantity is within the published band of `valueCents × haircut`; negative — a manipulated caller price cannot change either the book bucket or the haircut.
- **Re-verified:** `scoring.ts:798-820` (haircut table), `:674-722` (`assembleNav` applies one factor per bucket), `:767-783` (`navCore`), `:1430-1487` (`terminalSettlementPayout`) with `season/attempt.ts:155-187` (forced-basis posting to `cash`/`capital_gains`), and `market-system.ts:1321-1342` (spot pricing) (source-verified).
- **Fix assessment:** valid, but prefer the reconciliation-report variant: deriving haircuts from realized outlet proceeds would change `SCORING_POLICY_HASH` (`:859-869`) and the published calibration, whereas a report compares the two without changing rank. Note the terminal "proceeds" are the analytic payout, not an actual simulated sale - no outlet is liquidated at termination, so the disagreement is structural, not just numerical.

## F-28-2 (Medium) Growing/perennial NAV has no direct realization path

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/crop-valuation.ts:47-103`; callers `scoring.ts:1190-1220`, `zone-observability.ts:175-200`, `realism/zone-nav.ts:60-67`; haircut `scoring.ts:805-806`.
- **Why it matters:** these buckets contribute to NAV and to the forced payout, but no sale outlet sells a standing crop or perennial stand. Their value realizes only indirectly through harvest. The forced-liquidation basis therefore prices an asset the agent cannot actually liquidate in place.
- **Fix:** document the harvest-only realization, or add a perennial removal/standing-crop sale outlet whose proceeds are compared to the mark.
- **Regression scenarios:** positive — a stand valued at X harvests into inventory whose sale realizes a documented share of X; negative — an abandoned/failed stand contributes zero (`crop-valuation.ts:48`).
- **Re-verified:** `crop-valuation.ts:47-103`, callers `scoring.ts:1190-1220` (`cropAssetValues`), `zone-observability.ts:175-200`, `realism/zone-nav.ts:60-67`; haircut `scoring.ts:805-806`; no sale outlet consumes either value (source-verified).
- **Fix assessment:** valid. Documenting harvest-only realization is the low-risk option; adding a standing-crop sale outlet would collide with the cross-report "one price authority at sale outlets" rule (`_synthesis/02-cross-report-conflicts.md` §5), so do not price it independently.

## F-28-3 (Low) Duplicated ecosystem NAV field

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/scoring.ts:696-697` sets `ecosystemCreditsNavCents = ecosystemCredits`; both keys exist in `FORCED_LIQUIDATION_HAIRCUTS` (`:814-815`) and in `navAssetTotalCents` via `??` (`:1135`).
- **Why it matters:** two names for one bucket is a latent double-count hazard for any future consumer that adds both; today `total` adds only `ecosystemCredits` (`:718`).
- **Fix:** keep one field (or mark the alias read-only and assert equality in `reconcileNavBreakdown`).
- **Regression scenarios:** positive — reconciliation still balances with the alias; negative — a consumer summing both fields is caught by an assertion.
- **Re-verified:** `scoring.ts:696-697` (both fields assigned the same post-haircut value), haircut table `:814-815` (both keys 0.5), `navAssetTotalCents` `:1135` (`??` keeps one). `total` at `:718` adds only `ecosystemCredits` (source-verified).
- **Fix assessment:** valid. A strong alias would be better than an assertion: make `ecosystemCreditsNavCents` a getter-equivalent that cannot be independently written, since both keys already live in the haircut table and a second `apply()` on the alias would halve the bucket twice.

## F-28-4 (Low) Completed-run profit uses the holding basis while leaderboards use forced

- **Evidence class:** source-verified + committed-artifact.
- **Where:** `scoreFarmRun` terminal basis `:1058-1059`; `lat.md/scoring.md:41` (median NAV reads forced).
- **Why it matters:** an agent could optimize a completed run's `profitCents` (holding) while being ranked on forced NAV, so the two signals can disagree on an illiquid farm.
- **Fix:** report both explicitly in the score card (already partly done via `terminalBases`) and document which drives rank.
- **Regression scenarios:** positive — a completed holding-basis profit and a forced-basis rank are both published; negative — neither basis can be silently substituted for the other.
- **Re-verified:** `scoring.ts:1058-1059` selects holding for `completed` and forced otherwise; `lat.md/scoring.md` still documents that `medianNavByModel` reads forced-liquidation NAV; both bases are returned at `:1093-1100` (source-verified + committed-artifact).
- **Fix assessment:** valid as written; the `terminalBases` payload already carries both, so only the documentation/rank declaration is missing.

## New findings (enhancement pass)

## NEW-01 (Low) Non-saleable book overlays count at par in the forced basis

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/scoring.ts:719-720` adds `sums.environmentalQuality` and `sums.certificationNavCents` to the NAV total, but `FORCED_LIQUIDATION_HAIRCUTS` (`:798-820`) has no bucket for either, so `assembleNav` passes them at par in both bases; `navAssetTotalCents` also counts them (`:1135-1137`).
- **Why it matters:** environmental quality is a book adjustment (soil/structure condition, `:364-419`) and certification NAV is an application fee (`:649-658`), neither of which any outlet can sell. Every other non-cash asset is haircut in the bankruptcy mark, but these are treated as 100% realizable, so the forced total can exceed what a liquidation could ever raise - the same defect class as F-28-1, on buckets the haircut table does not cover.
- **Fix:** add explicit haircut buckets (0 or a documented policy factor) for `environmentalQuality` and `certificationNavCents`, or exclude them from the forced basis; expect `SCORING_POLICY_HASH` (`:859-869`) to change and say so in provenance notes.
- **Regression scenarios:** positive — a farm whose only non-cash asset is soil quality has a forced NAV no greater than its holding NAV; negative — the holding basis and the reconciliation identity are unchanged, and a parcel with real land value still contributes its 0.9-haircut amount.

## NEW-02 (Low) Competitor-capacity adjustment is published as "environmental quality"

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/scoring.ts:987-1015` computes `npcCapacityNavAdjustmentCents` from NPC elevator-slot occupancy and `withNpcCapacityAdjustment` folds it into the `environmentalQuality` field (`:1012`), which `observability.ts:1378` and `observe-views.ts:1606,1617` publish under that name.
- **Why it matters:** the audit field mixes an unrelated competitor-occupancy penalty with soil/structure quality, so an agent or auditor reading "environmental quality" cannot tell how much is agronomic condition and how much is NPC market share. It also means an NPC capacity change silently moves a bucket named for a different concept.
- **Fix:** carry the adjustment as its own optional audit field (like `infrastructureAssetNavCents`) and keep it out of the environmental-quality bucket.
- **Regression scenarios:** positive — the breakdown reports `npcCapacityAdjustmentCents` separately and `environmentalQuality` matches `environmentalQualityBreakdown().totalCents`; negative — the NAV total is unchanged by the split.

## Enhancement pass summary

| ID | Original severity | Disposition | Notes |
|---|---|---|---|
| F-28-1 | Medium | Confirmed | Haircut table and terminal posting unchanged (`scoring.ts:798-820,1430-1487`) |
| F-28-2 | Medium | Confirmed | Growing/perennial NAV still has no sale outlet |
| F-28-3 | Low | Confirmed | Alias still duplicated (`scoring.ts:696-697,814-815,1135`) |
| F-28-4 | Low | Confirmed | Completed run still scores on holding, rank on forced |
| NEW-01 | Low | New | `environmentalQuality`/`certificationNavCents` escape the haircut table |
| NEW-02 | Low | New | NPC capacity penalty is reported as environmental quality |

Counts: confirmed 4 / corrected 0 / invalidated 0 / superseded 0 / needs-runtime 0; new 2.
