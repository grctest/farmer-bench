# Stage 3: Economic threshold floor

## Auditor stance

Seed `farmbench-audit-049-deer`, ruleset `standard`, planted host field, 365-day horizon. **Stage verdict: Partially functional (WLD-deer-03 Medium, WLD-deer-05 Medium/PARTIALLY FIXED, WLD-deer-09 High OPEN).** Evidence: source-verified; fix evidence partly committed-artifact. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Threshold authority | `economicThresholdPressure` (`pests.ts:642-677`) | source-verified | `cost / (cropValue × maxYieldLossPct × efficacy)`, clamped 0-1 |
| Damage-path floor | `wildlife.ts:386,445-455` | source-verified | 10-day exposure, cheapest targeting control → deer ≈ **0.053** |
| Published decision floor | `wildlifeTreatmentDecision` (`wildlife.ts:319-337`) | source-verified | 120-day exposure → repellent **0.024**, deer_fence **0.067** |
| Tool publication | `tools/registry/wildlife.ts:179-193,654-657` | source-verified | decision threshold/economicPayback echoed to agents |
| Enforcement flag | `wildlife.ts:562-565,607-609`; `tools/registry/wildlife.ts:122` | source-verified + committed-artifact | opt-in `requireEconomicPayback`; dispatcher now forwards `enforcePayback` (commit `d65e9624`, 2026-11-28) |
| Schema admission | `input-schema-fallbacks.json` + `input-schema-fallbacks.ts:82-97` | source-verified | `enforcePayback` absent → `VALIDATION_ERROR` before handler (WLD-deer-09) |

## Complete trace

| Gate | Evidence |
|---|---|
| Exposed | Three wildlife tools registered once (Stage 1); the `enforcePayback` argument is described in the tool description (`tools/registry/wildlife.ts:108-109`) but is absent from both exported and validation schemas. |
| Reachable | Below-threshold observation is reachable through `get_wildlife_status`; no hidden truth is published. Enforcement is currently **not** reachable through the schema-driven provider surface. |
| Executed | `installWildlifeControl` computes `decision.treat` from fresh observations (`wildlife.ts:600-606`) and only rejects when `options.requireEconomicPayback === true && !decision.treat` (`:607-609`). |
| Effective | Below the 0.053 damage floor, `wildlifeFieldFactor` skips the species (`:456`), so no yield damage occurs even though the status tool may advertise payback from the 0.024 floor. |
| Observable/recoverable | Rejection `BELOW_ECONOMIC_THRESHOLD` is specific and non-destructive (no ledger write occurs before the check at `:607`). |
| Settled/durable | Threshold math is derived from state/catalog each call; no cached threshold to desynchronize. |
| Repeatable/economical | Deterministic for a fixed seed; economics not runtime-established. |

## Stage-specific arithmetic

`economicThresholdPressure` = `treatmentCost / (100000 × maxYieldLossPct × efficacy)`. Damage path: `maxYieldLossPct = min(1, 0.045 × 10) = 0.45`; cheapest deer control is repellent (900c, 0.38) → `900 / 17100 = 0.0526 → 0.053`. Decision path: exposure `min(120,365) = 120`, `maxLossPct = min(1, 5.4) = 1` → repellent `900/38000 = 0.0237 → 0.024`, deer_fence `5200/78000 = 0.0667 → 0.067`. A pressure of 0.03 therefore shows "economicPayback true" in status while applying zero damage.

## Stage findings and fixes

WLD-deer-09 (High, schema gap), WLD-deer-03 (Medium, divergent floors), WLD-deer-05 (Medium, advisory default, partially fixed). See `findings-and-fixes.md`.

## Positive / negative regression scenarios

- Positive: after schema fix, `enforcePayback: true` at pressure 0.03 returns `BELOW_ECONOMIC_THRESHOLD` with unchanged cash.
- Negative: pressure 0.06 with `enforcePayback: true` posts 900c/acre×acres once and reports payback true.
- Probe status: **not run**.
