# Verification — Irrigation and water-rights farmer

Current-source re-audit (batch 064). Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` · opening scenario default (not probed) · horizon 365 days.

## Method and labels

- **source-verified**: direct reads of `lat.md/` docs and named registry/engine symbols, including the exact zone-depth arithmetic and the charge path.
- **committed-artifact**: reference baseline marks seeds 1–3 unprofitable; not proof of runtime.
- **historical**: prior leads retained only where reconfirmed.
- **runtime-probed**: none (no dispatcher probe, test chain, or model provider).

## Per-finding re-verification

| Finding | Prior status | Current-source check | Result |
|---|---|---|---|
| F27-01 | Open (High) | `variable-irrigation.ts#settleVariableIrrigation` still divides applied mm by zone acreage share; `water-rights.ts#applyIrrigateCompletion` still charges on full `appliedMm`. | **Still open** |
| V27-01 | Fixed | Fallback schema includes `allowCapacityRegression`; regressive well rejected. | **Remains fixed** |
| V27-02 | Fixed | `fieldWaterBudgetView` merged into `get_water_status` read path. | **Remains fixed** |
| V27-03 | Fixed | `toolArgSchema("rates")` resolves typed entry. | **Remains fixed** |
| Night wiring | Wired | `advanceWaterOpsNight` resolved from Night sequence; frost arms decided at Night. | **Confirmed** |

## Claims deliberately not made

- No claim that an acquire/irrigate/frost/winterise dispatcher sequence executed successfully.
- No claim of persona profitability; economics unverified and reference unprofitable.

## Sources read

`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/v6-remediation.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tool-domains.md`, `lat.md/tools.md`, `lat.md/navigation.md`, `lat.md/land-water.md`, `lat.md/crops.md`, `lat.md/weather.md`, `lat.md/crop-operations.md`, `lat.md/finance.md`, `lat.md/scoring.md`; and source files `tools/registry/water.ts`, `tools/registry/water-operations.ts`, `tools/registry/crop-animal-expansion.ts`, `tools/registry/field-work.ts`, `tools/input-schema-fallbacks.ts`, `tools/registry.ts`, `runner/tool-validation.ts`, `tools/registry-types.ts`, `runner/dispatcher.ts`, `engine/water-rights.ts`, `engine/variable-irrigation.ts`, `engine/sensor-irrigation.ts`, `engine/water-operations.ts`, `engine/labor-system.ts`, `engine/yield.ts`, `engine/soil.ts`, `engine/crop-completion.ts`, `engine/observe.ts`, `engine/state/invariants.ts`, `engine/state/invariants-sensing-marketing-water.ts`.
