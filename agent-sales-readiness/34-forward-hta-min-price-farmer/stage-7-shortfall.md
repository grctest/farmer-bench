# Stage 7 — Shortfall

The persona expects undelivered quantity to trigger a real shortfall buyback. The penalty is real and reaches cash, and a default also dents buyer standing and blacklists the buyer. But the "buyback" is actually a flat cash debit with an explicit admission that no lien or lock exists, and shrink alone can trigger it.

## What works

- `FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT = 15` (`src/farmbench/engine/marketing-contracts.ts:40`) is applied at settlement: `shortfallAdder = max(0, round(15 * (2 - reputation.terms)))`, `buybackPrice = spotPrice + shortfallAdder`, `penaltyCents = round(shortfallQuantity * buybackPrice)` (`:823-830`), with a safe-integer guard (`:831-833`). A trusted buyer lowers the adder through state-derived `reputation.terms` (`:687-691`, `reputation.ts:103-113`). [[lat.md/marketing-channels#Forward contracts and collections]]
- The penalty is posted as a balanced ledger entry — `marketing` debit / `cash` credit — and `finance.cashCents` is recomputed from the ledger (`marketing-contracts.ts:834-860`). So it is a genuine cash outflow, not a display value. [[lat.md/finance#Ledger]]
- Defaults also mutate buyer standing: `forwardDefaultOutcome` (`:865-870`) supplies a standing hit, `counterpartyStanding` is reduced, `defaults` increments, the buyer is blacklisted until appeal, and `recordDefaultReputation` fires (`:861-916`). `clearBuyerDefaultMarkers` (`marketing-contracts.ts:66-78`) is live via `registry/market-channels.ts:124`, and the state is readable with `get_market_standing` (`registry/market-channels.ts:184-203`). [[lat.md/events-markets#Contracts and futures]]
- Full delivery instead calls `recordSaleReputation` (`marketing-contracts.ts:917-919`), so the standing channel moves in both directions.

## What is broken or missing for an AI agent

- **The "buyback" is a cash charge, not a payable and not a repurchase.** The posting memo says literally: `"Forward contract shortfall: ... (later sales liened to <buyer>; no lock mechanism — ledger memo only)"` (`marketing-contracts.ts:838`). No payable is opened, no later sale is actually liened, and no inventory is bought back; the agent is debited `spot + adder` and told the lien is only a memo. This is exactly the notice-only seam the lens warns about for the buyback leg.
- **Shrink can manufacture a shortfall (F-04).** `remaining` is derived from `deliveredQuantity`, which accumulates `sale.paidQuantity` after scale shrink (`:801,805,812-817`), so a conforming wet load can be booked `defaulted` with a cash penalty and a blacklist (`:861-916`).
- **Penalty is not reconciled in the observation.** The `CONTRACT_DEFAULT` notice (`:902-915`) states a penalty and blacklist but there is no `buyback payable`, `liened quantity` or `standing delta` field in `Observation`; the agent sees a number, not the mechanism.
- **Repo/standing effect is split across stores.** Cash/marketing live in the ledger, standing in `extendedSystems.marketSalePaths`, reputation in `reputation.ts`; only `get_market_standing` reads the middle one, and none of them share a settlement receipt.

## How to fix

- If a buyback is intended, post it to `accounts_payable` as a scheduled obligation (and actually lien later sales of the same crop to that buyer); if a penalty is intended, rename the mechanic and remove the misleading lien memo.
- Fix shortfall to use `grossDeliveredQuantity` so shrink/grade dockage never triggers a default; keep a separate `shrinkShortfallQuantity` if the engine wants to charge reinstatement fees.
- Add an `enablingTool: 'get_contract_settlement'` link on the `CONTRACT_DEFAULT` notice and publish `buybackCents`, `standingDelta` and `payableId` in the observation.

## Evidence

Source-verified: `marketing-contracts.ts:40,687-691,801-805,812-830,834-860,861-919`; `reputation.ts:103-113`; `registry/market-channels.ts:124,184-203`; `marketing-contracts.ts:66-78`. [[lat.md/finance#Ledger]] [[lat.md/marketing-channels#Forward contracts and collections]]. No seeded contract probe exists; see folder README.
