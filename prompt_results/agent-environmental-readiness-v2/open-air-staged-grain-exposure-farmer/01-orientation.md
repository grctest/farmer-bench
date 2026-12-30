# Stage 1 — Orientation

## Scope

Does the harvest readout expose staged-lot cover, moisture and hours before the
Night pass?

## What exists (source-verified)

- `get_storage_status` (`src/farmbench/tools/registry/observability.ts#getStorageStatus`)
  builds one row per inventory lot through
  `preSaleStorageRiskView` → `grainStorageRiskReadout`
  (`src/farmbench/engine/drying.ts#grainStorageRiskReadout`). A grain row carries
  `moisturePct`, `wetHoldingHours`, `wetHoldingLimitHours`, `mycotoxinRiskIndex`,
  `siloHeatingRisk`, `sampleGradeSuspected`, `nextDaySpoilagePct` and a `status`.
  It does not carry a staged/outdoor flag, a cover or vermin-control flag, or a
  projected open-air loss.
- `get_observation` publishes `Observation.storage` built by
  `buildStorageObservation` (`src/farmbench/engine/observe-views-slices.ts`). The
  lot slice is filtered by `storedLots = lots.filter(lot =>
  lot.storageStructureId !== undefined || handlingClass === 'produce')` (line
  307), so an unstored lot never appears even when it carries a
  `storageQuality` record.
- `manage_harvest action=status`
  (`src/farmbench/tools/registry/harvest-logistics.ts`) returns carts, crews,
  straw fates, alerts and the bounded `harvestSummaries` recap. It carries no
  live lot state, moisture, clock or staging exposure.
- `Observation.clock` gives the current phase, but nothing on the lot says how
  many hours remain before the Night shrink runs.

## Runtime evidence (`runtime-probed`, seed 1)

Source: `probes/probe-orientation.seed1.ts` / `.out` (clock day 210 evening,
weather 19.9 °C). Lots: staged dry, staged wet (6 h of 24 h), staged with a
`storageQuality` record, binned dry, binned wet (14 h of 24 h).

| Readout | Staged dry | Staged wet | Binned dry | Binned wet |
|---|---|---|---|---|
| In `get_storage_status.lots` | yes | yes | yes | yes |
| In `Observation.storage.lots` | **no** | **no** | yes | yes |
| `moisturePct` | 14.5 | 22 | 14.5 | 22 |
| `wetHoldingHours` / limit | 0 / null | 6 / 24 | 0 / null | 14 / 24 |
| `nextDaySpoilagePct` | **3** | 3 | 3 | 3 |
| staged / cover / vermin field | none | none | none | none |

Probe-derived readout key sets show no key matching
`stage|outdoor|cover|vermin|exposure|hoursTo|nextNight` in either readout.
`nextDaySpoilagePct` is computed unconditionally as
`wetBinSpoilageBu(quantity, 24, WET_BIN_SPOILAGE_RATE_PER_HOUR)` in
`grainStorageRiskReadout` (drying.ts line 1881) regardless of moisture, storage
state or bin prep, so a dry staged lot is told to expect 3% next-day loss when
the Night pass will charge it 0.26%.

## What works

- Moisture is visible for grain lots through both `get_storage_status` and
  `Observation.storage.lots` (when the lot is binned).
- The wet-holding clock (`wetHoldingHours` / `wetHoldingLimitHours`) is visible
  in both readouts and advances on every phase tick.
- The phase clock and daily forecast are visible, so an agent can reason about
  the next Night on its own.

## What is broken or missing for an AI agent

1. **No staged-lot orientation.** Neither readout marks a lot as staged
   outdoors, so an agent cannot tell from a read whether a lot will be priced by
   the open-air path at the next Night.
2. **Staged lots are invisible in the observation slice.** A freshly harvested
   lot (harvest appends it without `storageStructureId` —
   `src/farmbench/engine/crop-completion-harvest.ts` around line 1709) does not
   appear in `Observation.storage.lots` until it is stored. The agent has to
   call `get_storage_status` or `get_inventory` to see it at all.
3. **No cover / vermin-control readout** because no such state exists (see
   F-01). The lens cannot express "is this pile covered?"
4. **Misleading `nextDaySpoilagePct`.** It always reports the wet-bin rate
   (3%) and does not read the actual branch (staged dry 0.26%, wet 2.96%,
   prepped bin 0.06%).
5. **No hours-to-Night readout.** Only the phase clock is published; there is no
   `hoursUntilNightPass` on a lot.

## Evidence class

- `runtime-probed` for the readout table and absence checks (probe output in
  `probes/probe-orientation.seed1.out`).
- `source-verified` for the helper bodies and the observation filter.

## How to fix

- Add `stagedOutdoor`, `nextNightExposureBu`/`Pct`, `coverState` and
  `verminControlState` to `grainStorageRiskReadout` and to the
  `Observation.storage.lots` rows, computed from the same predicate the Night
  pass uses (`src/farmbench/engine/market-system.ts` line 667).
- Include unstored grain lots in `Observation.storage.lots`; the slice exists to
  answer "what is about to shrink tonight?" and an unstaged lot is exactly that.
- Compute `nextDaySpoilagePct` by calling the same branch selection as
  `grainNightShrinkLoss` instead of hard-coding the wet-bin rate.

