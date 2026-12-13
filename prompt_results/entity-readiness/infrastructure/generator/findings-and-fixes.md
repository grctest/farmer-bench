# Findings and fixes — generator

Every finding is re-derived from current source in this run. Evidence classes: **source-verified** (read from `src/`) or **committed-artifact** (checked-in test, never re-executed). No finding rests on a prior audit or a runtime probe.

| Id | Severity | Title | Evidence |
| --- | --- | --- | --- |
| H-01 | High | Overdue days add a full year after any prior-year inspection | source-verified |
| H-02 | High | Storm damage stamps the catalog event id, so a generator takes each event family once per run | source-verified |
| M-01 | Medium | Registration enforces neither the 100-asset cap nor a real field id | source-verified |
| M-02 | Medium | Persisted general field service derate has no reader | source-verified |
| M-03 | Medium | A completed construct order does not restore the asset without a second tool call | source-verified |
| L-01 | Low | Inspection RNG draw omits the year | source-verified |
| L-02 | Low | Storm notice write-down excludes infrastructure-asset cents | source-verified |
| L-03 | Low | Registration tool description advertises arguments it ignores | source-verified |
| L-04 | Low | The `generator_refuel` deadline names `refuel` instead of `refuel_generator` | source-verified |
| L-05 | Low | The generator asset-watch row claims no affected service | source-verified |

---

## H-01 (High) — Overdue days add a full year after any prior-year inspection

**Evidence.** `infrastructureOverdueDays` (`src/farmbench/engine/infrastructure-service.ts:103-115`) computes `max(0, (yearIndex − origin) × 365 + day − dueDay)` with `origin = lastInspectedYearIndex ?? registeredYearIndex ?? yearIndex − 1` and never reads `lastInspectedDay`. A generator (`dueDay 100`) inspected on day 100 of year 0 reports 365 overdue on day 100 of year 1. Both risk paths consume it (`infrastructure-assets.ts:916-919`, `:3235-3239`) and the status tool publishes it (`tools/registry/infrastructure.ts:403`).

**Impact.** Each annual cycle after the first inspection is reported and rolled as a year late; risk saturates. Committed `F-05` covers only never-inspected and same-year cases.

**Fix.** Anchor to the inspection date when `lastInspectedYearIndex` is set, or add the year term only when no inspection is recorded.

**Regression.** Positive: 0 overdue at the same due day next year after an inspection. Negative: never-inspected keeps F-05 values.

## H-02 (High) — Storm damage stamps the catalog event id, so a generator takes each event family once per run

**Evidence.** `applyStructureWeatherDamage` skips an asset whose `lastStormDamageEventId === input.eventId` and stamps it on damage (`src/farmbench/engine/infrastructure-assets.ts:1381`, `:1410`). `events.ts:1192-1198` passes the catalog definition id (`EventState.eventId`), while `EventState.id` is the unique occurrence (`state/record-state.ts:127-139`). Nothing clears the stamp.

**Impact.** After the first hail (or fire/derecho/blizzard/winter_storm/storm/wind), later events of that family never damage the generator, even after repair. Flood uses the occurrence id and is unaffected.

**Fix.** Stamp the occurrence id (keep the definition id for the hail-swath branch) or clear the stamp on repair/construct.

**Regression.** Positive: two hail occurrences both damage. Negative: replaying one occurrence is a no-op.

## M-01 (Medium) — Registration enforces neither the 100-asset cap nor a real field id

**Evidence.** `MAX_INFRASTRUCTURE_ASSETS = 100` is checked only in `assertInfrastructureState` (`src/farmbench/engine/infrastructure-assets.ts:282`, `:3076-3078`); `addInfrastructureAsset` (`:733-774`) and the handler (`tools/registry/infrastructure.ts:143-228`) enforce neither it nor field existence (`:3093-3097`).

**Impact.** The 101st registration or a bad field posts 100,000c and succeeds; the next Night validation throws as a harness error.

**Fix.** Refuse both at the boundary before posting.

**Regression.** Positive: the 101st registration is rejected with no cash movement. Negative: the 100th and a valid field-scoped registration post.

## M-02 (Medium) — Persisted general field service derate has no reader

**Evidence.** `applyInfrastructureServiceDerates` writes `field.infrastructureServiceFactor` from `fieldInfrastructureServiceFactor` (all kinds, generator included) at `src/farmbench/engine/infrastructure-service.ts:227-288`; a search over `src/` finds the name only there and in the re-export at `infrastructure-assets.ts:29`, `:46`.

**Impact.** The documented general derate (`lat.md/land-water.md#Farm utilities`) does not exist; the field is dead.

**Fix.** Consume it or remove it and correct the docs.

**Regression.** Positive: a failed generator lowers the documented general read. Negative: no assets → 1 and identical hashes.

## M-03 (Medium) — A completed construct order does not restore the asset without a second tool call

**Evidence.** `construct_infrastructure` is stamped at order creation (`src/farmbench/tools/registry-work-orders.ts:403-433`), but `applyFieldOperationCompletion` is a no-op for it (`src/farmbench/engine/crop-operations.ts:1592-1596`); only `repair_infrastructure_asset` with the completed order id applies the +10 gain (`tools/registry/infrastructure.ts:289-349`).

**Impact.** Resources are spent with no asset change and no notice; backup power stays disabled if the unit was failed.

**Fix.** Apply at completion or emit a notice naming the order id and repair tool.

**Regression.** Positive: one completed order gives exactly +10. Negative: failed/cancelled/replayed gives nothing.

## L-01 (Low) — Inspection RNG draw omits the year

**Evidence.** `uniform(seed, 'machinery', clock.day, \`infrastructure:${assetId}\`, 0)` (`src/farmbench/engine/infrastructure-assets.ts:920-926`); the Night draw includes the year (`:3240-3246`).

**Fix.** Include `yearIndex` in the inspection phase coordinate.

**Regression.** Positive: same day in two years yields different draws for different risk states. Negative: same seed/day/year stays deterministic.

## L-02 (Low) — Storm notice write-down excludes infrastructure-asset cents

**Evidence.** `writeDownCents` accumulates only structure losses (`src/farmbench/engine/infrastructure-assets.ts:1349-1354`) while the notice also counts `damagedAssetIds` (`:1429-1442`).

**Fix.** Include the asset write-down or publish it separately.

**Regression.** Positive: a hail on a 100-condition generator reports the matching write-down. Negative: severity 0 stays a no-op.

## L-03 (Low) — Registration tool description advertises arguments it ignores

**Evidence.** The description says "with condition, annual due day and repair cost" (`src/farmbench/tools/registry/infrastructure.ts:140-142`) while those arguments are discarded and echoed in `ignoredArgs` (`:211-215`).

**Fix.** Reword to state they are engine-derived, or drop the keys.

**Regression.** Positive: the description no longer promises caller control. Negative: the ignored-argument echo remains.

## L-04 (Low) — The `generator_refuel` deadline names `refuel` instead of `refuel_generator`

**Evidence.** `namedDeadlines` pushes a `generator_refuel` deadline with `enablingTool: 'refuel'` (`src/farmbench/engine/observe-alerts.ts:878-886`), while the low-reserve alert maps to `refuel_generator` (`:3862`) and the generator refuel tool is `refuel_generator` (`tools/registry/infrastructure.ts:730`). `refuel` is the machine/yard tank tool (`tools/registry/machinery-logistics.ts:831`).

**Impact.** A text-only agent following the deadline can refuel a machine and leave the generator empty.

**Fix.** Name `refuel_generator` in the deadline.

**Regression.** Positive: a zero-fuel outage deadline resolves to `refuel_generator` and clears after refuelling it. Negative: refuelling a machine does not clear it.

## L-05 (Low) — The generator asset-watch row claims no affected service

**Evidence.** `ASSET_WATCH_KIND_BY_INFRASTRUCTURE_KIND.generator = 'structure'` and `ASSET_WATCH_AFFECTS_BY_KIND.structure = []` (`src/farmbench/engine/observe-views.ts:1947-1985`); a healthy row's tool is `get_structure_status` (`:2036-2051`), which reports no generator fuel or backup power. `AssetWatchAffect` has no power member (`observe.ts:2227-2232`).

**Impact.** The watch list, whose stated purpose is to name the service each row exists for, reports a generator as affecting nothing and points the agent at a structure readout.

**Fix.** Add a power affect (or a generator-specific watch kind) and point the healthy tool at `get_power_status`.

**Regression.** Positive: a failed generator row is blocked with a power affect and the repair tool; a healthy one points at `get_power_status`. Negative: unrelated structure rows are unchanged.
