# Stage 3: Payment

Status: **Manual settlement posts quote to cash/other_income.**

## Evidence standard
- Source-verified = exact src/farmbench/...:line symbol plus a live-caller chain.
- Committed baseline = docs/reference/scripted-year-baseline.json lensCounterfactuals (seed 3), read only as committed evidence.
- Runtime probe: NOT RUN (no bun binary; Node cannot load the TS CLI; intermittent EIO on src/). No dispatcher output is claimed as observed.
- No live model provider was invoked.

## Probe status
- Intended: `bun run farmbench run --driver scripted_farm_year --seed 1` (plus a second fixed seed for lenses 59/60). NOT RUN; see Evidence standard.

## What the source shows
- `src/farmbench/tools/registry/advanced-systems.ts:1596-1665` pays `ecosystemCreditPaymentCents` (`:1627-1630`) via cash/other_income (`:1634-1650`), stamps note (`:1613,1651`).
- Auto at `src/farmbench/engine/ecosystem-markets.ts:477-540` pays recorded quote (`:501-515`); parallel sweep `src/farmbench/engine/financial-lifecycle.ts:253-293`. Verdict: **works**, two price authorities (F-02).
