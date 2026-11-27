# Verification

Documents and symbols consulted for the combine-settings persona.

**Audit frame:** seed: not probed (source-only) · rulesetId: `standard` (root README default) · opening scenario id: not probed · horizon: 365 days

## Evidence classes used

- **source-verified** — derived by direct reads of current `src/` files in this snapshot.

- **committed-artifact** — root README/CHANGELOG or published reference files; dated evidence only.

- **historical** — earlier audit folders, consulted only as leads after source analysis.

- **runtime-probed** — none; no probe was authorized or performed.

## Design documents read

- `lat.md/crop-operations.md`
- `lat.md/machinery-labor.md`
- `lat.md/crops.md`
- `lat.md/weather.md`
- `lat.md/scheduler.md`
- `lat.md/finance.md`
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

- `tools/registry/field-work.ts`
- `tools/registry/machinery.ts`
- `tools/registry/machinery-configure.ts`
- `tools/registry/machinery-repair.ts`
- `tools/registry/machinery-logistics.ts`
- `tools/registry/shop.ts`
- `tools/registry-work-order-harvest.ts`
- `tools/registry-work-orders.ts`
- `tools/registry-work-order-activation.ts`
- `tools/input-schema-fallbacks.ts`
- `tools/registry.ts`
- `runner/tool-validation.ts`
- `runner/dispatcher.ts`
- `engine/harvest.ts`
- `engine/machinery.ts`
- `engine/machinery-system.ts`
- `engine/crop-completion.ts`
- `engine/scheduler/machine-capability.ts`
- `engine/harvest-moisture.ts`
- `engine/work-windows.ts`
- `engine/soil.ts`
- `engine/workforce.ts`
- `engine/calibrated-livestock.ts`
- `engine/observe.ts`
- `engine/state/invariants.ts`
- `engine/scoring.ts`

## Checks performed

- All 47 prompt §4 symbol/file pairs exist.
- Caller search: combineLossFromSettings→crop-completion.ts:1873; combineRotorLossPct/crackedGrainDockPct→machinery-system.ts:1225/1229; headerMismatchOutcome→machine-capability.ts:710 and harvest.ts:580; rockIngestionOutcome→crop-completion.ts:1897; axleLimitLb current owner calibrated-livestock.ts:499 with live callers scheduler/index.ts:467 and registry-work-order-activation.ts:584.
- No double count: `harvestToInventory` sets `combineLossApplied:true` (crop-completion.ts:2217) and machinery-system.ts:1236 skips flagged lots.
- `harvest_field` declares no `inputSchema` in field-work.ts:343-350; bounds enforced in registry-work-order-harvest.ts:354-395.
- `mismatchOverride` is caller-supplied (registry-work-order-harvest.ts:219-252) and priced through `headerMismatchOutcome`.

## Limits and unresolved checks

- No runtime probe of machine wear/breakdown/recovery or terminal loss-adjusted bushels.
- No persona-specific 365-day profitability measurement.
