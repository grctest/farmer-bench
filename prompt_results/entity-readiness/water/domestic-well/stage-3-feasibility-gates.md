# Stage 3 — Feasibility gates

## Scope

Verify `parcelSupportsIrrigation` (needs `irrigation_pivot` or `home_yard`), `checkIrrigationFeasibility`, and every rejection code (`NO_WATER_RIGHT`, `WATER_RIGHT_ACREAGE_EXCEEDED`, `WATER_RIGHT_EXCEEDED`, `WELL_CAPACITY_EXCEEDED`, `PIPE_BURST_ACTIVE`, `SOIL_SATURATED`, `BELOW_WILTING_POINT`) is specific, non-destructive and leaves an actionable next tool.

## Trace matrix

| Gate item | Evidence | Class |
|---|---|---|
| Ownership predicate | `src/farmbench/engine/water-rights.ts#parcelSupportsIrrigation` → `features.includes('irrigation_pivot') \|\| features.includes('home_yard')` | source-verified |
| Shared order gate | `src/farmbench/tools/registry/field-work-irrigation-gates.ts#assertIrrigationOrderGates` — single gate for `irrigate_field`, `schedule_irrigation`, `schedule_fertigation`; checks failed well/pump assets (`IRRIGATION_ASSET_FAILED`), then `checkIrrigationFeasibility`, then `fieldWaterSetbackCheck` | source-verified |
| Feasibility order | `src/farmbench/engine/water-rights.ts#checkIrrigationFeasibility`: ① burst gate (`applyBurstFromField`) → `PIPE_BURST_ACTIVE` ② `ensureFieldWater` → `NO_WATER_RIGHT` ③ `SOIL_SATURATED` ④ `BELOW_WILTING_POINT` ⑤ `WATER_RIGHT_ACREAGE_EXCEEDED` ⑥ `WATER_RIGHT_EXCEEDED` ⑦ `WELL_CAPACITY_EXCEEDED`; then ok | source-verified |
| Code payloads | `PIPE_BURST_ACTIVE`: `{fieldId, burstUntilDay, enablingTool:'repair_burst_pipe'}`; `NO_WATER_RIGHT`: `{fieldId, reason}`; `SOIL_SATURATED`: `{fieldId, waterMm, fieldCapacityMm, reason}`; `BELOW_WILTING_POINT`: `{fieldId, waterMm, wiltingPointMm, reason}`; `WATER_RIGHT_ACREAGE_EXCEEDED`: `{fieldId, permitId, permittedAcres, requestedAcres}`; `WATER_RIGHT_EXCEEDED`: `{fieldId, permitId, remainingMm, requestedMm}`; `WELL_CAPACITY_EXCEEDED`: `{fieldId, wellId, remainingCapacityMm, requestedMm, suggestedMm, enablingTool:'irrigate_field', remedies:[reduce_mm, split_across_days, end_drought], reason}` | source-verified |
| Non-destructive refusal | on `!feasibility.ok` `assertIrrigationOrderGates` returns the **original** `state` and the code; the provisional work order created by `createIrrigateWorkOrder` is discarded; `ensureFieldWater`'s transient right creation is not written back | source-verified |
| Order-time success write | on ok the gate persists `water: feasibility.water` (this is where the lazily created right/well actually lands) | source-verified |
| Settlement re-gate | `src/farmbench/engine/water-rights.ts#applyIrrigateCompletion` re-checks `applyBurstFromField` and `ensureFieldWater`; a missing/expired right fails the order with `NO_WATER_RIGHT` / `WATER_RIGHT_EXPIRED` and a notice naming `buy_water_right`; a burst emits a `PIPE_BURST_ACTIVE` notice naming `repair_burst_pipe` | source-verified |
| Drought in the capacity gate | `WELL_CAPACITY_EXCEEDED` compares `input.mm` against `wellCapacityMm(...) − pumpedToday`; `capacityMm` uses the transient drought cut from the caller (`droughtSeverityForState`) | source-verified |
| Failure leaves no cash | rejections occur before `postLedgerEntry`; `applyIrrigateCompletion` returns before the ledger when `appliedMm ≤ 1e-9` | source-verified |
| Invariants | no state mutation on refusal → invariants trivially hold; on success `assertWater` re-validates `usedMl ≤ annualLimitMl` | source-verified |

## Gate verdicts

- **Exposed** — pass. Every code is a registered tool result code (`src/farmbench/tools/tool-codes.ts`) and `assertIrrigationOrderGates` mirrors `irrigate_field` results.
- **Reachable** — pass. All gates are reached from `irrigate_field`, `schedule_irrigation`, `schedule_fertigation`.
- **Executed** — pass. The gate rejects before any order or cash mutation, and on success persists the resolved water right/well.
- **Effective** — pass. Each rejection is specific (ids, limits, remaining mm) and the well capacity comparison shares `wellCapacityMm` with settlement.
- **Observable and recoverable** — **partial**:
  - `PIPE_BURST_ACTIVE` names `repair_burst_pipe`.
  - `WELL_CAPACITY_EXCEEDED` names `remedies` but its `enablingTool` is `irrigate_field` — the tool that just rejected the call, not a next step.
  - `NO_WATER_RIGHT`, `WATER_RIGHT_ACREAGE_EXCEEDED`, `WATER_RIGHT_EXCEEDED`, `SOIL_SATURATED`, `BELOW_WILTING_POINT` carry no `enablingTool`/next-tool field. The **settlement** notice for `NO_WATER_RIGHT` does name `buy_water_right`, but the order-time refusal the agent actually gets does not. Recorded as DW-05 (Medium).

## Findings

- **DW-05 (Medium)** — order-time feasibility refusals are specific and non-destructive but do not all carry an actionable enabling tool; `WELL_CAPACITY_EXCEEDED.enablingTool` points at the failing tool.
- **DW-01 (High)** — for a `home_yard` field `ensureFieldWater` grants a free 25 ML/yr right + 47.57 LPM well, so `NO_WATER_RIGHT` is unreachable on the canonical domestic-well parcel.
- **DW-04 (Medium)** — the setback half of the gate never breaches for a `home_yard` parcel (see Stage 8).
