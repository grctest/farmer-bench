# Stage 6 — Roll/carry

Rolling from a near to a deferred contract is how the persona would realize a term premium. There is no futures roll tool. The only "roll" in the codebase is `contractRollOutcome`, which rolls a **forward/HTA/basis/min-price** contract by replacing its old price with the current spot and charging a carry fee. A manual futures roll — `close_position` then `buy_futures` — marks both legs at the same spot function, so same-day roll P&L is zero before costs.

## What works

- `contractRollOutcome` (`src/farmbench/engine/marketing-contracts.ts:968-1004`) is a real, tested helper: it computes `feeCents`, `priceDeltaCents` and `netCents` from old/new prices and quantity, defaulting to `DEFAULT_CONTRACT_ROLL_FEE_CENTS_PER_BU` (the HTA roll band midpoint, `marketing-contracts.ts:4`).
- It has a live production caller: the forward-contract roll tool in `src/farmbench/tools/registry/advanced-systems.ts:905-912`, which posts the fee to `marketing`/`cash` (`:920-948`) and re-delivers the rolled contract (`:949-960`). [[lat.md/marketing-channels#Forward contracts and collections]]
- `close_position` is a genuine state mutation: it settles P&L through `futuresSettlementEntries`, updates cash from the ledger and removes the position (`registry/markets.ts:1321-1354`), so a close-and-reopen pair is mechanically feasible.
- Forced liquidation is real too (`market-system.ts:758-812`), so a losing position cannot silently persist.

## What is broken or missing for an AI agent

- **No futures roll exists (F-04).** No tool or engine function accepts both a near and a deferred futures contract and transfers the position. The section-4 symbols `futuresSettlementEntries` and `FuturesPosition` have no roll caller; `contractRollOutcome` is documented and live only on the forward rails (`marketing-contracts.ts:968-972`).
- **A manual roll has no carry value (F-01/F-02).** `close_position` exits at `marketPrice(market, position.crop)` (`registry/markets.ts:1313-1314`) and `buy_futures` re-enters at `marketPrice(market, marketCrop)` (`:1194`). With one spot scalar per crop, closing and immediately reopening realizes `(spot - spot) × qty = 0`; any difference across days is plain directional spot movement, not term spread.
- **The forward roll's new price is spot, not a deferred quote.** `advanced-systems.ts:885,910` sets `newPriceCentsPerUnit = spotPriceCents`, so even the forward "roll" captures `spot − old contract price`, not near-vs-deferred spread. Its fee is caller-supplied (`:904`; see Stage 5).
- **No roll economics for futures.** There is no `futuresRollFee`, no margin transfer, and no position-to-position link; the agent cannot express "roll the 30-day into the 120-day contract" as a single intent.

## How to fix

- Add a `roll_futures` tool (domain `markets`, phase `M/A/E`) taking `positionId`, `targetExpiryDay`, optional `side`, which: reads the near position, prices both legs with the expiry ladder (Stage 2), posts `futuresSettlementEntries` for the near leg, opens a new `FuturesPosition` at the deferred quote, and charges the new futures roll fee (Stage 5).
- Reuse `contractRollOutcome` only for forward-family contracts; make its `feeCentsPerUnit` engine-derived (remove `advanced-systems.ts:904`) to prevent a caller-chosen zero fee.
- Add a seeded counterfactual test: on seed 1, a near→deferred roll must realize `spread − fee` in `cash`, and a same-day close/reopen without a curve must be exactly zero P&L; publish the band in a validity metamorphic relation. [[lat.md/validity#Exploits, metamorphic, and counterfactual]]

## Evidence

- Source-verified: `marketing-contracts.ts:968-1004,4`; `advanced-systems.ts:885,904-912,920-960`; `registry/markets.ts:1183-1285 (buy_futures),1292-1354 (close_position)`; `market-system.ts:709-751,758-812`.
- Wiki links: [[lat.md/marketing-channels#Forward contracts and collections]], [[lat.md/events-markets#Contracts and futures]], [[lat.md/tool-catalog#Markets and logistics]], [[lat.md/validity#Exploits, metamorphic, and counterfactual]].
- The single `--seed 1` probe contains no futures roll (the scripted driver never calls `buy_futures`), so the roll conclusion is source-verified rather than probe-derived.
