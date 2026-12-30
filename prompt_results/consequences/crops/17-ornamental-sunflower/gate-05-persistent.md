# Gate 5 — Persistent

Gate question: do cut counter, rotation history, failed stand, cull grade, demand settlements and
cooler stamps survive their documented ticks/phases/years?

Run identity: seed `1` (repeats `2`, `3`), `standard`, `full`/`herd`, `baseline`, `pragmatist`,
365 days; 730 days for the year-boundary row. Evidence: `source-verified` unless marked.
No runtime probe.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool / action and schema | `harvest_field`; `manage_storage action=hold_flowers`; `sell_direct`; `settle_florist_demand`; `plant_field`; `terminate_crop` |
| Registration / availability predicate | readiness gate `flowerStandHarvestReady`; cooler gate; demand headroom; `settle_florist_demand` once key |
| Handler | `applyFlowerHarvestCompletion`, `harvestZone`, `holdFlowers`, `settleFloristDemand`, `advanceStoredCropQuality`, `advanceFlowerEnterpriseNight` |
| Engine mutation | `cropStand.flowerCutting`; `fieldHistory`; `inventory` lots; `storageQuality.flowerQuality`; `extendedSystems.flowerDemand.settlements`; `extendedSystems.flowerCutLabour` |
| Scheduler / Night caller | `advanceFieldCrop` year-boundary `flowerCutCycleForYear` (`crop-completion.ts:1889`); `advanceStoredCropQuality` per Night; `advanceFlowerEnterpriseNight` per Night |
| Persisted state | `cutsThisYear`, `cycleStartYearIndex`, `expectedCutsPerYear`, `fieldHistory`, `flowerQuality`, `storedYearIndex/Day`, `lastFlowerDecayOrdinal`, settlement `key` |
| Observation / alert | field view `flowerCutting`; `FLOWER_EXPIRY_DEADLINE`/`FLOWER_EXPIRED`; `FLOWER_SETTLEMENT`; `flowerDemandRolloverSnapshot` |
| Recovery action | replant; next crop year's cut; cooler repair; disposal |
| Buyer / disposal gate | persisted grade survives; cull grade refused by florist channel |
| Ledger / NAV settlement | settled cash/labour persist across replay and rollover; carryover marker affects next-year planting |
| Exact source symbols | `flowerCutCycleForYear` (`phenology.ts:385`), `flowerStandHarvestReady` (`:406`), `advanceFieldCrop` (`crop-completion.ts:1878-1945`), `withFieldHistoryOncePerCropYear` (`field-history.ts:92`), `flowerDemandRolloverSnapshot` (`flower-enterprise.ts:780`) |
| Evidence class | `source-verified`; catalog facts `committed-artifact` |

## Persistence proof per state

| State | Survives | Evidence / caveat |
|---|---|---|
| `flowerCutting.cutsThisYear` | ticks and phases within the crop-year; `cycleStartYearIndex` keys the year; yearly renewal via `flowerCutCycleForYear` and day-365 `advanceFieldCrop` | Renewal is documented; **F-07** annual stand itself is not cleared at rollover |
| `fieldHistory` | appended on final cut once per crop-year (`withFieldHistoryOncePerCropYear`); unharvested carry-over marker at day 365 | survives rollover and feeds next-year planting fitness |
| Failed stand | `stage:'failed'` persists (`crop-kill-gates`), harvest gate rejects; user must terminate/replant | no silent reset |
| Cull grade / vase life | `storageQuality.flowerQuality.grade`, `remainingVaseLifeDays`, `lastFlowerDecayOrdinal` persist across ticks | `persistedFlowerSaleGrade` always returns worst of stamped/snapshot |
| Demand settlements | `extendedSystems.flowerDemand.settlements` keyed `${yearIndex}:${cropId}:${day}`; `flowerDemandHeadroom` filters by `yearIndex` | old-year rows remain but do not credit a new year |
| Cooler stamps | `storageStructureId`, `storageQuality.holdingTempC/RhPct`, `storedYearIndex/Day` | failed-cooler stamp forces cull settlement via `flowerLotHoldingFailed` |
| Rotation history | `fieldHistory` predecessor persists | F-05 interval gap; F-07 stand carry-over |
| Night notice ids | `NOTICE-FLOWER-EXPIRY-${lot.id}` / `NOTICE-FLOWER-SETTLEMENT-${key}` (`recordNightNotice` upserts) | no twin notices on replay |

## Gaps

- **F-07**: an annual (`stand_life_years: 1`) stand survives the crop-year boundary and receives a
  fresh 3-cut allowance; this is the main 730-day persistence caveat.
- **F-06**: old stand damage fields persist into the next cut cycle (a persistence of the wrong
  state).
- **F-11**: `frostDamagePct` persists but the provisional flag is not disclosed for annuals.

## Status

- Evidence class: `source-verified`
- Runtime probe: not performed
- Outcome: **Partially functional** — the intended persistent state is present, but F-07 (annual
  stand carry-over) and F-06 (stale damage) are persistence defects.
