# Stage 3: Margin

Status: **Margin basis posted to cash as net, not only displayed.**

## Evidence standard
- Source-verified = exact src/farmbench/...:line symbol plus a live-caller chain.
- Committed baseline = docs/reference/scripted-year-baseline.json lensCounterfactuals (seed 3), read only as committed evidence.
- Runtime probe: NOT RUN (no bun binary; Node cannot load the TS CLI; intermittent EIO on src/). No dispatcher output is claimed as observed. For lenses 59/60 the required second-seed run was also not possible.
- No live model provider was invoked.

## Probe status
- Intended: `bun run farmbench run --driver scripted_farm_year --seed 1` (and a second fixed seed for this lens). NOT RUN; see Evidence standard.

## What the source shows
- `customWorkMarginCents` (`src/farmbench/engine/ancillary-income.ts:135-146`) called at `src/farmbench/tools/registry/finance.ts:2198-2205`; `netCents = margin - liability` (`:2206`).
- Ledger posts cash debit/credit, cost accounts and `custom_work` credit (`:2229-2307`); `finance.cashCents` recomputed (`:2308-2314`). Verdict: **works**.
