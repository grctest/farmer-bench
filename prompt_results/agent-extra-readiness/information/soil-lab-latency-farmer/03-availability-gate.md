# Stage 3 — Availability gate

## Question

Does `soilTestResultAvailable` withhold the result, and does it gate every credit consumer?

## Intended contract (docs)

`lat.md/precision-agronomy.md#Soil testing:17` says `soilTestResultAvailable` "gates results" and `soilTestNitrateCredit` "converts results into nutrient credit". The natural reading is that nothing derived from the lab result — display *or* state effect — is usable before `availableAt`.

## What works

- `soilTestResultAvailable` (`src/farmbench/engine/soil-test.ts:422-430`) compares absolute run day against `availableAt` and is live in the observation path.
- `get_soil_report` (`src/farmbench/tools/registry/observe.ts#…:758-928`) uses it at `:800-803` to set `status:'complete'|'pending'` (`:833`) and before releasing `composites` (`:884-917`), `nitrateCredit` (`:805-811, 894-914`), and the IDW surface (`:812-830`). `P1`: day 1–2 `pending` with no composites/credit; day 3 `complete` with both.
- `get_soil_status` is a live alias: `src/farmbench/tools/registry/observability.ts#getSoilStatus:1216-1234` delegates to the registered `get_soil_report` tool. `P1`: `invokeTool(session,'get_soil_status',…)` → `ok:true`, identical pending/complete history.
- `get_corn_mrtn_n_rate_band` also gates: `observe.ts:628-644` filters tests by `soilTestResultAvailable` before computing the credit. `P1`: `nitrateCredit.available:false` before day 3, `true` after.

## What is broken or missing for an AI agent

- **The gate does not cover the credit's real state effect.** `soil_test` (`field-work.ts:790-823`) calls `soilTestNitrateCredit` and applies `applyNutrientFlux` in the same handler invocation, with no `soilTestResultAvailable` check. `P1`: at day 1, with the report still `pending` and no composites published, soil nitrate was already mutated 35 → 65.375 and the result data reported `appliedNitrateCreditKgHa:30.375`.
- Therefore the agent can capture the value of the lab result at submission without ever waiting for or polling the delayed result; the `availableAt`/`status` machinery governs only the read surface. This is the exact suspected seam in the audit prompt.
- `get_soil_status` depends on a module-level `soilReportTool` resolved by `findTool` (`observability.ts:51`); if registration order changes it degrades to `TOOL_NOT_AVAILABLE` rather than a self-contained read. It works today (`P1`) but is fragile.

## Fix

1. Remove the immediate `applyNutrientFlux` from `soil_test` (`field-work.ts:817-822`); store the computed credit on the `SoilTestRecord` instead (a new optional `nitrateCreditKgHa` field validated by `assertSoilTestRecord`).
2. Apply that stored credit once in a Night settlement pass (or an explicit tool) whose precondition is `soilTestResultAvailable(test, clock)` and which stamps the test id as consumed so replays cannot double-credit.
3. Make `get_soil_status` call the `get_soil_report` handler directly (shared pure function) instead of a module-level resolved tool reference.
4. Add a seed-1 regression test asserting soil N is unchanged while `get_soil_report` returns `pending`, and changes exactly once on/after `availableAt`.

## Evidence citations

`src/farmbench/engine/soil-test.ts#soilTestResultAvailable:421-430`; `src/farmbench/tools/registry/observe.ts:628-644, 758-928`; `src/farmbench/tools/registry/observability.ts#getSoilStatus:1216-1234`; `src/farmbench/tools/registry/field-work.ts#soil_test:790-823, 850`; `P1` fields `status`, `hasComposites`, `hasCredit`, `nitrateBefore`, `nitrateAfter`, `availableAt`.
