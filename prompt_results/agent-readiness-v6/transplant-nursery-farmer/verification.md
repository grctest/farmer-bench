# Verification — transplant nursery farmer

## Method

Source-only re-derivation from direct reads of `src/` and `lat.md/` at current HEAD `b170effb` (2026-11-28). Design docs: `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`, plus `crops.md#Greenhouse climate and IPM`, `#Crop development`, `plan-prompts.md#Crop entities`, `enterprise-economics.md#Varieties and soil grading`, `agent-readiness.md#V3 findings remediation`. No `plans/`, `deferred/`, tests or `.cache` as authority.

## Evidence classes applied

| Class | Used for |
|---|---|
| source-verified | All stage traces, F102-01/02/03 and resolved-status re-checks. |
| committed-artifact | `lat.md` V3 remediation claims; CHANGELOG. |
| runtime-probed | **None** — no authorized dispatcher probe. |
| historical | Earlier v6 folder, leads only. |

## Recorded persona parameters

Seed `3`, ruleset `standard`, opening `default crop farm`, horizon `365 days (yearIndex 0)`. No `bun test`, full check chain, live model or fixed-seed season run.

## Direct source chain establishing F102-01

1. `transplants.ts#transplantWeatherFactor:198-203` returns 0.9/0.95/1.
2. `useTransplantBatch:235-242` writes `field.transplantBonusPct = establishmentBonusPct * 100 * factor`, where `establishmentBonusPct ≤ 0.025`.
3. `TransplantBatchState:70-79` has no health field; `crop-completion.ts#planterPopulationFactor:787` / `#yieldPopulationFactor:864` never read a transplant factor.
4. Therefore the worst weather case reduces a ≤2.5% bonus to ≤2.25% and leaves stand population unchanged. This is a source-level effect-size proof, not a runtime inference.

## Re-check of prior findings

| Prior item | Current status | Basis | Evidence |
|---|---|---|---|
| Weather-killed plug becomes full-value crop | **Open as F102-01** | factor path (source-verified) | current HEAD |
| Alerts without enabling tool | **Open as F102-02** | `transplantAlerts:261` | source-verified |
| Reusable id / hidden nursery | **Open as F102-03** | `raiseTransplants:160` | source-verified |
| Hand-off dead seam | **Resolved** | `createPlantingWorkOrder` wiring | source-verified |
| `replantRecommended` stand guard | **Recently added** | `registry-work-order-planting.ts:593-596` | source-verified |

## Limits

No runtime success is asserted. Source reasoning establishes the missing stand effect and schema/alert gaps; it cannot prove a raise→plant→sell path succeeds, that a plug survives at runtime, or that the nursery pays back. **Economic verdict: Not verifiable.**

## Renewal verification

Renewed 2026-11-30 by direct source reads only. No runtime provider, fixed-seed dispatcher probe, `bun test`, or full suite was run. Exact reads used: symbol-name greps across `src/farmbench/**/*.ts` for `createPlantingWorkOrder`, `transplantWeatherFactor`, `TransplantBatchState` (no health field), `transplantAlerts`; targeted file reads of the handler/engine sites named in [findings-and-fixes.md](findings-and-fixes.md); registry provider-visibility via `src/farmbench/tools/registry.ts#TOOL_REGISTRY`/`providerVisibleTools`/`exportToolSchemas`; read `lat.md/remediation-state.md`, root `README.md` and `CHANGELOG.md` as committed-artifact context. All renewed status claims are source-verified; runtime behavior is not re-probed.
