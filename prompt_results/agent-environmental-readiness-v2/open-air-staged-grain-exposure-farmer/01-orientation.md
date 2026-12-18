# Stage 1 — Orientation

Question: does the harvest readout expose staged-lot cover, moisture and hours before the Night pass?

Docs first: `lat.md/crops.md#Yield and harvest` (harvest creates graded lots and `harvestToInventory`),
`lat.md/machinery-labor.md#Machinery, labor, and stores` (grain carts, bins, prep/bait),
`lat.md/weather.md#Daily weather` (seeded daily rain/RH/temperature available to reads),
`lat.md/finance.md#Night settlement` (Night is the single settlement phase).

Verdict: **PARTIAL** — moisture and wet hours are observable, but staged cover/exposure is not
observable at all, and the one pre-Night loss readout prices the wrong branch.

## What works (source-verified)

- `src/farmbench/tools/registry/observability.ts#get_storage_status` (lines 234–399) is a read-only,
  per-lot tool. It publishes `airTemperatureC`, `relativeHumidityPct`,
  `equilibriumMoisturePct`, and a `lots[]` array with moisture, wet-holding clock and sample-grade
  suspicion for every grain lot.
- `src/farmbench/engine/drying.ts#grainStorageRiskReadout` (lines 1755–1843) is the shared builder:
  it returns `lotId`, `moisturePct`, `wetHoldingHours`, `wetHoldingLimitHours`,
  `mycotoxinRiskIndex`, `siloHeatingRisk`, `nextDaySpoilagePct`, `sampleGradeSuspected`, `status`.
  It is reused by `src/farmbench/engine/observe-views-slices.ts` (lines 184–261), so the observation
  slice carries `storageStructureId` (omitted when unstored — line 197), `moisturePct`,
  `wetHoldingHours`, `wetHoldingLimitHours`, `mycotoxinRiskIndex`, `siloHeatingRisk`.
- `src/farmbench/engine/observe-views.ts` (lines 1326–1364) publishes a grain sales-view per lot
  with moisture, wet hours, grade, quotes, and `enablingTool: 'sell_spot'`.
- The Night writer distinguishes staging from bins: `src/farmbench/engine/market-system.ts` lines
  646–650 compute `stagedOutdoor` from `!stored || structure === undefined || capacity-unit
  mismatch`, and line 653 checks `wetHoldingLimitHours` for a harvested wet clock. So the state
  needed to *infer* staging exists (a missing/mismatched `storageStructureId`), even though it is
  not published as a named flag.
- `src/farmbench/tools/registry/storage.ts#storageToolEntries` exposes `store_grain` (lines
  2407–2634), `manage_storage action=prep_bin/bait/move/aerate/dry_batch` (lines 2344–2406), so an
  agent can act on a staged lot once it knows it is staged.

## What is broken or missing for an AI agent

1. **No cover or exposure state to read.** There is no `covered`/`tarp`/`verminControl` field on an
   inventory lot (`src/farmbench/engine/state/types.ts` and `state/storage-state.ts` have none) and
   no tool writes one. A grep of `src/farmbench/tools` finds no covering tool. The agent cannot
   answer "is this staged lot covered?" because the question is not representable. (F1)
2. **The pre-Night spoilage readout prices the wrong branch.**
   `src/farmbench/engine/drying.ts#grainStorageRiskReadout` lines 1798–1809 compute
   `nextDayLoss = wetBinSpoilageBu(lot.quantity, 24, WET_BIN_SPOILAGE_RATE_PER_HOUR)` for **every**
   grain lot, with no staged check and no prep multiplier. A staged dry lot is actually charged
   `openAirExposureLossBu(qty, 1, 0.001, 1, 1.5, 1.4)` ≈ 0.21%/night, but the readout reports the
   wet-bin figure ≈ 2.4%/night — roughly 11× too high. The agent is misled about the magnitude,
   though the direction (bin it promptly) is right. (F2)
3. **No named `stagedOutdoor` / `exposureLossBuTonight` field.** The agent must infer staging from
   an *absent* `storageStructureId` (observability slice line 197) and compute the loss itself;
   `openAirExposureLossBu` is exported in the public engine barrel but is not a tool. (F2)
4. **The `manage_harvest` readout is about logistics, not staged lots.**
   `src/farmbench/tools/registry/harvest-logistics.ts#harvestLogisticsToolEntries` lines 111–131
   return carts, crews, straw fates, alerts, and harvest summaries — no per-lot moisture, hours,
   cover, or exposure. The "harvest readout" for staging is really `get_storage_status`/observe. (F2)
5. **Weather is not threaded into the reader.** `get_storage_status` computes air temperature and RH
   (lines 254–270) but uses them only for `equilibriumMoisturePct` (aeration), never for staged
   exposure. (F3)

## Exact fixes

- `src/farmbench/tools/registry/observability.ts#get_storage_status` and
  `src/farmbench/engine/drying.ts#grainStorageRiskReadout`: add `stagedOutdoor: boolean`,
  `coverState` (once F1 adds it), `exposureLossBuTonight`, and `lossBranch: 'staged'|'wet-bin'|'bin'`.
  Derive `exposureLossBuTonight` by calling the *same* `grainNightShrinkLoss` used at Night.
- `src/farmbench/engine/drying.ts#grainStorageRiskReadout` lines 1798–1809: branch the
  `nextDaySpoilagePct` estimate on staging/prep (wet-bin for wet lots, open-air for staged dry lots,
  prepped decay for binned lots) instead of the unconditional wet-bin call.
- `src/farmbench/tools/registry/harvest-logistics.ts#harvestLogisticsToolEntries` status action:
  include a `stagedLots[]` projection (lot id, moisture, hours, cover, exposure loss) so the
  harvest readout answers the question directly.
- Keep `get_storage_status` read-only; route any new estimate through the Night authority so the
  displayed number cannot drift from settlement.

Evidence: source-verified. No runtime dispatcher probe was run.
