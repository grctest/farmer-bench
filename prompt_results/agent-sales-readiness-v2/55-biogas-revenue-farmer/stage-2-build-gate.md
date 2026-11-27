# Stage 2: Build gate

Status: **Herd size and `powerAvailable` genuinely block construction.**

## Evidence standard
- Source-verified = exact src/farmbench/...:line symbol plus a live-caller chain.
- Committed baseline = docs/reference/scripted-year-baseline.json lensCounterfactuals (seed 3), read only as committed evidence.
- Runtime probe: NOT RUN (no bun binary; Node cannot load the TS CLI; intermittent EIO on src/). No dispatcher output is claimed as observed.
- No live model provider was invoked.

## Probe status
- Intended: `bun run farmbench run --driver scripted_farm_year --seed 1` (plus a second fixed seed for lenses 59/60). NOT RUN; see Evidence standard.

## What the source shows
- `src/farmbench/engine/diversified-enterprises.ts:908-996`: head gate `DIGESTER_MIN_HEAD=100` (`:912-924`,`:258`), `powerAvailable` (`:925-935`), duplicate and cash gates (`:937-951`), capital debit (`:952-955`), structure (`:973-983`).
- Live caller `src/farmbench/tools/registry/diversification.ts:369`. Verdict: **works**.
