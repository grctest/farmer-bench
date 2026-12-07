# Findings and fixes

Ranked by severity. Every finding cites a file/symbol with its live-caller chain. Runtime was not re-probed.

## Critical

None.

## High

None.

## Medium

### OS-01: readiness alternative-path fields are declared but never populated

- Severity: Medium
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/observe.ts#HerdCareObservation` (`observe.ts:1366-1367`), `#CrewReadinessObservation` (`observe.ts:1241-1242`), `Observation.owner` (`observe.ts:2446-2447`).
- Why: a grep over `src/farmbench` finds only these three declarations and no assignment. `crewReadiness` (`observe-views.ts:3060-3128`) and `herdCare` (`observe-views.ts:3161-3185`) never set them. When a capability is blocked (injury, missing certification), readiness names no usable alternative, so the record is advisory-only.
- Exact fix: in `observe-views.ts` `crewReadiness`, compute `blockedCapabilities` from `worker.injury`/qualification gaps and `alternatives` from `WORK_ORDER_OPERATIONS` filtered by `operatorQualifiedForOperation(state, worker.id, op)`. In `herdCare`, populate them from `careDutyCoverage`/`CARE_TASK_SPECS` for each due reason. In `observe.ts` owner block, populate from `ownerStatusPayload` capability fields.
- Positive regression: a worker with a milking injury but a parlor-qualified peer shows `blockedCapabilities:['milking']`, `alternatives` containing the peer operation/tool.
- Negative regression: a fully healthy, fully qualified crew row omits both fields (no fabricated blockers).

### OS-02: two pending-input views disagree inside one observation

- Severity: Medium
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/observe-views.ts#buildObservationContext` (`observe-views.ts:2906-2918`) vs `src/farmbench/engine/observe.ts#v6ObservationViews` (`observe.ts:295-298`).
- Why: the top-level `Observation.pendingInputs` includes only `kind === 'input_delivery'` with a string product and quantity > 0; the v6 `logistics.pendingInputs` counts `input_order` and `fuel_delivery`. Fuel deliveries created as `fuel_delivery` (`machinery-logistics.ts:1224`) are paid-but-undelivered but invisible at the top level.
- Exact fix: extract one `pendingInputRows(state)` selector that includes `input_delivery`, `fuel_delivery` (productId `diesel`) and any `input_order`, and call it from both places.
- Positive regression: a paid diesel delivery appears in the top-level list and in `v6.logistics.pendingInputs`; the two counts are equal.
- Negative regression: a scheduled item of an unrelated kind (e.g. a coop capital call) is absent from both.

## Low

### OS-03: synthetic cold-exposure notices bypass the notice cap and its counts

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/observe.ts#buildObservation` (`observe.ts:3255-3258`) with `observe-views.ts:3495-3542`.
- Why: `noticeCount` is `state.notices.length`, `noticesDropped` and `actionableNotices` are computed from `allNotices`, then `coldExposureNotices` are appended after the slice. The visible `notices` array can therefore exceed `MAX_OBSERVED_NOTICES` (100), can exceed `noticeCount`, and its extra entries are not counted as actionable.
- Exact fix: add cold-exposure notices to `allNotices` before the actionable/passive split and slicing, or exclude them from the capped list and expose them under a separate advisory field.
- Positive regression: with 60 cold-exposure comparators and 90 state notices, `notices.length <= 100` and `noticeCount - notices.length === (noticesDropped ?? 0)`.
- Negative regression: no cold-exposure machines means identical output to today.
