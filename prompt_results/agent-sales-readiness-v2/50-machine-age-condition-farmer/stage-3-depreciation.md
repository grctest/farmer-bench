# Stage 3 - Depreciation

**Question:** `AUCTION_AGE_DEPRECIATION_PER_YEAR` - does age actually reduce realized price at settlement?

**Status: works at auction; it is not the constant that governs the direct-sale outlet.**

## What the docs promise

`lat.md/machinery-labor.md#Acquisition and auctions` says auction outcomes depend on `machineAgeYears` and that `auctionRealisedGrossCents` decides the sale. `lat.md/scoring.md#Single-authority valuation adjustments` notes the machinery NAV-versus-sale split is known and reported.

## What the code does (live chain)

- `src/farmbench/engine/machinery.ts#AUCTION_AGE_DEPRECIATION_PER_YEAR = 0.04` (`machinery.ts:1835`), floored by `AUCTION_MIN_AGE_FACTOR = 0.4` (`machinery.ts:1837`).
- `auctionRealisedGrossCents` (`machinery.ts:1954-2010`): `ageFactor = max(0.4, 1 - ageYears*0.04)` and the gross is `book * conditionFactor * hoursFactor * ageFactor * (1 + noisePct)`.
- Settled by `src/farmbench/tools/registry/machinery-auction.ts#settle_machine_auction` line 214; previewed by `get_auction_quote` (`quotes.ts:559`) and the observation (`observe-views.ts:1509`); `auctionHammerWithReserve` (`machinery.ts:2033-2050`) adds the reserve gate.
- The direct `sell_machine` outlet does **not** call this curve: it uses `machineSaleQuoteCents` -> `realisticResaleValueCents` -> `appraisalResaleCents`, whose aging term is `min(0.4, ageYears*0.05)` (`src/farmbench/engine/transaction-friction.ts:133-135`), plus a 25% used-sale haircut.

## What works

- Age is a real multiplier on the auction hammer, with a floor so a very old machine cannot go to zero from age alone. A 3-year machine loses 12% at auction.
- The same derived gross gates the reserve (`auctionMeetsReserve`) and prices settlement, so the reserve cannot be compared to a different number than the hammer.

## What is broken or missing for an AI agent

1. **The named constant is not the sale authority.** The primary direct-sale tool uses a different age curve (5%/yr, capped at 0.4) and a 25% haircut, so `AUCTION_AGE_DEPRECIATION_PER_YEAR` only describes the auction channel. An agent reading the docs cannot infer the direct-sale quote.
2. **The observation preview understates the hammer for bought machines.** It passes `machineBookValueCents` instead of `fullConditionValueCents` and omits acquisition dates (`observe-views.ts:1507-1518`), so the displayed age factor can differ from settlement.
3. **Age is zero for the first 364 days of a purchased machine's life** when an acquisition stamp exists, and hours-based otherwise; within one season the 4%/yr term barely moves. The mechanic is real but season-inert for new kit.

## Fixes

- Publish one age-depreciation table shared by auction and direct sale (or explicitly label the direct sale as a dealer-wholesale channel with its own curve) in `src/farmbench/engine/machinery.ts`.
- Make the observation auction preview call the same `auctionHammerWithReserve` input builder as `get_auction_quote` (`src/farmbench/tools/registry/quotes.ts:558-574`).
- Add a machinery valuation band to the calibration registry so the 4%/yr and 1,000 h/yr assumptions are measured rather than provisional.

## Evidence

| Claim | Evidence |
|---|---|
| Age reduces hammer | source-verified: `machinery.ts:1987-1991` -> `machinery-auction.ts:214` |
| Direct sale uses another curve | source-verified: `machinery.ts:1905-1910` -> `580-595`; `transaction-friction.ts:133-135` |
| Preview basis differs | source-verified: `observe-views.ts:1507-1518` |
