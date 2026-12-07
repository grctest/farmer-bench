# Findings and fixes - machinery auction

Ranked Critical / High / Medium / Low. No Critical findings.

## MA-1 - Auction gross omits the used-sale haircut and wear that NAV applies
- **Severity:** High
- **Evidence class:** source-verified
- **Where:** `src/farmbench/engine/machinery.ts#auctionRealisedGrossCents` (`machinery.ts:1822-1878`) vs `#realisticResaleValueCents` (`machinery.ts:565-580`) and `src/farmbench/engine/transaction-friction.ts#appraisalResaleCents` (`transaction-friction.ts:127-142`). Direct sale: `tools/registry/machinery.ts:1495`.
- **Why it matters:** NAV's machinery bucket (`scoring.ts:574-577`) carries machines at `resaleValueCents`, which subtracts hours wear (cap 0.6), age (cap 0.4) and a 25% haircut. `auctionRealisedGrossCents` applies condition, a milder hours curve `1/(1+h/4000)`, age at 4%/yr and noise, but **no haircut and no wear subtraction**. Auctioning can therefore realise well above carrying value, so the auction outlet dominates direct sale and inflates profit vs NAV.
- **Exact fix:** price the auction from the same appraisal basis (`realisticResaleValueCents`) and treat any premium as an explicit, bounded auction term, or mark NAV machinery at the auction basis used by the outlet. Keep one valuation authority.
- **Regression scenarios:** positive - buy a machine, record NAV, settle its auction, assert `proceeds <= heldNav + commission + transport + epsilon`. Negative - assert direct-sale gross and auction gross reconcile within the documented commission/spread for a full-condition, zero-hour machine.

## MA-2 - Observation hammer estimate uses a different book basis than settlement
- **Severity:** Medium
- **Evidence class:** source-verified
- **Where:** `src/farmbench/engine/observe-views.ts:993-1004` (`machineBookValueCents`) vs `src/farmbench/tools/registry/machinery-auction.ts:198-214` (`fullConditionValueCents`).
- **Why it matters:** `machineBookValueCents` is purchase-cost capped by the equipment ledger, while settlement uses the stable full-condition basis. The displayed `grossEstimateCents` and `reserveMet` can disagree with what `settle_machine_auction` actually pays, misleading an agent setting a reserve.
- **Exact fix:** in `observe-views.ts` use `fullConditionValueCents(machine)` for `bookCents`, matching the settle handler.
- **Regression scenarios:** positive - for a listed machine at a fixed seed/day, observation `grossEstimateCents` equals the settle handler's `grossCents`. Negative - a machine whose `purchaseCostCents` differs from `fullConditionValueCents` exposes the divergence.

## MA-3 - Reserve is compared to gross, not net proceeds
- **Severity:** Medium
- **Evidence class:** source-verified
- **Where:** `src/farmbench/engine/machinery.ts#auctionMeetsReserve` (`machinery.ts:1881-1895`), `#auctionSettlement` (`machinery.ts:1973-1992`), `machinery-auction.ts:232,260`.
- **Why it matters:** an agent that sets a reserve to cover a target net receipt will clear the reserve yet receive 3% + 15,000c less. The failure is silent (sale proceeds, not a warning).
- **Exact fix:** document `reservePriceCents` as a gross figure in the tool description, or compare the reserve against `auctionSettlement(gross).netCents`.
- **Regression scenarios:** positive - reserve equal to target net + commission + transport passes and pays >= target. Negative - reserve equal to target net fails when gross equals it.

## MA-4 - Relist fee booked to `contractor_expense`
- **Severity:** Low
- **Evidence class:** source-verified
- **Where:** `machinery-auction.ts:457-474`.
- **Why it matters:** the auction fee is not distinguishable from contractor spend in reports.
- **Exact fix:** add an `auction_fees` ledger account and post the fee there.
- **Regression scenarios:** positive - fee appears in `auction_fees`. Negative - `contractor_expense` is unchanged by a relist.

## MA-5 - Gross is computed twice per settlement
- **Severity:** Low
- **Evidence class:** source-verified
- **Where:** `machinery-auction.ts:199` (direct) and `:215` (`auctionHammerWithReserve` → `machinery.ts:1910`).
- **Why it matters:** two independent draws of the same RNG coordinate waste work and risk future divergence if one path changes.
- **Exact fix:** compute `auctionRealisedGrossCents` once, pass it to `auctionMeetsReserve`.
- **Regression scenarios:** positive - one draw per settle. Negative - changing the direct path must change settlement (today it would not).

## MA-6 - `sell_machine` silently drops caller price args
- **Severity:** Low
- **Evidence class:** source-verified
- **Where:** `src/farmbench/tools/registry/machinery.ts:1445-1503`.
- **Why it matters:** the auction tools echo `ignoredArgs`; the direct sale does not, so an agent cannot tell its price was ignored.
- **Exact fix:** collect price-like keys into `ignoredArgs` and return them, matching `auctionToolEntries`.
- **Regression scenarios:** positive - supplying `priceCents` returns `ignoredArgs: ['priceCents']`. Negative - supplying only `machineId` returns an empty list.
