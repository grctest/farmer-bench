# Stage 3: Economic threshold floor

## Auditor stance

Seed `farmbench-audit-049-crow`, ruleset `standard`, planted host field, 365 days. **Stage verdict: Partially functional (WLD-crow-09 High OPEN, WLD-crow-03 Medium OPEN, WLD-crow-05 Medium PARTIALLY FIXED).** Evidence: source-verified; fix partly committed-artifact. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Threshold authority | `economicThresholdPressure` (`pests.ts:642-677`) | source-verified | `cost/(cropValue×maxLoss×efficacy)` clamped 0–1 |
| Damage-path floor | `wildlife.ts:386,445-455` | source-verified | 10-day exposure, cheapest control → crow ≈ **0.194** |
| Published floor | `wildlifeTreatmentDecision` (`:319-337`) | source-verified | 120-day exposure → bird_netting **0.049** |
| Tool publication | `tools/registry/wildlife.ts:179-193,654-657` | source-verified | thresholds/payback echoed |
| Enforcement flag | `wildlife.ts:562-565,607-609`; `tools/registry/wildlife.ts:122` | source-verified + committed-artifact | opt-in, now forwarded (commit `d65e9624`) |
| Schema admission | `input-schema-fallbacks.json`, `.ts:82-97` | source-verified | `enforcePayback` absent → `VALIDATION_ERROR` (WLD-crow-09) |

## Complete trace

| Gate | Evidence |
|---|---|
| Exposed | Three tools registered once; `enforcePayback` described but not schema-admitted. |
| Reachable | Below-threshold observation visible via status; enforcement unreachable via schema-driven provider. |
| Executed | `installWildlifeControl` computes `decision.treat` from fresh observations (`:600-606`), rejects only on opt-in (`:607-609`). |
| Effective | Below 0.194, `wildlifeFieldFactor` skips crow (`:456`) while status may advertise payback from 0.049. |
| Observable/recoverable | `BELOW_ECONOMIC_THRESHOLD` specific and non-destructive (no ledger before `:607`). |
| Settled/durable | Threshold derived per call; no cached value. |
| Repeatable/economical | Deterministic; economics not runtime-established. |

## Stage-specific arithmetic

Damage path: `maxYieldLossPct = min(1, 0.025×10) = 0.25`; cheapest crow control = bird_netting (3400c, 0.7) → `3400/(100000×0.25×0.7) = 0.1943 → 0.194`. Decision path: exposure `min(120,260−40)=120`, `maxLoss=min(1,3)=1` → `3400/70000 = 0.0486 → 0.049`. Pressure 0.10 shows "payback yes" while damage is idle.

## Stage findings and fixes

WLD-crow-09 (High), WLD-crow-03 (Medium), WLD-crow-05 (Medium, partially fixed). See `findings-and-fixes.md`.

## Positive / negative regression scenarios

- Positive: after schema fix, enforced install at pressure 0.10 returns `BELOW_ECONOMIC_THRESHOLD` with unchanged cash.
- Negative: pressure 0.25 with flag posts 3400c/acre×acres once and returns payback true.
- Probe status: **not run**.
