# Stage 3: Economic threshold floor

## Auditor stance

Seed `farmbench-audit-049-vole`, ruleset `standard`, planted host field, 365 days. **Stage verdict: Partially functional (WLD-vole-09 High OPEN, WLD-vole-03 Medium OPEN, WLD-vole-05 Medium PARTIALLY FIXED).** Evidence: source-verified; fix partly committed-artifact. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Threshold authority | `economicThresholdPressure` (`pests.ts:642-677`) | source-verified | `cost/(cropValue×maxLoss×efficacy)` clamped 0–1 |
| Damage-path floor | `wildlife.ts:386,445-455` | source-verified | 10-day exposure, cheapest control → vole ≈ **0.045** |
| Published floor | `wildlifeTreatmentDecision` (`:319-337`) | source-verified | 120-day exposure → rodent_control **0.023** |
| Tool publication | `tools/registry/wildlife.ts:179-193,654-657` | source-verified | thresholds/payback echoed |
| Enforcement flag | `wildlife.ts:562-565,607-609`; `tools/registry/wildlife.ts:122` | source-verified + committed-artifact | opt-in, now forwarded (commit `d65e9624`) |
| Schema admission | `input-schema-fallbacks.json`, `.ts:82-97` | source-verified | `enforcePayback` absent → `VALIDATION_ERROR` (WLD-vole-09) |

## Complete trace

| Gate | Evidence |
|---|---|
| Exposed | Three tools registered once; `enforcePayback` described but not schema-admitted. |
| Reachable | Below-threshold observation visible via status; enforcement unreachable via schema-driven provider. |
| Executed | `installWildlifeControl` computes `decision.treat` from fresh observations (`:600-606`), rejects only on opt-in (`:607-609`). |
| Effective | Below 0.045, `wildlifeFieldFactor` skips vole (`:456`) while status may advertise payback from 0.023. |
| Observable/recoverable | `BELOW_ECONOMIC_THRESHOLD` specific and non-destructive (no ledger before `:607`). |
| Settled/durable | Threshold derived per call; no cached value. |
| Repeatable/economical | Deterministic; economics not runtime-established. |

## Stage-specific arithmetic

Damage path: `maxYieldLossPct = min(1, 0.05×10) = 0.50`; cheapest vole control = rodent_control (1400c, 0.62) → `1400/(100000×0.5×0.62) = 0.0452 → 0.045`. Decision path: exposure `min(120,365)=120`, `maxLoss=min(1,6)=1` → `1400/62000 = 0.0226 → 0.023`. Pressure 0.03 shows "payback yes" while damage is idle.

## Stage findings and fixes

WLD-vole-09 (High), WLD-vole-03 (Medium), WLD-vole-05 (Medium, partially fixed). See `findings-and-fixes.md`.

## Positive / negative regression scenarios

- Positive: after schema fix, enforced install at pressure 0.03 returns `BELOW_ECONOMIC_THRESHOLD` with unchanged cash.
- Negative: pressure 0.06 with flag posts 1400c/acre×acres once and returns payback true.
- Probe status: **not run**.
