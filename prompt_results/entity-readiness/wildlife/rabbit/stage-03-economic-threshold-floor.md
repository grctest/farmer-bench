# Stage 3: Economic threshold floor

## Auditor stance

Seed `farmbench-audit-049-rabbit`, ruleset `standard`, planted host field, 365 days. **Stage verdict: Partially functional (WLD-rabbit-09 High OPEN, WLD-rabbit-03 Medium OPEN, WLD-rabbit-05 Medium PARTIALLY FIXED).** Evidence: source-verified; fix partly committed-artifact. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Threshold authority | `economicThresholdPressure` (`pests.ts:642-677`) | source-verified | `cost/(cropValue×maxLoss×efficacy)` clamped 0–1 |
| Damage-path floor | `wildlife.ts:386,445-455` | source-verified | 10-day exposure, cheapest control → rabbit ≈ **0.068** |
| Published floor | `wildlifeTreatmentDecision` (`:319-337`) | source-verified | 90-day exposure → repellent **0.024** |
| Tool publication | `tools/registry/wildlife.ts:179-193,654-657` | source-verified | thresholds/payback echoed |
| Enforcement flag | `wildlife.ts:562-565,607-609`; `tools/registry/wildlife.ts:122` | source-verified + committed-artifact | opt-in, now forwarded (commit `d65e9624`) |
| Schema admission | `input-schema-fallbacks.json`, `.ts:82-97` | source-verified | `enforcePayback` absent → `VALIDATION_ERROR` (WLD-rabbit-09) |

## Complete trace

| Gate | Evidence |
|---|---|
| Exposed | Three tools registered once; `enforcePayback` described but not schema-admitted. |
| Reachable | Below-threshold observation visible via status; enforcement unreachable via schema-driven provider. |
| Executed | `installWildlifeControl` computes `decision.treat` from fresh observations (`:600-606`), rejects only on opt-in (`:607-609`). |
| Effective | Below 0.068, `wildlifeFieldFactor` skips rabbit (`:456`) while status may advertise payback from 0.024. |
| Observable/recoverable | `BELOW_ECONOMIC_THRESHOLD` specific and non-destructive (no ledger before `:607`). |
| Settled/durable | Threshold derived per call; no cached value. |
| Repeatable/economical | Deterministic; economics not runtime-established. |

## Stage-specific arithmetic

Damage path: `maxYieldLossPct = min(1, 0.035×10) = 0.35`; cheapest rabbit control = repellent (900c, 0.38) → `900/(100000×0.35×0.38) = 0.0677 → 0.068`. Decision path: exposure `min(120,90)=90`, `maxLoss=min(1,3.15)=1` → `900/38000 = 0.0237 → 0.024`. Pressure 0.03 shows "payback yes" while damage is idle.

## Stage findings and fixes

WLD-rabbit-09 (High), WLD-rabbit-03 (Medium), WLD-rabbit-05 (Medium, partially fixed). See `findings-and-fixes.md`.

## Positive / negative regression scenarios

- Positive: after schema fix, enforced install at pressure 0.03 returns `BELOW_ECONOMIC_THRESHOLD` with unchanged cash.
- Negative: pressure 0.08 with flag posts 900c/acre×acres once and returns payback true.
- Probe status: **not run**.
