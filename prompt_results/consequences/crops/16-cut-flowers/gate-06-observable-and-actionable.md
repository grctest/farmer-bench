# Gate 6 — Observable and actionable

Status tools, observations and alerts must disclose cause, severity, affected ids, deadline and enabling tool before the cut window or vase life is lost.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `get_field_status`, `get_storage_status`, `get_flower_enterprise_budget`, `manage_storage action=hold_flowers`, `settle_florist_demand`. | `src/farmbench/tools/registry/observability.ts`, `src/farmbench/tools/registry/diversification.ts#get_flower_enterprise_budget` |
| Registration/availability predicate | Read tools are phase `*`; `hold_flowers`/florist tools are `M/A/E`; severity-ranked alerts are front-loaded into the prompt. | `src/farmbench/tools/registry.ts#availableToolsForState`, `src/farmbench/providers/prompt.ts#buildDayPrompt` |
| Handler | `flowerEnterpriseObservation` publishes budget/margin/cull share; observability projects flower lot grade and vase life. | `src/farmbench/engine/flower-enterprise.ts#flowerEnterpriseObservation`, `src/farmbench/tools/registry/observability.ts` |
| Engine mutation | None from read tools; `hold_flowers` rejection codes carry a `reason` and an enabling tool without mutating the lot. | `src/farmbench/tools/registry/storage.ts#holdFlowers` |
| Scheduler/Night caller | Night decay updates the values that the next observation reads. | `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` |
| Persisted state | `flowerCutting`, `flowerQuality`, `flowerDemand`, `structures` cooler condition. | `src/farmbench/engine/state/field-state.ts`, `src/farmbench/engine/state/storage-state.ts` |
| Observation/alert | Field status exposes `cutsThisYear/expectedCutsPerYear`, grade, vase life, turgor and damage; flower lots get `flowerEnablingTools: ['hold_flowers','manage_storage']`. | `src/farmbench/tools/registry/observability.ts`, `src/farmbench/engine/zone-observability.ts` |
| Recovery action | `hold_flowers`, `build_structure action=flower_cooler`, `settle_florist_demand` are named as enabling tools. | `src/farmbench/tools/registry/clock.ts`, `src/farmbench/tools/registry/structures.ts` |
| Buyer/disposal gate | `COOLER_FULL` and `COOLING_REQUIRED` refusals carry a reason before cash moves. | `src/farmbench/engine/infrastructure-assets.ts#COOLER_FULL_CODE`, `#COOLING_REQUIRED_CODE` |
| Ledger/NAV settlement | Budget revenue and cost are read back from ledger postings, so the agent can reconcile cash to margin. | `src/farmbench/engine/flower-enterprise.ts#flowerEnterpriseBudget` |

`src/farmbench/engine/crop-completion.ts:1330` emits a `COOLING_REQUIRED` notice with `enablingTool: 'hold_flowers'` when a harvest cannot settle; `src/farmbench/engine/infrastructure-assets.ts#flowerCoolingGate` returns a reason and `hold_flowers` as the enabling tool.

**Partial — unresolvable enabling tool on `COOLER_FULL`:** `src/farmbench/engine/infrastructure-assets.ts#flowerCoolerCapacityGate:424` returns `enablingTool: 'sell_product'`. `sell_product` is a livestock-only tool hidden on a produce-only farm by `availableToolsForState`, so a flower-only agent cannot resolve the named recovery action; the actionable message is misleading. See F-CF-07.

**MISSING — frost/heat warning with cause:** `src/farmbench/engine/water-rights.ts#FROST_CROP_HARDINESS_C` has no flower key, so no frost-hardiness threshold or frost-injury alert can disclose cause or deadline. See F-CF-05.

Verdict: Partially functional. Evidence class: source-verified.
