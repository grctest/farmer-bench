# Findings and fixes — cull cow sale

Verdict **READY**: the cull price curve, gate and transport pricing are all authoritative on a live, counterparty-free sale. Remaining items are disclosure and consistency nits.

## F1 [Low] Quote and sale duplicate the cull computation

- **Where:** `src/farmbench/tools/livestock/registry-livestock.ts#cullQuoteForHerd` (`:2575-2610`) and
  the sale path (`:2741-2790`).
- **Why:** both call `cullClassForHerd` + `cullPriceCurve`, so the published quote can drift from the settled price.
- **Fix:** have the sale consume `cullQuoteForHerd` and apply only the caller-discount clamp.
- **Evidence:** source-verified.

## F2 [Low] Live-head sale does not refuse critical transport welfare

- **Where:** `src/farmbench/engine/livestock-welfare.ts#transportWelfare`; sale
  `registry-livestock.ts:2890-2912` versus the processor refusal.
- **Why:** a poor transport condition only lowers the multiplier and can kill animals; the processing path refuses below the floor.
- **Fix:** apply the same transport floor on the live-head sale.
- **Evidence:** source-verified.

## F3 [Low] Yardage is in the fee schedule but not charged on the live-head sale

- **Where:** `registry-livestock.ts:2795-2905`.
- **Why:** commission is applied, yardage from `auctionFeeSchedule` is not, while the auction tool applies both.
- **Fix:** reconcile the fee legs or document the difference.
- **Evidence:** source-verified.

## F4 [Low] Gate refusal lacks enabling tools

- **Where:** `registry-livestock.ts:1649-1670`.
- **Why:** withdrawal/quarantine/standstill codes are returned without a next tool, so the agent must guess.
- **Fix:** include enabling tools and per-animal clean selection.
- **Evidence:** source-verified.

## F5 [Low] No per-animal cull quote before sale

- **Where:** `cullQuoteForHerd` (read-only) vs observation.
- **Why:** the agent cannot compare individual animals without selling.
- **Fix:** expose the quote per `animalIds` in the herd readout.
- **Evidence:** source-verified.

## Verified working

- **source-verified** `defaultCullPriceCentsPerHead` and `cullPriceCurve` are live and authoritative in the sale.
- **source-verified** Caller price marks are ignored; caller class/lateness can only worsen the state-derived class.
- **source-verified** The sale gate blocks withdrawal, quarantine, standstill, dead animals and unknown ids before any cash.
- **source-verified** `transportWelfare` changes the payout and removes mortality head, and a violation is recorded.
- **source-verified** The sale posts balanced cash/livestock-sales/book-value entries, removes herd head/value and updates buyer standing.
