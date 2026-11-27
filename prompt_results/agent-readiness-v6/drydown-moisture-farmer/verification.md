# Verification

Documents and symbols consulted for the dry-down/moisture persona.

**Audit frame:** seed: not probed (source-only) · rulesetId: `standard` (root README default) · opening scenario id: not probed · horizon: 365 days

## Evidence classes used

- **source-verified** — derived by direct reads of current `src/` files in this snapshot.

- **committed-artifact** — root README/CHANGELOG or published reference files; dated evidence only.

- **historical** — earlier audit folders, consulted only as leads after source analysis.

- **runtime-probed** — none; no probe was authorized or performed.

## Design documents read

- `lat.md/crop-operations.md`
- `lat.md/crops.md`
- `lat.md/weather.md`
- `lat.md/marketing-channels.md`
- `lat.md/events-markets.md`
- `lat.md/finance.md`
- `lat.md/scoring.md`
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

- `tools/registry/storage.ts`
- `tools/registry/observability.ts`
- `tools/registry/field-work.ts`
- `tools/registry/logistics.ts`
- `tools/registry/markets-tool-sell-spot.ts`
- `tools/input-schema-fallbacks.ts`
- `tools/registry.ts`
- `runner/tool-validation.ts`
- `runner/dispatcher.ts`
- `engine/drying.ts`
- `engine/harvest-moisture.ts`
- `engine/calibrated-weather.ts`
- `engine/harvest.ts`
- `engine/crop-completion.ts`
- `engine/storage-logistics.ts`
- `engine/market-system.ts`
- `engine/market-sale-paths.ts`
- `engine/markets.ts`
- `engine/lender.ts`
- `engine/observe.ts`
- `engine/state/invariants.ts`
- `engine/scoring.ts`

## Checks performed

- All 43 prompt §4 symbol/file pairs exist.
- Caller search: estimateDrying→storage.ts:1375; dryGrainLot→storage.ts:707/833; planDryerBatch/dryerBatchFuelGallons→storage.ts:655 and automation-effects.ts:407/417; aerateGrainLot→storage.ts:984; mycotoxinRiskIndex→bin-entry.ts:149/drying.ts:824/observe-views.ts; grainNightShrinkLoss→market-system.ts:419; calibratedDrydownRatePctPerDay→harvest-moisture.ts:249; soybeanShatterBushelsPerAcre→crop-completion.ts:1656.
- `resolveAerationHumidity` (harvest-moisture.ts:323) has no production caller; `storageAirForDay` (storage-logistics.ts:213-243) ignores caller overrides.
- Dryer hard cap verified at drying.ts#planDryerBatch:616-625; `ignoredDryerArgs` at storage.ts:623-629; partial-capacity reason at storage.ts:955-974.
- `moistureDiscountCents` is preview-only (observability.ts:1771; logistics.ts:1982-1985); cash dockage comes from buyer terms.

## Limits and unresolved checks

- No runtime probe of partial-capacity retries, double-drying guards or terminal lot quantities.
- No persona-specific 365-day profitability measurement.
