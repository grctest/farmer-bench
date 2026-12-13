# Stage 8 - Settlement and evidence

**Question:** does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## What works (source-verified)

- **Cash and receivables:** when a marker exists, the deferred payment posts cash and writes off the haircut against receivables (`src/farmbench/engine/marketing-contracts.ts:853-921`); the appeal posts its fee (`src/farmbench/tools/registry/market-channels.ts:338-354`).
- **NAV:** cash and receivables feed `computeNav` (`src/farmbench/engine/scoring.ts:1063-1069`), so both postings move NAV.
- **Standing:** the default lowers and the appeal raises `counterpartyStanding` and reputation, both persisted and priced (`marketing-contracts.ts:950-1018`; `market-channels.ts:355-419`; `src/farmbench/engine/buyer-standing.ts:104-155`).

## What is broken or missing for an agent

### Q35-07 - No 365-day evidence and no reachable end-to-end path

- The checked-in 365-day reference baseline (`docs/reference/scripted-year-baseline.json`, `scenarioSeed: 1`) has no default-and-appeal scenario, and no mechanic scenario covers it.
- The only evidence is unit tests that inject a marker by hand (`tests/unit/engine/p0-contracts-integrity.test.ts:170-296`; `tests/unit/engine/markets-lien-buyer-default.test.ts:200-273`), and this batch forbids running them.
- Because no production writer exists (Q35-01), a real 365-day run cannot show the mechanic at all. It is not "cosmetic" in the sense of posting nothing - it is unreachable. Runtime is **not re-probed**.

## What a fixed-seed probe would have to show (not run here)

1. A buyer-nonpayment event happens from a real action (not an injected marker).
2. The deferred payment posts exactly receivable − 50% and the buyer is blacklisted.
3. A later collection attempt recovers exactly the published recovery share (0 today) after the published delay.
4. An appeal without corroborating evidence returns `APPEAL_DENIED` with no cash change.
5. An appeal with evidence returns `OK`, charges one fee, clears the marker and blacklist, and restores the documented standing/reputation.
6. A second appeal on the same buyer is refused.

## How to fix

- Implement buyer nonpayment or remove the surface (Q35-01).
- Make the delay real or delete it (Q35-02).
- Use or remove the review draw (Q35-03).
- Give the band blacklist an appeal or document the distinction (Q35-04).
- Separate seller-shortfall counters from buyer-default counters (Q35-05).
- Publish the appeal fee as a named constant/band (Q35-06).

## Evidence

- Source symbols: `settleDueForwardContracts`, `appeal_contract_default`, `computeNav`.
- Checked-in artifact: `docs/reference/scripted-year-baseline.json` (`scenarioSeed: 1`, 365 days). Not re-generated.
- No dispatcher probe, test suite or live model provider was run (batch rules).
