# Stage 5 - Release and settlement

- Status: **works**.
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `lender.ts#recordLienRelease` (787), `#hasLienPayoff` (682), `#recordLienPayoff` (690), `#hasLienRelease` (807), `src/farmbench/engine/scoring.ts#computeNav`, `#collectRawSums`.

## What works

- A release requires an existing pledge and a posted payoff artifact (`recordLienRelease` throws otherwise), and is idempotent.
- After release the guard permits the sale, exactly one sale settles cash and debits the lot, and `deriveCollateralFunds` drops the collateral value so the borrowing base falls accordingly.
- NAV is lien-agnostic: a pledged lot keeps its inventory value in both bases (no double count, no phantom increase from pledging), and the collateral value only raises operating-line headroom at the advance rate.

## What is broken

No settlement defect.

## Fix

None.
