# Stage 2 — Nightly aging

Question: does `advanceStoredCropQuality` actually run each night and mutate stored lots?

## Evidence matrix

| Item | Symbol | Evidence | Class |
|---|---|---|---|
| Nightly caller | `agronomy.ts:2137-2144` | `context.completedClock.phase === 'night' ? advanceStoredCropQuality(state.inventory, clock, state.structures) : state.inventory` | source-verified |
| Writer | `crop-quality.ts#advanceStoredCropQuality` (line 1218) | Maps lots, regrades and shrinks, filters zero-quantity lots (line 1591). | source-verified |
| Precondition | `crop-quality.ts:1322-1329` | Returns the lot unchanged unless `storageQuality` has `storability`, `storedYearIndex` and `storedDay`. | source-verified |
| Elapsed gate | `crop-quality.ts:1330-1332` | `elapsed = currentOrdinal - storedOrdinal`; no change when `<= 0`. | source-verified |
| Second writer | `market-system.ts#ageStoredGrainGradesNight` (line 199) called at `market-system.ts:624` | Ages `bu` lots that have a storage clock but no `storability`. | source-verified |
| Storage clock at harvest | `crop-completion-harvest.ts:1470-1490` | `storedYearIndex/storedDay/storability` stamped only for barley harvested above its safe moisture. | source-verified |
| Specialty/oilseed clock | `crop-quality.ts#harvestQualityOverlay` (845, 946, 973, 1003, 1039) | Potato, sugar beet, alfalfa, flowers, produce and oilseeds get a storage-quality record. | source-verified |
| Grain store tool | `storage.ts#store_grain` (tool order 26) | Assigns `storageStructureId`; no `storageQuality`/storage-clock write observed in the handler. | source-verified |

## Trace

The nightly call is real and runs in the Night phase of the agronomy pass. For a lot that
carries a storability record it ages the lot in place, updates `storageLossPct`, and drops the
lot when quantity reaches zero, which keeps the daily-totals invariant safe. A second Night
writer (`ageStoredGrainGradesNight`) is also live and handles bushel lots that have a storage
clock but no storability record.

The weakness is upstream of both writers: the storage clock (`storedYearIndex`, `storedDay`)
is written at harvest only for wet barley and for the specialty/oilseed overlay branches, and
`store_grain` does not stamp it. An ordinary dry corn lot therefore reaches both writers with
`storageQuality === undefined` and is returned unchanged forever.

## Verdict: Functional for recorded lots, gap for ordinary grain

See finding F17-1 (storage-clock coverage) and F17-4 (two writers, one intent).
