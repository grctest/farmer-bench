# Findings and fixes — flower cooler

Every finding is re-derived from current source in this run. Evidence classes: **source-verified** (read from `src/`). No finding rests on a prior audit or a runtime probe.

| Id | Severity | Title | Evidence |
| --- | --- | --- | --- |
| FC-C1 | Critical | Building the cooler prices it twice, minting 500,000c of NAV | source-verified |
| FC-C2 | Critical | Selling the structure strands the linked asset, retains NAV and crashes a rebuild | source-verified |
| FC-H1 | High | A failed cooler asset does not accelerate spoilage | source-verified |
| H-01 | High | Overdue days add a full year after any prior-year inspection | source-verified |
| H-02 | High | Storm damage stamps the catalog event id, so each event family charges once per run | source-verified |
| L-01 | Low | Inspection RNG draw omits the year | source-verified |
| FC-L1 | Low | Operating cost is charged on a failed or empty cooler | source-verified |
| FC-L2 | Low | Holding setpoints are engine-fixed; no warm-hold correction action exists | source-verified |

---

## FC-C1 (Critical) — Building the cooler prices it twice, minting 500,000c of NAV

**Evidence.** `buildFlowerCoolerStructure` posts 400,000c cash and appends a structure with `fullResaleValueCents: 500_000` (`src/farmbench/engine/infrastructure-assets.ts:596-645`) plus an infrastructure asset whose NAV basis is `infrastructureRegistrationCostCents('flower_cooler') = 400_000` (`src/farmbench/engine/infrastructure-service.ts:92`). `collectRawSums` sums both into the structures bucket (`src/farmbench/engine/scoring.ts:818-830`; structure basis `:454-460`).

**Impact.** Total NAV rises by 500,000c on a 400,000c purchase (holding basis), which is a score mint and makes every downstream margin meaningless. The structure alone is already priced 100,000c above its cost.

**Fix.** One physical asset, one NAV carrier: either price the linked asset at zero in `infrastructureAssetNavValueCents` (keeping it for failure/inspection) and let the structure carry the mark, or reduce the structure basis to the residual. Align the carrier with the 400,000c cost. Add an invariant that a structure and its `infrastructureAssetId` cannot both contribute NAV.

**Regression.** Positive: building changes NAV by at most zero (cost basis) and `structures` equals the single carrier. Negative: repair still writes the one carrier down and restores it.

## FC-C2 (Critical) — Selling the structure strands the linked asset, retains NAV and crashes a rebuild

**Evidence.** `sell_structure` removes the `structures[]` entry, clears housing/lay-up/protected seams and pays proceeds (`src/farmbench/tools/registry/structures.ts:173-337`); neither it nor `clearProtectedStructureSeams` (`src/farmbench/engine/protected-cultivation.ts:173-202`) removes the linked `flower_cooler_asset`. `buildFlowerCoolerStructure` then throws `RangeError` on the retained asset id (`src/farmbench/engine/infrastructure-assets.ts:588-595`), uncaught by the handler (`tools/registry/structures.ts:383-420`).

**Impact.** After an empty-cooler sale the asset keeps ~400,000c NAV and status presence with no structure (a ghost asset that can still be repaired for cash), and the next build is a harness fault. The invariant hub does not relate assets to structures, so it passes.

**Fix.** Remove the linked asset in the structure-removal path (filter `extendedSystems.infrastructure.assets` by `structure.infrastructureAssetId ?? structure.id`) and re-apply service derates; add an invariant for orphaned linked assets.

**Regression.** Positive: after the sale, NAV is cash + proceeds, no asset remains, and a rebuild succeeds. Negative: unrelated assets are untouched and a loaded cooler still refuses sale.

## FC-H1 (High) — A failed cooler asset does not accelerate spoilage

**Evidence.** `flowerCoolerSpoilageFactor` reads only structure condition (`src/farmbench/engine/infrastructure-assets.ts:1192-1196`), and the decay path's `holdingMode` also keys on condition > 20 (`src/farmbench/engine/crop-quality.ts:1262-1290`). A failed asset sits at condition 85 after failure (`infrastructure-assets.ts:3247-3255`), while `flowerCoolingGate`/`flowerLotHoldingFailed` do read the asset's `failed` flag (`:435-481`, `:558-580`).

**Impact.** The advertised "failed cooler spoils bunches faster" is dead for the normal failure case; only a storm-wrecked structure below 20 condition accelerates decay.

**Fix.** Use the single service predicate in the decay path: set `holdingMode: 'no_cooler'` and a spoilage factor > 1 when the linked asset is failed (or pass the asset into `flowerCoolerSpoilageFactor`).

**Regression.** Positive: with a failed linked asset at structure condition 100, one Night loses materially more vase life/grade than with a healthy asset. Negative: a healthy cooler keeps 1× decay.

## H-01 (High) — Overdue days add a full year after any prior-year inspection

**Evidence.** `infrastructureOverdueDays` (`src/farmbench/engine/infrastructure-service.ts:103-115`) never reads `lastInspectedDay`, so an asset inspected on its due day is 365 days overdue at the next due day; both risk paths and the status readout consume it.

**Fix.** Anchor to the inspection date, or add the year term only when no inspection is recorded.

**Regression.** Positive: 0 overdue at the next due day after an inspection. Negative: never-inspected keeps its accumulation.

## H-02 (High) — Storm damage stamps the catalog event id, so each event family charges once per run

**Evidence.** `applyStructureWeatherDamage` skips on `lastStormDamageEventId === input.eventId` and stamps it (`src/farmbench/engine/infrastructure-assets.ts:1381`, `:1410`); `events.ts:1192-1198` passes the catalog definition id, not the occurrence id (`state/record-state.ts:127-139`). Nothing clears the stamp.

**Fix.** Stamp the occurrence id (keep the definition id for the hail-swath branch) or clear the stamp on repair/construct.

**Regression.** Positive: two occurrences of one family both damage. Negative: replaying one occurrence is a no-op.

## L-01 (Low) — Inspection RNG draw omits the year

**Evidence.** `uniform(seed, 'machinery', clock.day, \`infrastructure:${assetId}\`, 0)` (`infrastructure-assets.ts:920-926`) versus the year-aware Night draw (`:3240-3246`).

**Fix.** Include `yearIndex` in the inspection phase coordinate.

**Regression.** Positive: same day in two years yields different draws for different risk states. Negative: same seed/day/year stays deterministic.

## FC-L1 (Low) — Operating cost is charged on a failed or empty cooler

**Evidence.** `postFlowerCoolerOperatingCost` loops every bunch structure and posts energy/handling without checking condition, failure or load (`src/farmbench/engine/infrastructure-assets.ts:687-731`).

**Fix.** Scale or skip the charge from the same service predicate (and optionally the held-bunch load), keeping the once-key.

**Regression.** Positive: a failed cooler posts no energy charge (or a published standby amount) and a loaded serviceable one posts the full charge. Negative: a replay posts once.

## FC-L2 (Low) — Holding setpoints are engine-fixed; no warm-hold correction action exists

**Evidence.** `holdFlowers` writes the build-spec 3.5 °C/92.5% and ignores caller setpoints (`src/farmbench/tools/registry/storage.ts:1806-1855`); no tool changes structure setpoints.

**Fix.** If warm-hold control is intended, add a bounded setpoint action with a cost and persisted record; otherwise document that setpoints are fixed and repair is the only correction.

**Regression.** Positive: a setpoint action changes the persisted hold and the decay input. Negative: without it the values stay 3.5/92.5.
