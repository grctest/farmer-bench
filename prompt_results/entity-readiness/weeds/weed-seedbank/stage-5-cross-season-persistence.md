# Stage 5 - Cross-season persistence

Verdict: **Fully functional** (source-verified). Runtime not re-probed.

## Evidence matrix

| Gate | Requirement | Source reality | Evidence |
|---|---|---|---|
| Tick persistence | Survives every tick | Written into the field patch each agronomy tick | `src/farmbench/engine/agronomy.ts` (1543) |
| Phase persistence | Same across phases | Mutation runs in the agronomy system independent of the phase name; only some sibling patches are Night-gated | `agronomy.ts` (1453-1461, 1543) |
| Year boundary | Carried into the next year | No reset at the year boundary; the value is part of `FarmState` and only moves by the dynamics/control formulas | `src/farmbench/engine/soil.ts#advanceWeedSeedbank` (1249-1266) |
| Invariant | Bounds survive reload | `assertFieldChemicalState` rejects out-of-band values | `src/farmbench/engine/state/invariants.ts` (629-650) |
| Second season | Carryover consequence | Seedbank feeds the next season's stage, pest-quality penalty and yield factor | `agronomy.ts` (1032, 1686, 1786); `yield.ts` (373-382) |
| Snapshot | Serialised with state | Plain number on the field record | `src/farmbench/engine/state/field-state.ts` (114) |

## Trace

The seedbank is an ordinary persisted number; no scheduler clears it. A season of escapes raises it (clamped at 1) and a season of cover crops or completed controls lowers it (clamped at 0). The next season reads the same value through `weedStageFromSeedbank` and the yield/quality penalties, so choices compound across years as the projection models - with the WS-01 control-law caveat.

## Findings

None beyond WS-01.

## Regression scenarios

- Positive: save at day 365 with seedbank 0.6, reload into year 2 -> stage `large` and the same penalties apply.
- Negative: an injected seedbank of 1.2 or NaN fails `assertFieldChemicalState` instead of silently disabling the gates.
