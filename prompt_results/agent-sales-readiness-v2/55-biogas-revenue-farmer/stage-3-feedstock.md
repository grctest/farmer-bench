# Stage 3: Feedstock

Status: **Digestate minted from herd head; no manure debit.**

## Evidence standard
- Source-verified = exact src/farmbench/...:line symbol plus a live-caller chain.
- Committed baseline = docs/reference/scripted-year-baseline.json lensCounterfactuals (seed 3), read only as committed evidence.
- Runtime probe: NOT RUN (no bun binary; Node cannot load the TS CLI; intermittent EIO on src/). No dispatcher output is claimed as observed.
- No live model provider was invoked.

## Probe status
- Intended: `bun run farmbench run --driver scripted_farm_year --seed 1` (plus a second fixed seed for lenses 59/60). NOT RUN; see Evidence standard.

## What the source shows
- `src/farmbench/engine/diversified-enterprises.ts:1015-1017` derives `digestateKg` from herd head; `:1052-1074` mints lot.
- No code draws manure into the digester: `manure-storage.ts` drawdown never writes a feedstock field; `settleBiogasRevenue` has no feedstock argument. Verdict: **output without feedstock debit** (F-01).
