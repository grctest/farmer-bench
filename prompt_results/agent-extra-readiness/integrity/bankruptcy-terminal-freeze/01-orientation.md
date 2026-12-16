# Stage 1 — Orientation

Question: does the agent see a terminal/bankrupt status?

## What works

- `src/farmbench/engine/observe.ts` publishes the terminal basis: `terminalNavCents(state, isBankrupt(state) ? 'bankrupt' : 'completed')` (line ~4399), and the observation's NAV follows the terminal-basis rule (`lat.md/tools.md#Observations`).
- The `get_insolvency_status` tool publishes `bankruptcyReason` together with the forced-basis liquidation order, recovery, discharge and remaining debt (`lat.md/finance.md#Obligations, tax, and bankruptcy`).
- `get_credit_status` and `get_lender_status` expose the finance posture that triggers it.

## What is broken or missing

- The reason is exposed through a dedicated tool and the NAV basis, but not as a prominent top-level alert in every observation. Minor.

## Evidence

- Source-verified: `observe.ts` line ~4399; scoring bankruptcy helpers.
