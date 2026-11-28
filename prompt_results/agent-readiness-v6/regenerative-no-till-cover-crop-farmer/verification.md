# Verification — Regenerative no-till / cover-crop crop farmer

Current-source re-audit (batch 064). Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` · opening scenario default (not probed) · horizon 365 days.

## Method and labels

- **source-verified**: direct reads of `lat.md/` docs and the named engine/registry symbols with live-caller searches.
- **committed-artifact**: reference baseline marks seeds 1–3 unprofitable; not proof of runtime behavior.
- **historical**: prior leads kept only where reconfirmed in current source.
- **runtime-probed**: none (no dispatcher probe, test chain or model provider).

## Per-finding re-verification

| Finding | Prior status | Current-source check | Result |
|---|---|---|---|
| F22-01 | Open (Medium) | `crop-plan.ts#cropPlanLedgerVariance` still filters with `posting.memo.includes(plan.fieldId)`. | **Still open** |
| V22-01 | Fixed | `cropPlanBudget` sets `assumptionOnly: true`; `get_field_budget` returns `ledgerVariance`. | **Remains fixed** |
| Rotation dead-helper lead | Fixed | `rotationAcceptance`/`rotationPenaltyForFieldZone` have live callers in `field-history.ts` and `crop-zones.ts`. | **Remains fixed** |
| Tillage refusal | Wired | `tillageSystemForbids` called by `registry-work-orders.ts#createOperationWorkOrder`. | **Confirmed** |
| Amendment factors | Wired | `amendmentUptakeFactor`/`amendmentWaterFactor` exist in `soil-amendments.ts`; `intercropFactor` in `intercropping.ts`. | **Confirmed** |

## Claims deliberately not made

- No claim that a no-till/cover-crop dispatcher sequence ran successfully.
- No claim of persona profitability; economics are unverified and the committed reference is unprofitable.

## Sources read

`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/v6-remediation.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/navigation.md`, `lat.md/crops.md`, `lat.md/crop-operations.md`, `lat.md/nutrient-herd-detail.md`, `lat.md/land-water.md`, `lat.md/environmental-systems.md`, `lat.md/enterprise-economics.md`, `lat.md/scheduler.md`, `lat.md/simulation.md`, `lat.md/state-seams.md`, `lat.md/marketing-channels.md`, `lat.md/finance.md`, `lat.md/scoring.md`, `lat.md/invariants.md`; and source files `engine/tillage-policy.ts`, `engine/soil.ts`, `engine/crop-nutrients.ts`, `engine/field-history.ts`, `engine/crop-quality.ts`, `engine/crop-completion.ts`, `engine/intercropping.ts`, `engine/soil-amendments.ts`, `engine/crop-plan.ts`, `engine/agronomy.ts`, `engine/crop-operations.ts`, `engine/scheduler/index.ts`, `engine/state/invariants.ts`, `engine/state/invariants-extra.ts`, `engine/observe.ts`, `tools/registry/field-work.ts`, `tools/registry/intercropping.ts`, `tools/registry/soil-amendments.ts`, `tools/registry-work-orders.ts`, `tools/registry-work-order-planting.ts`, `tools/input-schema-fallbacks.ts`, `runner/dispatcher.ts`.
