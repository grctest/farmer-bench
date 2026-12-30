# Stage 9 — Interaction with crops, livestock and storage

**Stage verdict: Fully functional — grade aging, mycotoxin gate and bin-entry safety are live; the entry gate requires a hired standby observer.**

## Evidence matrix

| Check | Result | Source | Evidence |
|---|---|---|---|
| days in store degrade persisted grade | yes — `ageStoredGrainGradesNight` at Night | `market-system.ts:235-276`, `:771`; `crop-quality.ts:3022` | source-verified |
| `advanceStoredCropQuality` runs for root/forage/flower | yes — agronomy Night pass; grain handled by market pass | `agronomy.ts:2401`; `crop-quality.ts:1319` | source-verified |
| grade thresholds US1→US2 60d, US3 120d, sample 240d; `storage_sensitive` ×1.5 | yes | `crop-quality.ts:3022-3048` | source-verified |
| mycotoxin ≥50 → `sample` at every outlet | yes — `effectiveGradeForLot` (`drying.ts:1474`, check `:1547-1560`) used by all sale paths | `markets.ts:882`; `market-channels.ts:212`; `logistics.ts:1870` | source-verified |
| shares the same grade gates as other outlets | yes — one `settledLotPriceCents`/`spotQuoteForLot` authority | `markets.ts:1058` | source-verified |
| mixing damage apportioned by `binMixingSpoilageShare` | yes at Night (see F-09) | `drying.ts:729`; `storage-logistics.ts:1380` | source-verified |
| feed diversion cannot duplicate bushels | yes — livestock feed consumes the same inventory lot | `market-sale-paths.ts` `haulReservedQuantity`; inventory debit | source-verified |
| `binEntryAllowed` refuses O2 <19.5 % | yes | `drying.ts:1946-1958` | source-verified |
| refuses crusted grain, no harness, no observer | yes — `crustedGrain` = wet-holding exceeded (`bin-entry.ts:207-210`); harness from PPE stock / harness lot; observer from a hired worker | `bin-entry.ts:63-117`; `drying.ts:1946` | source-verified |
| specific non-destructive rejection code | `ENTRY_DENIED` / `STORAGE_ENTRY_REFUSED` with reasons + notice | `bin-entry.ts:250-260`; `infrastructure-assets.ts:2400-2415` | source-verified |
| owner can self-observe | no — observer must be a hired, available worker | `storage.ts:1155-1186` | source-verified (design) |

## Trace

| Link | Symbol |
|---|---|
| Public tools | `manage_storage action=enter_bin`, `assign_bin_observer`; sale tools (`sell_spot`, `settle_elevator`, …) |
| Handler | `enterBin` (`storage.ts:1034`), `assignBinObserver` (`:1135`) |
| Engine | `resolveBinEntrySafety`, `performBinEntry`, `authorizeStorageEntry`, `binEntryAllowed`, `effectiveGradeForLot`, `grainGradeAfterStorageDays` |
| Night caller | `market-system.ts` grade aging (`:771`), co-storage risk (`:776`) |
| Persisted | `lot.grade`, `lastMarketGradeAgeOrdinal`, `coStoredMateRiskIndexes`, `extendedSystems.binEntries`, `binEntrySafety`, `binEntries` bounded 40 |
| Observation | `get_storage_status` sample-grade suspicion; entry `reasons`; `STORAGE_ENTRY_REFUSED` notice |
| Ledger/NAV | sale reprices at effective grade; bin entry has no fee, refused entry is non-destructive |
| Gaps | none material; note the hired-observer requirement |

## Notes

- The shared refusal is non-destructive: a denied entry returns the original
  state plus a notice (no $50 incident cost).
- `binDustFireRisk` reuses the mycotoxin curve and the persisted atmosphere
  reading, so dust/fire risk approximates mold risk.
