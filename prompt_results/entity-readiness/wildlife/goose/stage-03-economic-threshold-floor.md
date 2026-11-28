# Stage 3: Economic threshold floor

## Auditor stance

Seed `farmbench-audit-049-goose`, ruleset `standard`, planted host field, 365 days. **Stage verdict: Partially functional (WLD-goose-09 High OPEN, WLD-goose-03 Medium OPEN, WLD-goose-05 Medium PARTIALLY FIXED).** Evidence: source-verified; fix partly committed-artifact. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Threshold authority | `economicThresholdPressure` (`pests.ts:642-677`) | source-verified | `cost/(cropValue×maxLoss×efficacy)` clamped 0–1 |
| Damage-path floor | `wildlife.ts:386,445-455` | source-verified | 10-day exposure, cheapest control → goose ≈ **0.079** |
| Published floor | `wildlifeTreatmentDecision` (`:319-337`) | source-verified | 120-day exposure → repellent **0.024**, bird_netting **0.049** |
| Tool publication | `tools/registry/wildlife.ts:179-193,654-657` | source-verified | thresholds/payback echoed to agents |
| Enforcement flag | `wildlife.ts:562-565,607-609`; `tools/registry/wildlife.ts:122` | source-verified + committed-artifact | opt-in, now forwarded by dispatcher (commit `d65e9624`) |
| Schema admission | `input-schema-fallbacks.json`, `.ts:82-97` | source-verified | `enforcePayback` absent → `VALIDATION_ERROR` (WLD-goose-09) |

## Complete trace

| Gate | Evidence |
|---|---|
| Exposed | Three wildlife tools registered once; `enforcePayback` described but not schema-admitted. |
| Reachable | Below-threshold observation visible via status tool; enforcement not reachable through schema-driven provider. |
| Executed | `installWildlifeControl` computes `decision.treat` from fresh observations (`:600-606`), rejects only if opt-in flag is true and `!decision.treat` (`:607-609`). |
| Effective | Below 0.079, `wildlifeFieldFactor` skips goose (`:456`) while status may advertise payback from 0.024. |
| Observable/recoverable | `BELOW_ECONOMIC_THRESHOLD` is specific and non-destructive (no ledger before `:607`). |
| Settled/durable | Threshold derived per call; no cached value to drift. |
| Repeatable/economical | Deterministic; economics not runtime-established. |

## Stage-specific arithmetic

`maxYieldLossPct` damage path = `min(1, 0.03×10) = 0.30`; cheapest goose control = repellent (900c, 0.38) → `900/(100000×0.30×0.38) = 0.0789 → 0.079`. Decision path: exposure `min(120,150) = 120`, `maxLoss = min(1, 3.6) = 1` → repellent `0.024`, bird_netting `3400/70000 = 0.0486 → 0.049`. Pressure 0.03 shows "payback yes" while damage is idle.

## Stage findings and fixes

WLD-goose-09 (High), WLD-goose-03 (Medium), WLD-goose-05 (Medium, partially fixed). See `findings-and-fixes.md`.

## Positive / negative regression scenarios

- Positive: after schema fix, enforced install at pressure 0.03 returns `BELOW_ECONOMIC_THRESHOLD` with unchanged cash.
- Negative: pressure 0.10 with flag posts 900c/acre×acres once and returns payback true.
- Probe status: **not run**.
