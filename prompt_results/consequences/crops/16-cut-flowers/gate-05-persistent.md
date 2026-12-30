# Gate 5 — Persistent

**Verdict: Partially functional** (source-verified).

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool / action and schema | `end_phase` to day 365/730, `harvest_field`, `settle_florist_demand`, `get_flower_enterprise_budget` |
| Registration / availability predicate | Night tick at `phase === 'night'` |
| Handler | `crop-completion.ts#advanceFieldCrop`, `phenology.ts#flowerCutCycleForYear`, `flower-enterprise.ts#flowerDemandRolloverSnapshot` |
| Engine mutation | Day-365 Night: `flowerCutting = flowerCutCycleForYear(cutting, yearIndex + 1, 1)` → `cutsThisYear = 0`, `cycleStartYearIndex = yearIndex + 1`; `writeCarryOverFieldMarker` writes the unharvested row; `withFieldHistoryOncePerCropYear` writes the crop-year history at the final cut |
| Scheduler / Night caller | `agronomy.ts` `advanceFieldCrop` day-365 Night branch |
| Persisted state | `cropStand.flowerCutting`, `fieldHistory[]`, `inventory[].storageQuality.flowerQuality.grade`, `extendedSystems.flowerDemand.settlements[].key`, `storageLossPct`, `lastFlowerDecayOrdinal`, `structures[].condition`, `infrastructure.assets[].failed` |
| Observation / alert | `FLOWER_EXPIRED` at cull; `FLOWER_SETTLEMENT` per settlement key; `get_flower_enterprise_budget` reports persisted `settledBunches` |
| Recovery action | Re-cool, repair, `disposeFlowerLot` |
| Buyer / disposal gate | Persisted `cull` grade survives any outlet (`persistedFlowerSaleGrade`) |
| Ledger / NAV settlement | `flowerDemand.settlements` keys are `${yearIndex}:${cropId}:${day}` and never reset; `valueCents` write-down persists |
| Exact source symbol | `flowerCutCycleForYear` (`phenology.ts:385`), `flowerDemandRolloverSnapshot` (`flower-enterprise.ts`), `persistedFlowerSaleGrade` (`flower-quality.ts`) |
| Evidence class | `source-verified` |

## What survives each boundary

| State | Survives a tick? | Survives a crop-year boundary? | Note |
|---|---|---|---|
| `cutsThisYear` | Yes | **No** — reset to 0 by `flowerCutCycleForYear` | Intended for a continuing stand, but an annual flower stand is never cleared (F-10) |
| `fieldHistory` | Yes | Yes | Written once per crop-year at the final cut; an unharvested stand writes a carry-over row at day 365 Night |
| Failed stand | Yes (`stage: 'failed'`) | Yes | No reclassification at boundary; `advanceCropStandTick` skips a failed stand |
| Cull grade | Yes | Yes | `GRADE_ORDER` index only increases; no Night rewrites `cull` upward |
| Demand settlements | Yes | Yes | `settlements[]` is keyed by year and never pruned; prior years stay queryable |
| Cooler state | Yes | Yes | Structure condition, `failed` flag and operating postings persist |
| Vase-life decay | Yes | Yes | `lastFlowerDecayOrdinal` prevents a same-day double decay on replay; decay continues across year boundary because the ordinal is absolute |
| `flowerCutLabour.postings` | Yes | Yes | Keyed by `${cropId}:${yearIndex}:${cut}[:scope]` |

## Year-boundary defect (F-10)

`advanceFieldCrop` expires only a `perennial` valuation at day 365 Night. A
`cut_flowers` stand that was cut fewer than four times is not cleared: its
`flowerCutting` counter resets to 0 at the boundary, `growingCropValueCents`
re-books `currentCutValue × 4` for year 2, and no seed is debited for the
"second season". Frost at the 2 °C provisional threshold may kill it in a cold
winter, but a mild winter makes it exploitable.
