# Stage 5 — Sealed-bid clearing

**Question.** Is the winning bid posted to cash and lease/parcel state changed? **Verdict: WORKS; cash direction is an outflow for purchases.**

**Evidence legend.** `[SV]` = source-verified by direct read of the cited file/symbol and its live-caller chain. `[RP]` = fixed-seed `--seed 1` dispatcher probe — **not executed** in this audit. No live model provider was invoked.

**Verification boundary.** `bun` is not on PATH and `node_modules/.bin` plus several CLI modules return injected `Input/output error` in this environment, so no runtime season probe was run. Every finding is backed by a file/symbol pair plus its live-caller chain; no probe result is claimed.

- `[SV]` `settleLeaseAuction` (`lease-engine.ts:809-870`) returns `won`, `reason`, `clearingBidCentsPerAcre`, `topNeighbourId/Bid` and full `bids`; it compares agent bid to reserve (`:837-847`) and top neighbour bid (`:849-863`).
- `[SV]` Rent/renewal win: `createLeaseAgreement` and a leased parcel plus field are added (`land-auctions.ts:429-460`); no immediate cash leg at clearing.
- `[SV]` Sale win: `parcelClosingCostsCents(priceCents)` and `totalCents = price + closing` (`:489-491`), cash check (`:492-500`), then a `land` debit / `cash` credit ledger (`:511-523`), owned parcel with catalog market value and a new field (`:524-556`).

No no-op defect. Note the agent **pays** cash to buy land; this is not sale revenue.
