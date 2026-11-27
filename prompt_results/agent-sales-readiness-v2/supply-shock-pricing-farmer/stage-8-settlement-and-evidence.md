# Stage 8 — Settlement and evidence

REAL CASH EFFECT, but published lens evidence is a proxy..

## What works

- Rationing refunds post to `cash`/`prepaid_expenses` and resync `finance.cashCents` (`supply-shocks.ts:449-499`); input cost shocks change order cost and NAV through the ledger.
- Committed artifact: seed 3 lens `supply-shock-pricing-farmer` cash delta +13,948c, `pass: true` (`docs/reference/scripted-year-baseline.json` lensCounterfactuals).

## What is broken or missing for an AI agent

- That lens is `marketLens(...)` with `market.corn price` 560 vs 300 and `sell_spot` steps — it never rolls a shock or reads a shock record (`runner/lifecycle-drivers-environmental.ts:630-655,1061-1064`); the artifact row has no `proxy` flag.
- Seed 1 scripted year is −20,105,289c and unprofitable (`README.md:3-5`; artifact attempts[0]); no shock-led driver exists.

## How to fix

- Add a shock-led counterfactual that calls `advanceSupplyShocks`/`placeInputOrder` in both arms, assert a signed cash delta, and flag spot-price lanes `proxy: true`.

## Evidence

- Source-verified: `supply-shocks.ts:449-499`; `runner/lifecycle-drivers-environmental.ts:630-655,1061-1064,199-200,224-244`; `README.md:3-5`; committed artifact lens row.
- Source-verified: Runtime-probe limitation: full dispatcher probe not run (see verification.md).

Lens: Input-side supply shocks re-quote fuel and fertilizer while output-commodity shocks may be absent.

Persona: Seed-1 agent watching fuel/fertilizer shocks, re-quoting inputs and choosing which enterprise to sell and when; no genetics or fancy agronomy.
