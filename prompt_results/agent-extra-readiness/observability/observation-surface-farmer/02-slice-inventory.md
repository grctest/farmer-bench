# Stage 2 - Slice inventory

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; runtime-probed: none.

## What works

`src/farmbench/engine/observe.ts#Observation` (interface starting around observe.ts:2700, returned by `buildObservation` at observe.ts:4330-4711) projects, among others:

- clock (`yearIndex`, `day`, `phase`, `tick`, `date`) and `cashCents`;
- `opportunities` (bounded), `sales`, `info`, `welfareCertification`, `flowerEnterprise`;
- `domains`, `capabilities`, `systems`, `carryover`, `manureReadiness`, `lender`,
  `farmPlan`, `lineage`, `capacity`, `allowExternalLabor`, `rounds`;
- `crewHired`, `crewHint`, `fieldCount`, `workOrderCount`, `noticeCount`,
  `notices` (+ dropped/actionable), `storage`, `workOrderIds`, `cashFlow`,
  `pendingInputs`, `finance` (cash, debt, operating line, NAV);
- `fields`, `herds`, `apiary`, `workOrders`, `alerts`, `deadlines`, `yesterday`,
  `settlementBasis`, `advisoryProjection`, `activity`;
- readiness, owner, delegation/foreman, tax, labour, protected/postharvest/
  transplant slices, weather/climate, infrastructure, externalities, contractor.

## What is broken or missing

- Slices are bounded by design: opportunities at 8 (observe.ts:131), notices at
  100 (`observe-views.ts`, MAX_OBSERVED_NOTICES at 30), sales slices by
  `SALES_SLICE_LIMIT`/`SALES_SLICE_CHAR_BUDGET`
  (`observe-views-slices.ts`), herd movement pages. An agent cannot tell from a
  slice alone whether it is complete; only some carry totals.
- There is no machine-readable list of "actionable state field -> observation
  slice", so completeness is a manual comparison against `FarmState` (the
  audit itself did it by interface reading, not exhaustively line by line).

## Fix

- Add a coverage table (generated from the Observation interface and the
  state seams) alongside `lat.md/tools.md#Observations`, and mark every bounded
  slice with its total/next-cursor in the payload.
