# Findings and fixes — `domestic_well`

Severity-ranked, **source-verified** against current `src/farmbench`. Source-only audit: no `bun test`, full check chain, dispatcher probe or live provider. Frame: seed 7, `standard`, default irrigated farm, 365-day horizon; no runtime success claimed.

## DW-01 — Setback efficacy gate has no distance producer on the irrigation path [Medium]

- **Evidence**: `engine/water-rights.ts#fieldWaterSetbackCheck:1035–1071` returns `efficacyFactor:0.7` when `distanceToWellM < 30 && mm > 15`, `distanceToWaterM < 10 && mm > 20`, or `distanceToHouseM < 15 && mm > 25`. It is consumed at settlement (`applyIrrigateCompletion:1186–1199`) and at order time (`tools/registry/field-work-irrigation-gates.ts:85`). All three inputs are read from `field.distanceTo*M`, which are optional; no irrigation tool or catalog loader writes them (`grazing.ts`/`manure-application.ts` accept them as caller inputs for their own seams).
- **Impact**: with absent distances the published setback penalty is inert; an agent cannot observe or satisfy the gate through the water tools.
- **Exact fix**: populate the three distances from parcel/catalog geometry when a field is created, or add them to `irrigate_field`/`manage_water_ops` as state-validated inputs, and expose them in `get_water_status`.
- **Positive regression**: a field inside the wellhead exclusion receiving 20 mm posts water at 0.7 efficacy and a setback warning.
- **Negative regression**: a field with distances outside all thresholds receives full efficacy with no warning.

## DW-02 — Right NAV residual ignores the catalog purchase price [Medium]

- **Evidence**: `engine/scoring.ts#waterRightCapitalCents:242–245` values every right at `acres × WATER_RIGHT_RESIDUAL_CENTS_PER_ACRE (1,000)`. `buy_water_right` debits `land` with `annual_limit_ml×2,500×years + max_flow_lpm×100×years + acres×1,000` (`tools/registry/water.ts:251–255, 344–352`). For domestic_well (25 ML, 150 LPM) a 40-acre right costs 102,000¢ but adds only 40,000¢ to NAV.
- **Impact**: buying a right destroys ~62,000¢ of NAV immediately — an economic discontinuity not disclosed to the agent.
- **Exact fix**: price the NAV residual from the same catalog fields used at purchase (amortised over `years` and `expiresYearIndex`), or record the purchase price on `WaterAllocationState` and use a condition-scaled residual.
- **Positive regression**: NAV before and after a right purchase changes only by the documented transaction cost/amortisation.
- **Negative regression**: at expiry the right contributes zero NAV and cannot be double-counted.

## DW-03 — `fieldWaterBudgetView` is not advisory-only [Low]

- **Evidence**: `engine/water-rights.ts#fieldWaterBudgetView:1417` has a live caller at `tools/registry/observability.ts:560` (`fieldWaterBudget` row). The prompt's scope-guardrail note says it has no production caller.
- **Impact**: an auditor may wrongly record a dead reader and miss that the budget is disclosed to the agent; the finding is doc drift, not a live defect.
- **Exact fix**: documentation-only — correct the note to "live observability reader, not a gate".
- **Positive regression**: an agent reading field observability sees rights, remaining ML, well capacity and winterisation status from state.
- **Negative regression**: a field with no right reports zeros rather than fabricated capacity.

## DW-04 — `applyWinteriseCompletion` live callers contradict the doc note [Low]

- **Evidence**: `engine/water-rights.ts#applyWinteriseCompletion:841` is called by `engine/crop-completion.ts:2668` and `tools/registry-work-orders.ts:1993`; the 6,000¢ posting lives at `registry-work-orders.ts:1922–1949`.
- **Impact**: prompt's "described as integration-owned" caveat is stale; winterisation is priced and stamped through live work orders.
- **Exact fix**: documentation-only — update the note.
- **Positive regression**: a day-280 winterisation order posts 6,000¢ once and stamps `winterisedYearIndex/Day`.
- **Negative regression**: a second completion on the same year is idempotent and posts no second charge.

## Verified-correct boundaries (not findings)

- `parseWaterCatalog` duplicate-id guard; `waterSourceById`, reliability clamp and well drought cut (`catalog/water.ts`).
- `selectWaterSource` filters by `annual_limit_ml >= requiredMl`, `droughtAvailability > 0` and `dailyCapacity >= requiredDailyLpm`, then sorts by cost/reliability/id — the recommendation is deliverable (stale prior claims corrected).
- All seven feasibility codes are returned by `checkIrrigationFeasibility` and mirrored by the order gate.
- Catalog tariff is carried into the right and used at settlement (`water-rights.ts:1230–1242`); caller tariff keys are ignored.
- `frostPlantingGate`, `frostProtectionOutcome`, `burstPipeOutcome`, `repair_burst_pipe`, `advanceWaterOpsNight`, `tileDrainageForSoilWater` and `drainedWaterloggingFactor` have live callers.
- No fixed-seed 365-day run, second-season replay or burst probe was executed; economic outcomes are **not verifiable**.
