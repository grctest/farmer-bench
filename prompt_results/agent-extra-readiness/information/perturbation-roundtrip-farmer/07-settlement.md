# Stage 7 — Settlement

Do cash, NAV and outcomes match across all perturbation profiles?

## What works

- Perturbation is confined to prompt/schema naming (`src/farmbench/runner/perturbation.ts`) and provider call translation (`src/farmbench/providers/session.ts:828-830`); `scoreFarmRun` takes canonical `FarmState` only. **[source-verified]**
- `ToolEnvelope` settlement fields (`navCents`, `stateHash`) derive from canonical session state, not from the advertised name. **[source-verified]**

## What is broken / missing

- No published multi-profile settlement table and no runtime probe, so equality is a code-path guarantee, not an observed result. **[environment-verified]**

## Fix

Add a fixed-seed parity artifact `{profile, canonicalHash, navCents, cashCents}` and assert equality across `baseline`, `reordered`, `renamed`, `reworded` (excluding `units` until F1 is fixed).
