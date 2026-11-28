# Stage 5 — Invocation

**Question:** does a listed info tool reach `invokeTool` and return a real `ok` envelope?

## What works

- `get_info_network` (`src/farmbench/tools/registry/observe.ts:1429-1443`) returns `code:'OK'` with a network snapshot; `scout_field_visit` (`src/farmbench/tools/registry/info-economy.ts:541-616`) returns an `ok` envelope with cash/hours charges and a persisted scouting record. Both have `phase:'*'` and no gating flags, so a listed tool does not return a phase-lock rejection. `ToolEnvelope` discriminates on `ok` with `status`, `stateHash`, `navCents` (`lat.md/public-api.md#Tool envelopes`). **[source-verified]**

## What is broken / missing

- No residual defect. Invocation outcomes are inferred from handler source and the registry chain, not a runtime probe. **[source-verified]**

## How to fix

- None at this stage; a committed fixed-seed envelope probe would upgrade this to `[runtime-probed]`.
