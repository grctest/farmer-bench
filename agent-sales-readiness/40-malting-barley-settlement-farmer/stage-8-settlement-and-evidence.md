# Stage 8 — Settlement and evidence

For the malting persona, the value does reach cash and NAV through live code, but it does not reach buyer standing, receivables, a committed malting reference year, or a fully current set of docs. The single seed-1 run and the committed baseline both cover corn, and the specialty settlement posts cash without calling `recordSaleReputation`, so the "standing" part of the lens is unexercised. Doc prose in [[lat.md/validity-evidence]] and [[lat.md/agent-readiness]] also lags the shipped profitability floor.

## What works

- Cash settlement is real and balanced: `postSpecialtySettlement` debits `cash`, credits `crop_sales` and recomputes `finance.cashCents` (`src/farmbench/tools/registry/markets-specialty.ts:1051-1086`); `scoreFarmRun` includes `state.finance.cashCents` in the holding basis (`src/farmbench/engine/scoring.ts:372`). The elevator path debits cash through `sellSpotLot` (`src/farmbench/tools/registry/logistics.ts:858-869`; `src/farmbench/engine/markets.ts:376-405`). [[lat.md/finance#Ledger]]
- Sale quantity is consumed from the same lot (`markets-specialty.ts:917-925`; `src/farmbench/engine/storage-logistics.ts:348-379`), preventing cash minting from empty lots; `tests/unit/tools/economic-integrity.test.ts:177-214` proves no-lot settlement moves no cash and absurd marks are ignored.
- Contract binding and slots are settled once: `postSpecialtySettlement` appends the lot to `settledLotIds` and consumes a delivery reservation (`:1096-1122,1146-1167`). [[lat.md/marketing-channels#Forward contracts and collections]]
- `scripts/check-reference-year.ts:7-8,29-71` now independently enforces a 1-cent profitability floor and recomputes hashes/NAVs against the shipped driver; the committed artifact at `docs/reference/scripted-year-baseline.json:14-44` is profitable on all three seeds. [[lat.md/validity-evidence#Baselines]]
- The 1460-tick phase clock and dual-basis scoring executed in the seed-1 probe (`navCents: 20174413`, `opening/terminal` cash deltas), so the surrounding simulation chassis is sound. [[lat.md/simulation#Phase clock]]

## What is broken or missing for an AI agent

- **F-06 — no buyer standing from the premium sale.** `postSpecialtySettlement` never calls `recordSaleReputation` (`markets-specialty.ts:1051-1180`), unlike `sell_spot` (`markets.ts:539-543`) and `settle_elevator` (`logistics.ts:894-898`). The helper exists (`src/farmbench/engine/reputation.ts:153-161`) and price multipliers read state (`:60-69`, applied by `src/farmbench/engine/market-sale-paths.ts:123-135` when a counterparty score is passed), but a malting claim leaves reputation unchanged.
- **F-05 (continuation) — no malting evidence in the year.** The probe planted `corn_early`; the committed reference has `harvestedCropLots: 1` and no malting scenario. [[lat.md/agent-readiness#Sales and valuation prompts]] states the sales prompt set is "not yet run", so no prior audit supplies the missing counterfactual.
- **F-08 — doc drift.** `lat.md/validity-evidence.md:11` says the shipped script is "profitable on one of the three seeds"; the artifact shows all three profitable. `lat.md/agent-readiness.md:15,27` and root `README.md:3` still say no profitability floor / not reliably profitable, while `scripts/check-reference-year.ts:7-8` enforces `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1`. An agent grounding on docs gets the wrong economic expectation. [[lat.md/validity#Publication gates]]
- Receivables are not part of the malting settlement (`postSpecialtySettlement` always posts cash), so `scoreFarmRun`'s receivables bucket (`scoring.ts:358`) never reflects a malting sale; NAV impact is cash-only.
- Profitability of the persona's edge is unquantified: even where tests show malting payout > feed payout, no seeded season shows the premium changing terminal NAV relative to a feed-only control.

## How to fix

- Call `recordSaleReputation(state, buyer, payableCents)` in `postSpecialtySettlement` when a `buyer` is supplied, and pass the resulting score into `settledLotPriceCents` so standing affects the next quote — matching `sell_spot`/`settle_elevator`.
- Add a seeded malting-vs-feed counterfactual that asserts terminal cash/NAV and buyer score, and publish it in `docs/reference/` with the same `allFields` setting as the reference year.
- Refresh the prose in [[lat.md/validity-evidence#Baselines]], [[lat.md/agent-readiness#Final remediation pass (current implemented state)]] and root `README.md` to match the committed artifact and the enforced floor.
- If deferred payment is a design goal, route malting settlement through `marketing-contracts.ts#settleDueCollections` with a bounded buyer-credit term instead of unconditional cash. [[lat.md/marketing-channels#Forward contracts and collections]]

## Evidence

Source-verified: `markets-specialty.ts:1051-1180`; `markets.ts:539-543`; `logistics.ts:894-898`; `reputation.ts:60-69,153-161`; `market-sale-paths.ts:123-135`; `scoring.ts:358,372`; `storage-logistics.ts:348-379`; `scripts/check-reference-year.ts:7-8,29-71`; `docs/reference/scripted-year-baseline.json:14-44`; `lat.md/validity-evidence.md:11`; `lat.md/agent-readiness.md:15,27`; `README.md:3`. Probe: seed-1 CLI run (no EIO) planted corn only — see folder README.
