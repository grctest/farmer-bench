# Verification

Documents and symbols consulted for the calendar-timing persona.

**Audit frame:** seed: not probed (source-only) · rulesetId: `standard` (root README default) · opening scenario id: not probed · horizon: 365 days

## Evidence classes used

- **source-verified** — derived by direct reads of current `src/` files in this snapshot.

- **committed-artifact** — root README/CHANGELOG or published reference files; dated evidence only.

- **historical** — earlier audit folders, consulted only as leads after source analysis.

- **runtime-probed** — none; no probe was authorized or performed.

## Design documents read

- `lat.md/crops.md`
- `lat.md/weather.md`
- `lat.md/land-water.md`
- `lat.md/information-programs.md`
- `lat.md/finance-night.md`
- `lat.md/crop-operations.md`
- `lat.md/scheduler.md`
- `lat.md/tool-catalog.md`
- `lat.md/tool-plumbing.md`
- `lat.md/tool-domains.md`
- `lat.md/tools.md`
- `lat.md/navigation.md`
- `lat.md/agent-readiness.md`
- `lat.md/remediation-state.md`
- `lat.md/code-quality-improvements.md`
- root `README.md`, root `CHANGELOG.md`

## Source files read / symbol-traced

- `tools/registry/observability.ts`
- `tools/registry/observe.ts`
- `tools/registry/field-work.ts`
- `tools/registry/insurance.ts`
- `tools/registry/finance.ts`
- `tools/input-schema-fallbacks.ts`
- `tools/registry.ts`
- `tools/registry-types.ts`
- `tools/registry-work-order-planting.ts`
- `tools/registry-work-orders.ts`
- `tools/registry-work-order-activation.ts`
- `runner/tool-validation.ts`
- `runner/dispatcher.ts`
- `engine/timing-curves.ts`
- `engine/phenology.ts`
- `engine/agronomy.ts`
- `engine/crop-zones.ts`
- `engine/crop-completion.ts`
- `engine/water-rights.ts`
- `engine/insurance-engine.ts`
- `engine/programs.ts`
- `engine/finance/lending-night.ts`
- `engine/finance/insurance-night.ts`
- `engine/observe.ts`
- `engine/state/invariants.ts`
- `engine/scoring.ts`

## Checks performed

- All 44 prompt §4 symbol/file pairs exist in current source.
- Production callers: calibratedPlantingYieldFactor→crop-completion.ts:760; calibratedPlantingSoilTempGate→crop-zones.ts:349; crustingEmergenceLossFraction→crop-zones.ts:1445 / observability.ts:2456; replantTriggered→crop-zones.ts:1467; floweringHeatYieldFactor→agronomy.ts:1319; finalPlantingCoverage/FINAL_PLANTING_VOID_FACTOR→crop-completion.ts:769/774; frostPlantingGate→registry-work-order-planting.ts:1179; settleDuePreventedPlanting→lending-night.ts:112; coverageVoidForFilings→insurance-night.ts:247; filedAcreageFor→insurance-engine.ts:656; settlementSweepsNight/insuranceSettlementNight→finance-system.ts:143/124.
- Traced caller-supplied `finalPlantingOverride`: registry-work-order-planting.ts:986-993 → effectData:1066 → crop-completion.ts:768-775 → timing-curves.ts:969-975.
- Registry ownership: `file_acreage_report` is finance.ts:1267 (finance/M/A/E), `get_insurance_status` is observe.ts, `activate_work_order` is scheduler.ts:328.
- Shared path: TOOL_REGISTRY duplicate assertion registry.ts:634-644; providerVisibleTools:736; availableToolsForState:714; validateToolArgs tool-validation.ts:39-70; normalizeToolArgKeys registry-types.ts:325; invokeTool dispatcher.ts:832.

## Limits and unresolved checks

- No runtime probe of dispatcher validation or 365-day terminal state.
- No persona-specific fixed-seed season; on-time-vs-late yield delta not measured.
- Reference artifacts are committed-artifact evidence only.
