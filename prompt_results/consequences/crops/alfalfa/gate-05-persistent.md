# Gate 5 — Persistent

**Gate verdict: Partial (Not functional for the central zoned multi-year case).** The whole-field perennial inherits across the year boundary and expires on a documented 4-year clock; the default zoned stand does not survive its own first harvest.

## Trace tuple

| Element | Trace |
|---|---|
| Public tool/action and schema | `harvest_field`, `plant_field`, `manage_forage`, `terminate_work_order`, `end_day`/`advance_one_day` |
| Registration/availability predicate | phase-gated M/A/E |
| Handler | `applyHarvestCompletion` / `harvestZone`; `advanceFieldCrop` in agronomy |
| Engine mutation | Whole-field: `applyHarvestFieldChanges` perennial branch keeps `cropStand` with `stage:'planted'`, `gddAccrued:0`, `cumulativeQuality:1`, `cutIndex+1` (`crop-completion-harvest.ts:429-451`). Zoned: `harvestZone` removes `cropStand` and sets `standStatus:'fallow'` for every non-flower crop (`crop-zones.ts:1476-1479`). |
| Scheduler/Night caller | `advanceFieldCrop` runs each agronomy tick; day-365 night expiry (`crop-completion.ts:1871-1879`) and the matching uptake guard (`agronomy.ts:1413-1418`) |
| Persisted state | `field.cropStand` (plantingYear, cutIndex, valuation), `field.fieldHistory`, `forage.lots` |
| Observation/alert | Stand card shows `standLifeYears`/`expectedCutsPerYear` (`observability.ts:1005-1018`); no expiry notice exists. |
| Recovery action | none after deletion; replant only |
| Buyer/disposal gate | n/a |
| Ledger/NAV settlement | Perennial stand in the `perennialStands` NAV bucket each Night until expiry; the bucket silently drops at expiry. |
| Exact source symbols | `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestFieldChanges`; `src/farmbench/engine/crop-zones.ts#harvestZone`; `src/farmbench/engine/crop-completion.ts#advanceFieldCrop`; `src/farmbench/engine/crop-valuation.ts#perennialStandValueCents` |
| Evidence class | source-verified |

## Year-boundary checks (day 365 → year 2 … 4)

| State item | Whole-field path | Zoned path |
|---|---|---|
| Stand age / plantingYear | Survives (never cleared) | Stand already deleted at cut 1; nothing to inherit |
| Thinning / stand-age factor | Re-priced each tick from plantingYear | Never applied to zone stands |
| Missed cuts | Not recorded; `UNHARVESTED_HISTORY_MARKERS` has no alfalfa entry (`field-history.ts:689-693`) | Same |
| Winterkill | No mechanic | No mechanic |
| Bale state | `ForageLotRecord` persists across years with `harvestedYearIndex/Day`; spoilage continues | Same |
| Rotation legacy | `field.fieldHistory` row survives | `zone.priorCropHistory` survives (but successor gets no quality credit) |
| Receivables / ledger | Persistent ledger; no alfalfa-specific receivable | Same |
| Stand value in NAV | Declines with remaining life; drops to zero at expiry | Always zero (`zoneValuationFor` kind `annual`) |

## Notes

- The 4-year expiry is the one documented year-boundary rule and it is silent: no notice names the stand about to expire, so an agent sees NAV fall with no cause line.
- `perennialStandValueCents` (whole-field) requires `terms.kind === 'perennial'`; the zoned valuation is `kind:'annual'`, so the perennial NAV bucket never receives a zoned alfalfa stand (`crop-zones.ts:461-477`).
- A 730-day horizon is required to observe two full stand years; it was not executed (no runtime authorized), so this table is a source derivation, not a replay result.
