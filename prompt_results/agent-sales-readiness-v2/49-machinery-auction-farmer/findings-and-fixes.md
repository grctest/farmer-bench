# Findings and fixes - machinery auction

Ranked Critical / High / Medium / Low. No Critical findings.

## MA-1 - Auction gross omits the used-sale haircut and wear that NAV applies
- **Severity:** High
- **Evidence class:** source-verified
- **Where:** `src/farmbench/engine/machinery.ts#auctionRealisedGrossCents` (`machinery.ts:1822-1878`) vs `#realisticResaleValueCents` (`machinery.ts:565-580`) and `src/farmbench/engine/transaction-friction.ts#appraisalResaleCents` (`transaction-friction.ts:127-142`). Direct sale: `tools/registry/machinery.ts:1495`.
- **Why it matters:** NAV's machinery bucket (`scoring.ts:574-577`) carries machines at `resaleValueCents`, which subtracts hours wear (cap 0.6), age (cap 0.4) and a 25% haircut. `auctionRealisedGrossCents` applies condition, a milder hours curve `1/(1+h/4000)`, age at 4%/yr and noise, but **no haircut and no wear subtraction**. Auctioning can therefore realise well above carrying value, so the auction outlet dominates direct sale and inflates profit vs NAV.
- **Exact fix:** price the auction from the same appraisal basis (`realisticResaleValueCents`) and treat any premium as an explicit, bounded auction term, or mark NAV machinery at the auction basis used by the outlet. Keep one valuation authority.
- **Regression scenarios:** positive - buy a machine, record NAV, settle its auction, assert `proceeds <= heldNav + commission + transport + epsilon`. Negative - assert direct-sale gross and auction gross reconcile within the documented commission/spread for a full-condition, zero-hour machine.
- Re-verified: `machinery.ts:1822-1878`, `realisticResaleValueCents` `machinery.ts:565-580`, `transaction-friction.ts:127-142`, `scoring.ts:574-577`, direct outlet `machinery.ts:1495` (source-verified). The gap is larger than stated: for a zero-hour, zero-age machine at condition 100 the auction gross is `fullCondition x (1 +/- 10%)` while NAV and the direct outlet carry `0.75 x fullCondition`, so the auction clears ~33% above NAV before fees. The auction also ages by acquisition-date calendar years (`machinery.ts:1855,1727-1758`) while the stored `resaleValueCents` may have been stamped on the hours proxy (see 50-machine-age-condition-farmer AC-1), so the two can diverge further.

## MA-2 (Medium, corrected) - Observation hammer estimate uses a different book basis than settlement
- **Severity:** Medium
- **Evidence class:** source-verified
- **Where:** `src/farmbench/engine/observe-views.ts:993-1004` (`machineBookValueCents`) vs `src/farmbench/tools/registry/machinery-auction.ts:198-214` (`fullConditionValueCents`).
- **Why it matters:** `machineBookValueCents` is purchase-cost capped by the equipment ledger, while settlement uses the stable full-condition basis. The displayed `grossEstimateCents` and `reserveMet` can disagree with what `settle_machine_auction` actually pays, misleading an agent setting a reserve.
- **Exact fix:** in `observe-views.ts` use `fullConditionValueCents(machine)` for `bookCents`, matching the settle handler.
- **Regression scenarios:** positive - for a listed machine at a fixed seed/day, observation `grossEstimateCents` equals the settle handler's `grossCents`. Negative - a machine whose `purchaseCostCents` differs from `fullConditionValueCents` exposes the divergence.
- Correction (enhancement pass): the mismatch is real but the scope was incomplete. (1) `observe-views.ts:995-1004` also omits `acquisitionYearIndex`/`acquisitionDay`, which `machineAgeYearsAt` uses in settlement (`machinery-auction.ts:207-213`, `machinery.ts:1727-1758`), so the age basis differs too, not only the book basis. (2) `get_auction_quote` already prices a pre-listing estimate on the settle-consistent basis (`fullConditionValueCents` + acquisition date + `context.seed`, `quotes.ts:511-568`), so there are three surfaces and only the `auctions` observation slice is wrong; the fix should reuse the `get_auction_quote` computation. Re-verified: `observe-views.ts:993-1004`, `machinery-auction.ts:198-214`, `quotes.ts:540-556` (source-verified).

## MA-3 - Reserve is compared to gross, not net proceeds
- **Severity:** Medium
- **Evidence class:** source-verified
- **Where:** `src/farmbench/engine/machinery.ts#auctionMeetsReserve` (`machinery.ts:1881-1895`), `#auctionSettlement` (`machinery.ts:1973-1992`), `machinery-auction.ts:232,260`.
- **Why it matters:** an agent that sets a reserve to cover a target net receipt will clear the reserve yet receive 3% + 15,000c less. The failure is silent (sale proceeds, not a warning).
- **Exact fix:** document `reservePriceCents` as a gross figure in the tool description, or compare the reserve against `auctionSettlement(gross).netCents`.
- **Regression scenarios:** positive - reserve equal to target net + commission + transport passes and pays >= target. Negative - reserve equal to target net fails when gross equals it.
- Re-verified: `machinery.ts:1881-1895` (`gross >= reserve`), `machinery-auction.ts:215-232,260` (source-verified). The `list_machine_auction` description at `machinery-auction.ts:34` is itself wrong - it calls the hammer "net of the 3% commission and transport" while the gate compares gross - so the documentation half of the fix is mandatory even if the code comparison is kept.

## MA-4 - Relist fee booked to `contractor_expense`
- **Severity:** Low
- **Evidence class:** source-verified
- **Where:** `machinery-auction.ts:457-474`.
- **Why it matters:** the auction fee is not distinguishable from contractor spend in reports.
- **Exact fix:** add an `auction_fees` ledger account and post the fee there.
- **Regression scenarios:** positive - fee appears in `auction_fees`. Negative - `contractor_expense` is unchanged by a relist.
- Re-verified: `machinery-auction.ts:457-474` posts debit `contractor_expense` / credit `cash` (source-verified). The fee is also charged when the listed machine no longer exists (see NEW-03).

## MA-5 - Gross is computed twice per settlement
- **Severity:** Low
- **Evidence class:** source-verified
- **Where:** `machinery-auction.ts:199` (direct) and `:215` (`auctionHammerWithReserve` → `machinery.ts:1910`).
- **Why it matters:** two independent draws of the same RNG coordinate waste work and risk future divergence if one path changes.
- **Exact fix:** compute `auctionRealisedGrossCents` once, pass it to `auctionMeetsReserve`.
- **Regression scenarios:** positive - one draw per settle. Negative - changing the direct path must change settlement (today it would not).
- Re-verified: `machinery-auction.ts:199` and `:215` (via `auctionHammerWithReserve` -> `machinery.ts:1910`) both call `auctionRealisedGrossCents` with identical inputs (source-verified). Because the RNG is pure, the two draws agree today; the risk is future divergence.

## MA-6 - `sell_machine` silently drops caller price args
- **Severity:** Low
- **Evidence class:** source-verified
- **Where:** `src/farmbench/tools/registry/machinery.ts:1445-1503`.
- **Why it matters:** the auction tools echo `ignoredArgs`; the direct sale does not, so an agent cannot tell its price was ignored.
- **Exact fix:** collect price-like keys into `ignoredArgs` and return them, matching `auctionToolEntries`.
- **Regression scenarios:** positive - supplying `priceCents` returns `ignoredArgs: ['priceCents']`. Negative - supplying only `machineId` returns an empty list.
- Re-verified: `tools/registry/machinery.ts:1445-1577` (the handler is longer than the cited 1445-1503); it reads only `machineId` and returns no `ignoredArgs` key (source-verified). Same defect is reported as AC-3 in 50-machine-age-condition-farmer - one shared fix, no collision with other reports.

## New findings (enhancement pass)

## NEW-01 - Auctions observation hides every listing that is not `open`, and caps at 4
- **Severity:** Medium
- **Evidence class:** source-verified
- **Where:** `src/farmbench/engine/observe-views.ts:978-981` filters `state.machineAuctions` to `status === 'open'`; `SALES_SLICE_LIMIT = 4` (`observe-views-slices.ts:36`); `FOUNDATION_BOUNDS.maxMachineAuctions = 32` (`state/foundation-seams.ts:21`).
- **Why it matters:** after a reserve failure the listing becomes `not_sold` (`machinery-auction.ts:236`) and after relist `relisted` (`:480`), so both vanish from the `auctions` slice together with the hammer estimate and `reserveMet` the agent needs for its next decision. The `NEEDS_RELIST -> relist_machine_auction` notice mapping (`observe-alerts.ts:3282`) has no emitter. With 32 possible listings and a slice of 4, most open listings are also invisible.
- **Exact fix:** include `not_sold` and `relisted` rows with their status and an `enablingTool` (`relist_machine_auction` / `settle_machine_auction`), rank `open` first, and page past the 4-row cap or raise it for auctions.
- **Regression scenarios:** positive - after a failed reserve the listing is still visible with `enablingTool: 'relist_machine_auction'`. Negative - a `sold` listing is not shown.

## NEW-02 - Listings can become permanently stale; there is no withdraw path
- **Severity:** Medium
- **Evidence class:** source-verified
- **Where:** `machinery-auction.ts:163-169` (`UNKNOWN_MACHINE` leaves the listing untouched), `:58-62` (`alreadyOpen` ignores `not_sold`), `:143` (checks `withdrawn`); `state/foundation-seams.ts:531` allows `withdrawn` but nothing writes it; `tools/registry/machinery.ts:1451-1575` (`sell_machine` removes the machine without checking `machineAuctions`).
- **Why it matters:** selling a listed machine directly leaves an open listing that can never settle; it consumes one of the 32 slots forever (`foundation-seams.ts:21`, invariant only bounds the array in `state/invariants-foundation.ts:637-673`). Because `alreadyOpen` ignores `not_sold`, the same machine can also be listed twice while an old failed listing persists, producing another stuck row.
- **Exact fix:** close listings whose machine is gone at settle/relist (and when a machine is sold/removed), add `withdraw_machine_auction`, and include `not_sold` in the duplicate-listing guard.
- **Regression scenarios:** positive - selling a listed machine closes its listing and frees the slot. Negative - a second `list_machine_auction` for a machine with any non-terminal listing is refused.

## NEW-03 - Relist charges the 7,500c fee for a listing whose machine no longer exists
- **Severity:** Low
- **Evidence class:** source-verified
- **Where:** `machinery-auction.ts:389-404` checks only `machine?.leased === true`; `:445-475` posts the fee when `relistCostCents` is unset.
- **Why it matters:** a `not_sold` listing whose machine was sold by another outlet can be "relisted" - the handler charges 7,500c, marks it `relisted`, and a later settle returns `UNKNOWN_MACHINE`. The fee buys nothing.
- **Exact fix:** when `machine === undefined`, return `UNKNOWN_MACHINE` and mark the listing terminal before any fee logic.
- **Regression scenarios:** positive - relisting a ghost listing charges nothing. Negative - a live `not_sold` listing still pays the fee exactly once.

## Enhancement pass summary
- MA-1: Confirmed (High) - auction basis omits haircut/wear applied by NAV and direct sale.
- MA-2: Corrected (Medium) - basis mismatch confirmed; age basis and the third quote surface added.
- MA-3: Confirmed (Medium) - reserve compares gross; tool description contradicts itself.
- MA-4: Confirmed (Low) - relist fee lands in `contractor_expense`.
- MA-5: Confirmed (Low) - gross computed twice per settle.
- MA-6: Confirmed (Low) - `sell_machine` does not echo ignored price args.
- New: NEW-01 (Medium), NEW-02 (Medium), NEW-03 (Low).
- Fix review: MA-1 valid as written (keep one valuation authority); MA-2 needs improvement (reuse the `get_auction_quote` basis including acquisition date); MA-3 valid (document gross and/or compare net); MA-4 valid; MA-5 valid; MA-6 valid and identical to 50 AC-3 - apply once, no collision with other reports.
- Counts: 5 confirmed / 1 corrected / 0 invalidated / 3 new.
