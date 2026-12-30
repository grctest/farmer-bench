# 3. Economic threshold floor

## Verdict

**Partially functional** — the floor is real and live, but it is mispriced against the per-day damage path (WLD-CROW-01).

## Evidence matrix

| Claim | Finding | Source | Evidence class |
|---|---|---|---|
| Threshold formula | `cost / (cropValue × maxYieldLossPct × efficacy)`, clamped 0..1, 1 when preventable ≤ 0 | `pests.ts#economicThresholdPressure` (:1146–1180) | source-verified |
| Single authority | `economicThresholdForSpecies` uses it for every species | `wildlife.ts:411–431` | source-verified |
| Crow exposure days | `min(120, 260 − 40)` = 120 | `wildlife.ts:400–408` | source-verified |
| Crow max loss pct | `min(0.18, 0.025 × 120 = 3.0)` = 0.18 | `wildlife.ts:417–421` | source-verified |
| Cheapest control | `bird_netting` 3,400 c/acre, 0.7 efficacy | `wildlife.ts#cheapestControlForSpecies` | source-verified |
| Crow threshold | 3,400 / (100,000 × 0.18 × 0.7) = 0.26984 → 0.27 | arithmetic | source-verified |
| Decision rule | `treat = effectivePressure ≥ threshold && netBenefitCentsPerAcre > 0` | `wildlife.ts:434–499` | source-verified |
| Target-only pressure | `targetObservedPressure` (max over `control.targetIds`) | `wildlife.ts:350–361` | source-verified |
| Floor applied to damage | `if (speciesPressure < pressureFloor) continue;` | `wildlife.ts:590` | source-verified |
| Below-threshold purchase refused | `install_wildlife_control` checks the decision **before** any ledger post → `BELOW_ECONOMIC_THRESHOLD`, state unchanged | `wildlife.ts:782–797`, `registry/wildlife.ts:154–166` | source-verified |
| Advisory override | `advisoryOnly: true` passes `requireEconomicPayback: false` | `registry/wildlife.ts:160` | source-verified |
| Published to agent | `economicThreshold` per species in observation; per control in status | `observe.ts:887`, `observe-alerts.ts:4558` | source-verified |

## Trace

- **Exposed**: `install_wildlife_control` schema (`schemaWithExtraArgs`) admits `fieldId`, `controlId`, `advisoryOnly`, plus `enforcePayback` (unused, WLD-CROW-10).
- **Reachable**: the threshold is computed from state, no caller value.
- **Executed**: the guard runs inside `installWildlifeControl`; a below-threshold purchase returns `{ ok: false, code: 'BELOW_ECONOMIC_THRESHOLD' }` and the handler echoes the original state — no cash, no ledger, no seam.
- **Effective**: the same 0.27 floor gates `wildlifeFieldFactor`, so a below-threshold day contributes exactly zero damage.
- **Observable**: threshold published for `crow` (0.27), with the named control that prices it.
- **Settled**: the success path posts a balanced debit `crop_protection` / credit `cash` entry (see stage 5).
- **Recoverable**: the refusal is specific and non-destructive; the recovery path (`scout_wildlife` first) is not linked in the failure payload (WLD-CROW-08).

## Findings

- **WLD-CROW-01 (High)**: the guard prices `0.18 × $1,000 × 0.7 = $126/acre` of preventable loss against a `$34/acre` cost and returns `treat: true` at pressure ≥ 0.27, while the live damage path (stage 4) can remove at most 0.38% of corn value (≈ $3.8/acre) at pressure 1 all season. The guard therefore recommends spend that cannot repay.
- **WLD-CROW-07 (Low)**: the floor is a hard cliff — 0 damage below 0.27, the full `pressure × 0.025` formula above — instead of scaling by exceedance.
