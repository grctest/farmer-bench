# Findings and fixes — pump

Every finding is re-derived from current source in this run. Evidence classes: **source-verified** (read from `src/`), **committed-artifact** (checked-in test/reference, never re-executed). No finding rests on a prior audit or a runtime probe.

| Id | Severity | Title | Evidence |
| --- | --- | --- | --- |
| H-01 | High | Overdue days add a full year after any prior-year inspection | source-verified |
| H-02 | High | Storm damage stamps the catalog event id, so a pump takes each event family once per run | source-verified |
| H-03 | High | Night pump exposure is notice-only; a bound irrigation order still delivers water | source-verified |
| M-01 | Medium | Registration enforces neither the 100-asset cap nor a real field id | source-verified |
| M-02 | Medium | Persisted general field service derate has no reader | source-verified |
| M-03 | Medium | A completed construct order does not restore the asset without a second tool call | source-verified |
| L-01 | Low | Inspection RNG draw omits the year | source-verified |
| L-02 | Low | Storm notice write-down excludes infrastructure-asset cents | source-verified |
| L-03 | Low | Committed NAV test expects a failed asset to mark at 0 | committed-artifact / source arithmetic |
| L-04 | Low | Registration tool description advertises arguments it ignores | source-verified |

---

## H-01 (High) — Overdue days add a full year after any prior-year inspection

**Evidence.** `infrastructureOverdueDays` (`src/farmbench/engine/infrastructure-service.ts:103-115`) computes `max(0, (yearIndex − origin) × 365 + day − dueDay)` with `origin = lastInspectedYearIndex ?? registeredYearIndex ?? yearIndex − 1` and never reads `lastInspectedDay`. A pump (`dueDay 110`) inspected on day 110 of year 0 reports 365 overdue on day 110 of year 1. Both risk paths consume it (`infrastructure-assets.ts:916-919`, `:3235-3239`) and the status tool publishes it (`tools/registry/infrastructure.ts:403`).

**Impact.** Every annual cycle after the first inspection is reported and rolled as a year late; risk saturates. The committed test `F-05` covers only never-inspected and same-year cases.

**Fix.** Anchor to the inspection date when `lastInspectedYearIndex` is set, or add the year term only when no inspection is recorded.

**Regression.** Positive: day 110 of year 1 after a day-110 year-0 inspection → overdue 0. Negative: never-inspected keeps F-05 values.

## H-02 (High) — Storm damage stamps the catalog event id, so a pump takes each event family once per run

**Evidence.** `applyStructureWeatherDamage` skips an asset whose `lastStormDamageEventId === input.eventId` and stamps it on damage (`src/farmbench/engine/infrastructure-assets.ts:1381`, `:1410`). `events.ts:1192-1198` passes `event.eventId`, the catalog definition id, while `EventState` has a unique occurrence `id` (`state/record-state.ts:127-139`). Nothing clears the stamp.

**Impact.** After the first hail (or fire/derecho/blizzard/winter_storm/storm/wind), later events of that family never damage the pump, even after repair. Flood uses the occurrence id and is unaffected; structures carry no such stamp.

**Fix.** Stamp the occurrence id (keep the definition id for the hail-swath branch) or clear the stamp on repair/construct.

**Regression.** Positive: two hail occurrences both damage. Negative: replaying one occurrence is a no-op.

## H-03 (High) — Night pump exposure is notice-only; a bound irrigation order still delivers water

**Evidence.** `applyPumpDependentOrderExposure` appends a `PUMP_DEPENDENT_ORDER_BLOCKED` notice for active/reserved irrigation orders and mutates nothing (`src/farmbench/engine/infrastructure-assets.ts:2844-2882`). `applyIrrigateCompletion` checks the burst-pipe gate and well capacity but never the failed pump/well asset (`src/farmbench/engine/water-rights.ts:1670-1830`).

**Impact.** A pump that fails after dispatch does not stop the order; water is still applied and the notice claims a block that did not happen. Order-time refusals (`field-work-irrigation-gates.ts:46-66`) only bind future orders.

**Fix.** Gate `applyIrrigateCompletion` on `pumpDependentOrdersGate` (post a durable notice and apply no water), or pause/cancel the bound order in the scheduler when the pump fails.

**Regression.** Positive: a bound order applies no water after the pump fails. Negative: a healthy pump leaves settlement unchanged.

## M-01 (Medium) — Registration enforces neither the 100-asset cap nor a real field id

**Evidence.** `MAX_INFRASTRUCTURE_ASSETS = 100` is checked only in `assertInfrastructureState` (`src/farmbench/engine/infrastructure-assets.ts:282`, `:3076-3078`); `addInfrastructureAsset` (`:733-774`) and the registration handler (`tools/registry/infrastructure.ts:143-228`) enforce neither that cap nor field existence (`:3093-3097`).

**Impact.** The 101st registration or a typo'd field posts 100,000c and succeeds; the next Night validation throws as a harness error.

**Fix.** Refuse both cases at the boundary before posting.

**Regression.** Positive: the 101st registration is rejected with no cash movement. Negative: the 100th and a valid field-scoped registration post.

## M-02 (Medium) — Persisted general field service derate has no reader

**Evidence.** `applyInfrastructureServiceDerates` writes `field.infrastructureServiceFactor` from `fieldInfrastructureServiceFactor` (all kinds, pump included) at `src/farmbench/engine/infrastructure-service.ts:227-288`; a search over `src/` finds `infrastructureServiceFactor` only there and in the re-export at `infrastructure-assets.ts:29`, `:46`.

**Impact.** The documented general derate (`lat.md/land-water.md#Farm utilities`) does not exist; the persisted field is dead.

**Fix.** Consume it in the service it claims to derate, or remove the write and correct the docs.

**Regression.** Positive: a failed pump lowers the documented general read. Negative: no assets → factor 1 and identical hashes.

## M-03 (Medium) — A completed construct order does not restore the asset without a second tool call

**Evidence.** `start_work_order operation=construct assetId` stamps `construct_infrastructure` (`src/farmbench/tools/registry-work-orders.ts:403-433`), but `applyFieldOperationCompletion` is a no-op for it (`src/farmbench/engine/crop-operations.ts:1592-1596`); only `repair_infrastructure_asset` with the completed order id applies the +10 gain (`tools/registry/infrastructure.ts:289-349`).

**Impact.** The order's resources are spent with no asset change and no notice; an agent following the `construct_structure` pattern concludes the repair happened.

**Fix.** Apply at completion, or emit a notice naming the order id and the repair tool.

**Regression.** Positive: one completed order gives exactly +10. Negative: failed/cancelled/replayed order gives nothing.

## L-01 (Low) — Inspection RNG draw omits the year

**Evidence.** `uniform(seed, 'machinery', clock.day, \`infrastructure:${assetId}\`, 0)` (`src/farmbench/engine/infrastructure-assets.ts:920-926`); the Night draw includes the year (`:3240-3246`).

**Fix.** Include `yearIndex` in the inspection phase coordinate.

**Regression.** Positive: same day in two years yields different draws for different risk states. Negative: same seed/day/year stays deterministic.

## L-02 (Low) — Storm notice write-down excludes infrastructure-asset cents

**Evidence.** `writeDownCents` accumulates only structure losses (`src/farmbench/engine/infrastructure-assets.ts:1349-1354`) while the notice also counts `damagedAssetIds` (`:1429-1442`).

**Fix.** Include the asset write-down or publish it separately.

**Regression.** Positive: a hail on a 100-condition pump reports the matching write-down. Negative: severity 0 stays a no-op.

## L-03 (Low) — Committed NAV test expects a failed asset to mark at 0

**Evidence.** `tests/unit/asset-fixes-infrastructure.test.ts` (`F-03`) asserts `infrastructureAssetNavCents({ ...asset, failed: true }) === 0` for a 100-condition pump with `repairCostCents: 1_000`; source arithmetic (`src/farmbench/engine/scoring-nav-helpers.ts:35-48`) gives `100_000 − 1_000 = 99_000`. Not executed.

**Fix.** Reconcile assertion and formula.

**Regression.** Positive: the failed mark equals the documented formula. Negative: a healthy asset is unchanged.

## L-04 (Low) — Registration tool description advertises arguments it ignores

**Evidence.** The description says "with condition, annual due day and repair cost" (`src/farmbench/tools/registry/infrastructure.ts:140-142`) while those arguments are discarded and echoed in `ignoredArgs` (`:211-215`).

**Fix.** Reword to state they are engine-derived, or drop the keys.

**Regression.** Positive: the description no longer promises caller control. Negative: the ignored-argument echo remains.
