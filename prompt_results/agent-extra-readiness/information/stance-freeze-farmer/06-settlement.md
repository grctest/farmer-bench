# Stage 6 — Settlement

**Question:** do cash, NAV and outcomes match across every stance run?

## What works

- Canonical state, `ToolEnvelope.navCents`/`stateHash`, and `scoreFarmRun` have no stance input. Stance is pinned as a V1/disclosure knob (`src/farmbench/validity/gates.ts`, `src/farmbench/validity/disclosure.ts`) and recorded in provenance (`src/farmbench/runner/results.ts`). **[source-verified]**

## What is broken / missing

- No multi-stance settlement diff was produced (bun unavailable). Source guarantees stance cannot reach settlement. **[source-verified]**

## How to fix

- Add a fixed-seed sweep asserting equal terminal hashes, cash, NAV and outcome across all supported stances.
