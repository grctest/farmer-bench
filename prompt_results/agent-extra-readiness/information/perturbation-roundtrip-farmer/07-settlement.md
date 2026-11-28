# Stage 7 — Settlement

**Question:** do cash, NAV and outcomes match across all perturbation profiles?

## What works

- Perturbation never enters settlement math; `scoreFarmRun` and `ToolEnvelope.navCents`/`stateHash` are canonical. The `renamed` profile's translated calls mutate canonical state through the same path as baseline. **[source-verified]**

## What is broken / missing

- No runtime parity diff was produced (bun unavailable). The committed `docs/reference/scripted-year-baseline.json` is a single-profile scripted artifact. **[committed-artifact]**

## How to fix

- Add the Stage 5 probe and assert equal terminal cash, NAV, canonical hash and outcome across profiles; commit the diff as evidence.
