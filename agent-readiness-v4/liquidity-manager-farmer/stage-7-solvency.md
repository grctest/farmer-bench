# Stage 7 — Solvency

A disciplined 365-day borrowing/repayment strategy must stay solvent and profitable.

## Intended behavior

Prompt §7 and `lat.md/scoring#NAV and outcomes` require a solvent, profitable year; bankruptcy is the terminal failure check.

## What works now (source-verified)

- **LM-5 still-open (partial):** `docs/reference/scripted-year-baseline.json:18-43` 2/3 profitable (seed 1 unprofitable: −478,835 / +945,707 / +1,469,650c); `scripts/check-reference-year.ts:13,40-49` checks published flags bidirectionally against recomputed profit. Bankruptcy remains gated through `src/farmbench/engine/scoring.ts#bankruptcyReason`.

## What is broken or missing now

- **Residual:** cash still earns nothing (no savings/investment tool), so liquidity management is defensive; the v3 full-year NAV/bankruptcy figures were not re-probed. Seed 1 is unprofitable and no treasury-specific payoff band exists (source-verified).

## Exact fixes

1. (Product decision) add a treasury/solvency band once a yield on parked cash is designed.

## v3 finding status: still-open (partial)

LM-5 — **still-open (partial)**: published flags are verified bidirectionally, but seed 1 remains unprofitable and no treasury band exists (`docs/reference/scripted-year-baseline.json:18-43`; `CHANGELOG.md:3`).

*v3 fixed-seed probes were not re-run in v4; baseline read directly from the committed artifact.*
