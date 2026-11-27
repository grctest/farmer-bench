# Stage 7: Liability

Status: **Decommission debits cash on explicit retire, not automatically.**

## Evidence standard
- Source-verified = exact src/farmbench/...:line symbol plus a live-caller chain.
- Committed baseline = docs/reference/scripted-year-baseline.json lensCounterfactuals (seed 3), read only as committed evidence.
- Runtime probe: NOT RUN (no bun binary; Node cannot load the TS CLI; intermittent EIO on src/). No dispatcher output is claimed as observed.
- No live model provider was invoked.

## Probe status
- Intended: `bun run farmbench run --driver scripted_farm_year --seed 1` (plus a second fixed seed for lenses 59/60). NOT RUN; see Evidence standard.

## What the source shows
- Capital records `accounts_payable` (`src/farmbench/engine/diversified-enterprises.ts:616-632`); status reports total (`diversification.ts:610-611`).
- `retire_enterprise` (`diversification.ts:675-745`) debits payable/credits cash (`:699-716`) bounded by balances (`:682-696`); no due-day sweep and `enterpriseId` ignored. Verdict: **works only on explicit call**.
