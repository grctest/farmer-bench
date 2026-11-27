# Stage 6 — Lot value cap

Intent: `settledLotPriceCents` must treat booked lot value as a cost basis that can only reduce, never exceed, the graded engine quote (`lat.md/enterprise-economics#Chains and sale paths`).

**Probe:** `bun src/farmbench/cli.ts run --seed 1`, five attempts, seed 1. **Observed ledger delta:** none observable (injected `EIO`). Source-verified below.

**Source symbols inspected:** `settledLotPriceCents` (`engine/market-sale-paths.ts:205-290`), `qualityAdjustedPriceCents` (`:158-166`), `reputationPriceMultiplier` (`engine/reputation.ts`), 8 production call sites listed in the caller map (`markets.ts:763`; `market-channels.ts:933`; `markets-specialty.ts:1299`; `markets-tool-sell-spot.ts:522`; `logistics.ts:1627`; `animal-enterprises.ts:1027`; `lease-engine.ts:145`).

- A non-positive/zero graded quote returns `priceCentsPerUnit: 0` before any booked value or counterparty floor is considered (`:221-229`).
- When a booked value exists, the payable price is `applyCounterpartyTerms(max(1, min(settledValuePerUnit, gradeAdjustedMarketPriceCents)))` (`:270-281`) — explicitly the lower of book and graded quote. Booked value is reported as `settledValueCentsPerUnit` for gain/loss accounting but never lifts cash.
- Counterparty terms are applied after the grade floor (`:230-244`), so standing cannot defeat the haircut cap; a delivery-miss penalty subtracts per unit.

**Verdict:** `works` — hard cap enforced in the single canonical helper; no duplicate price path found.

**Findings:** none functional.
