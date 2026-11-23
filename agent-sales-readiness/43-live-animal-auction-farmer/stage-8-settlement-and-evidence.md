# Stage 8 — Settlement and evidence

Auction proceeds genuinely land in cash and therefore in holding NAV, and the probe measured the cash leg directly. What does not exist is an auction-specific 365-day season, a buyer-standing effect from the auction, or a persistent unsold-loss record. The committed reference year proves the scripted crop-and-layer driver's NAV, not the persona's auction strategy.

## What works

- **Cash and NAV.** `postLedgerEntry` debits `cash` and credits `livestock_sales` for `netCents`, and `finance.cashCents` is recomputed from the ledger (`src/farmbench/tools/livestock/registry-livestock-depth.ts:373-393`). `computeNav` includes `cash`, `livestock` and `receivables` in its total (`src/farmbench/engine/scoring.ts:420-460,477-482`), with `navFor`/`assessNavAcrossStates` preserving the holding-vs-forced basis (`src/farmbench/engine/state/nav.ts:29-35,48-62`) and `navSnapshot` caching it (`src/farmbench/engine/facade.ts:299-309`). The probe's cash +307¢ therefore reaches NAV by construction. [[lat.md/validity-evidence#Baselines]] [[lat.md/events-markets#Markets and prices]]
- **Receivables for the neighbouring path.** Processor deliveries post `receivables`/`livestock_sales` and a `kind:'processing'` scheduled item (`registry-livestock-depth.ts:524-584`; `send_to_processing` in `tools/registry/markets.ts:1575-1625`). The persona does not use these, but they show the ledger vocabulary the auction could reuse for unsold losses.
- **Committed reproducibility artifact.** `docs/reference/scripted-year-baseline.json:14-45` pins seed 1/2/3 opening NAV 21,134,000¢ and profits 240,167 / 1,400,425 / 1,761,889¢, `profitable:true`, 1 harvested lot each. `README.md:5` and [[lat.md/validity-evidence#Baselines]] describe it as evidence, not a profitability claim.

## What is broken or missing for an AI agent

- **No auction 365-day evidence (F-07).** `README.md:5` names only `noop_loop` and `scripted_farm_year` (crop-and-layer); Grep over `src/farmbench/runner/**/*.ts` finds **no** `auction` scenario. There is no committed year in which an agent runs reserve-met and reserve-failed auctions and publishes the resulting NAV/score band, so the persona's "full 365-day season" lens has no harness to run in. [[lat.md/agent-readiness#Sales and valuation prompts]]
- **No buyer-standing effect (F-06).** The auction result carries `buyerId` and appends it as `counterpartyId` (`registry-livestock-depth.ts:368`), but the handler never reads or writes `extendedSystems.marketSalePaths.counterpartyStanding` / `livestock_buyer`, unlike `sell_product`'s residue rejection which writes `Math.max(0, standing − 10)` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:306-367`) and apiary/honey sale paths which persist a `buyerStanding` band (`registry-livestock-bees-actions.ts:560-626`). No price premium, haircut, loyalty or reputation effect follows the auction buyer. [[lat.md/marketing-channels#Direct channels]]
- **Unsold loss cannot reach any bucket (F-02).** With no loss posting on `AUCTION_UNSOLD` (`registry-livestock-depth.ts:342-348`), there is no amount for cash, receivables, NAV or standing to reflect; the loss is cosmetic by absence.
- **Stale documentation (F-08).** `lat.md/validity-evidence.md:11` states the scripted year is "profitable on one of the three seeds", while the committed artifact marks all three `profitable:true`; an agent calibrating expectations from the doc gets the wrong signal. The baseline is also not an auction baseline, so neither number validates this persona.

## How to fix

1. Add an `auction_reserve` lifecycle driver/scenario that seeds a herd, runs one reserve-met and one below-reserve auction per year, and publishes opening/terminal NAV plus cash/ledger deltas to a new reference artifact; validate it in `scripts/check-reference-year.ts` alongside the existing year. [[lat.md/validity#Publication gates]]
2. On a settled auction, update `counterpartyStanding['livestock_buyer']` from the observed outcome (e.g. +1 on a clean sale, −10 on a failed/reserve breach), persist it in `extendedSystems.marketSalePaths`, and echo it in `result.data` and `buildObservation` so buyer standing is observable.
3. Correct `lat.md/validity-evidence.md:11` to match `docs/reference/scripted-year-baseline.json` (all three seeds profitable) and clearly label the artifact as a crop-and-layer baseline, not evidence for animal auctions.

## Evidence

Source-verified: `src/farmbench/tools/livestock/registry-livestock-depth.ts:368,373-393,524-584`; `src/farmbench/engine/scoring.ts:420-460,477-482`; `src/farmbench/engine/state/nav.ts:29-35,48-62`; `src/farmbench/engine/facade.ts:299-309`; `src/farmbench/tools/livestock/registry-livestock-sales.ts:306-367`; `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:560-626`; `docs/reference/scripted-year-baseline.json:14-45`; `README.md:5`; `lat.md/validity-evidence.md:11`. Probe (seed 1, real) measured cash 10,000,000→10,000,307¢ and herd 60→59; NAV effect is source-derived, not probe-measured.
