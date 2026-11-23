# Stage 3 — Bids

`auctionBidsFromPrice` is not advisory: the live auction tool consumes it to build three deterministic sealed bids from the `livestock` RNG stream, and the winning bid is the base of the cash actually posted. The one defect is governance of the spread argument: it is reported to the agent as ignored while still being applied (clamped), so the result's explanation is false.

## What works

- Real caller chain: `manageLivestockDepth action=auction` computes `draws` with `uniform(seed, 'livestock', day, rngPhaseCoordinate(...), index)` for indices 0–2 (`src/farmbench/tools/livestock/registry-livestock-depth.ts:284-298`) and passes them to `auctionBidsFromPrice(...)` at `:330-335`. Other callers are tests only (`tests/unit/engine/e2-husbandry-followups.test.ts:528`, `livestock-market-depth.test.ts:35,64`, `livestock-depth-e.test.ts:345`), so the production caller is unambiguous. [[lat.md/livestock-systems#Movement, processing, and reportables]]
- The bid ladder is deterministic and bounded: default bidders `['buyer-a','buyer-b','buyer-c']` (`livestock-processing.ts#auctionBidsFromPrice:383-391`), `spread = (draw - 0.5) * spreadFraction`, price `max(0, round(base × (1 + spread)))` (`:396-405`). With `spreadFraction ≤ 0.16` the ladder lies in `[0.92×base, 1.08×base]`. [[lat.md/simulation#Determinism]]
- Winner selection is order-independent and deterministic: highest price, ties broken by bidder code units (`livestock-processing.ts#auctionSale:167-171`); `compareCodeUnits` is imported from `core/canonical.ts` (`:11`). The probe returned `buyer-b` on one draw and `buyer-a` on another, confirming the seeded ladder is really consulted.
- The reference price is engine-owned: `auctionBookValueCentsPerHead` derives it from the animal catalog product price × live weight (kg→lb) × 0.74 dressing, with a book-value fallback (`registry-livestock-depth.ts:99-120`). No caller-supplied price reaches `priceCentsPerHead`.

## What is broken or missing for an AI agent

- **`bidSpreadFraction` is honoured but mislabelled as ignored (F-03).** The ignored-argument list includes `'bidSpreadFraction'` (`registry-livestock-depth.ts:309-315`) and is echoed in `result.data.ignoredArgs` (`:407-409`), yet lines 316-324 read it with `numberArg`, clamp it to `[0, 0.16]` and pass it to `auctionBidsFromPrice` as `spreadFraction` (`:334`). **Probe proof:** seed 1, `bidSpreadFraction` omitted → `winningBidCentsPerHead:526`; same seed, `bidSpreadFraction:0` → `winningBidCentsPerHead:489` with the same herd, while `ignoredArgs` still listed `bidSpreadFraction`. The agent is told a price-affecting input had no effect.
- **No bid band is exposed before the sale.** Observation and the tool's result carry no `baseCentsPerHead`, ladder or spread; the only pre-sale animal quote is `weightClassAdvice`, which returns a class/target weight, not a price (`src/farmbench/engine/market-rhythm.ts:149-162`). The agent cannot see the `[0.92×base, 1.08×base]` band it is bidding into. [[lat.md/events-markets#Market report rhythm]]
- **Unit tests validate helper math, not the tool's spread governance.** `tests/unit/engine/livestock-market-depth.test.ts:63-82` asserts a zero spread posts a flat ladder; `tests/unit/tools/w1b-livestock-tool-fixes.test.ts:167-203` passes `bidSpreadFraction:200` (which clamps to the default 0.16) and therefore passes without detecting that a smaller in-range value is consumed. No test asserts `ignoredArgs` is truthful.

## How to fix

1. Decide one contract: either remove `'bidSpreadFraction'` from `auctionEconomicsArgs` (`registry-livestock-depth.ts:309-315`) so it is honestly reported as applied, or stop reading it at `:316-324` and always use `AUCTION_BID_SPREAD_FRACTION`. Given [[lat.md/validity#Exploits, metamorphic, and counterfactual]] favours engine-owned price formation, the latter is the safer default.
2. Return `baseCentsPerHead`, `spreadFraction`, `bidLadder` and `reserveCentsPerHead` in the auction result data (and in an `auction_quote` read from Stage 1) so the agent can verify the band and the reserve before committing.
3. Add a regression test: same seed/herd, `bidSpreadFraction:0` vs default must produce identical `netCents` if the arg is truly ignored, and `ignoredArgs` must contain only keys that were actually discarded.

## Evidence

Source-verified: `src/farmbench/engine/livestock-processing.ts:383-407` (`auctionBidsFromPrice`), `:167-171` (winner), `:11` (`compareCodeUnits`); `src/farmbench/tools/livestock/registry-livestock-depth.ts:99-120,284-341,407-409`; `tests/unit/engine/livestock-market-depth.test.ts:63-82`; `tests/unit/tools/w1b-livestock-tool-fixes.test.ts:167-203`. Seed-1 probe outcomes (real): winning bid 526¢ (default spread) vs 489¢ (`bidSpreadFraction:0`), both with `ignoredArgs` including `bidSpreadFraction`.
