# Stage 5: Seed path

Status: **Seed is buy-only; deposit is cost-only.**

## Evidence standard
- Source-verified = exact src/farmbench/...:line symbol plus a live-caller chain.
- Committed baseline = docs/reference/scripted-year-baseline.json lensCounterfactuals (seed 3), read only as committed evidence.
- Runtime probe: NOT RUN (no bun binary; Node cannot load the TS CLI; intermittent EIO on src/). No dispatcher output is claimed as observed. For lenses 59/60 the required second-seed run was also not possible.
- No live model provider was invoked.

## Probe status
- Intended: `bun run farmbench run --driver scripted_farm_year --seed 1` (and a second fixed seed for this lens). NOT RUN; see Evidence standard.

## What the source shows
- `seedOrderDepositCents` (`src/farmbench/engine/input-market.ts:296-303`) is a 10% deposit for category seed, charged in the order total at `:938`; `isSeedProductId` (`:453-459`).
- `byproductSaleGate` (`src/farmbench/engine/diversified-enterprises.ts:299-322`) refuses seed at all owned sale paths with `NOT_SELLABLE` and enabling tool `order_input`. Verdict: **works** — no seed revenue path.
