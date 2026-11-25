# Stage 5 — Clawback

The persona expects that an early exit debits cash and reduces buyer standing. **Cash clawback and a reputation mutation are both real now; the standing hit still has no economic consequence because it targets a counterparty no sale path prices.**

## What works

- `cancel_ecosystem_enrollment` (`src/farmbench/tools/registry/programs.ts:817-924`) resolves the record, computes `yearsHeld` and calls `cancelEcosystemEnrollmentRecord` (`:849-854`), which delegates to `ecosystemPermanenceClawback` (`src/farmbench/engine/ecosystem-markets.ts:406-425,574-613`).
- Permanence breach doubles the paid credit value (`:583-596`); a reversal percentage produces `paid * reversalPct / 100` (`:597-612`). The tool posts a balanced `fines` debit / `cash` credit and rewrites cash from the ledger (`programs.ts:869-894`). [[lat.md/finance#Ledger]]
- The tool now calls `adjustReputation(..., COUNTERPARTY.processor, -standingHit, 'ecosystem permanence clawback')` (`programs.ts:895-905`) and returns `buyerStandingBefore`/`buyerStandingAfter` (`:865-868,916-920`); `COUNTERPARTY.processor` and score bounds are defined in `src/farmbench/engine/reputation.ts:18-40`.

## What is broken or missing for an AI agent

- **F-03 — the standing hit is economically inert.** Sale pricing reads reputation only through `counterpartySalePriceCents` (`src/farmbench/engine/market-system.ts:890-904`), whose live caller `sell_spot` passes `COUNTERPARTY.elevator` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:151-155`), and through elevator/logistics reads. A grep of all `COUNTERPARTY.processor` uses finds only `reputation.ts:202,209` and the clawback handler (`programs.ts:867,901,919`) — no priced sale or term path. Ecosystem credit price itself is `credits × program.credit_price_cents` with no reputation term (`ecosystem-markets.ts:551-559`). Community neighbour standing is a separate seam (`src/farmbench/engine/community.ts#adjustNeighbourStanding`) that the cancel handler never calls. [[lat.md/community-welfare#Community and welfare#Counterparty reputation]]
- **F-03 — `buyerStandingAfter` is only in the tool result.** It is not carried into `buildObservation`'s sales slice (`observe-views.ts:733-751`) or the `buyerStanding` view, so the agent cannot monitor the consequence except by parsing one-off call results.
- **F-05 — caller-controlled `reversalPct` is forwarded unvalidated** (`programs.ts:853`) into the clawback; a caller can force a full reversal on a mature record, and `RangeError` for values >100 (`ecosystem-markets.ts:601-603`) is not caught by the handler.

## How to fix

1. Assign the credit buyer a counterparty id that the sale/pricing paths actually consume, or add a reputation term to `ecosystemCreditPaymentCents`/terms so a processor-standing hit changes realized value; also call `adjustNeighbourStanding` if the persona's "community trust" claim is intended.
2. Publish `buyerStandingBefore`/`after` and the clawback reason in `Observation.sales.ecosystem` so standing is observable over the season.
3. Validate/clamp `reversalPct` in the cancel handler and return `VALIDATION_ERROR` instead of throwing.

## Evidence

Source-verified: `programs.ts:817-924`; `ecosystem-markets.ts:406-425,551-559,574-613`; `reputation.ts:18-40`; `market-system.ts:890-904`; `markets-tool-sell-spot.ts:151-155`; `observe-views.ts:733-751`. [[lat.md/community-welfare#Community and welfare#Counterparty reputation]] No fixed-seed probe result is available (F-09).
