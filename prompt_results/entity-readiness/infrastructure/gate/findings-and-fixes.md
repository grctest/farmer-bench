# Findings and fixes — gate

Every finding is re-derived from current source in this run. Evidence classes: **source-verified** (read from `src/`), **committed-artifact** (checked-in test/reference, never re-executed). No finding rests on a prior audit or on a runtime probe.

| Id | Severity | Title | Evidence |
| --- | --- | --- | --- |
| H-01 | High | Overdue days add a full year after any prior-year inspection | source-verified |
| H-02 | High | Storm damage stamps the catalog event id, so a gate takes each event family once per run | source-verified |
| M-01 | Medium | Registration enforces neither the 100-asset cap nor a real field id | source-verified |
| M-02 | Medium | Persisted general field service derate has no reader | source-verified |
| M-03 | Medium | A completed construct order does not restore the asset without a second tool call | source-verified |
| L-01 | Low | Inspection RNG draw omits the year | source-verified |
| L-02 | Low | Storm notice write-down excludes infrastructure-asset cents | source-verified |
| L-03 | Low | Committed NAV test expects a failed asset to mark at 0 | committed-artifact / source arithmetic |
| L-04 | Low | Registration tool description advertises arguments it ignores | source-verified |

---

## H-01 (High) — Overdue days add a full year after any prior-year inspection

**Evidence.** `infrastructureOverdueDays` (`src/farmbench/engine/infrastructure-service.ts:103-115`) computes `max(0, (yearIndex − origin) × 365 + day − dueDay)` with `origin = lastInspectedYearIndex ?? registeredYearIndex ?? yearIndex − 1` and never reads `lastInspectedDay`. A gate (`dueDay 140`) inspected on day 140 of year 0 is therefore 365 days overdue on day 140 of year 1. Both the inspection risk (`infrastructure-assets.ts:916-919`, cap 0.95) and the Night risk (`:3235-3239`, cap 0.9) consume it, and `get_infrastructure_status` publishes it (`tools/registry/infrastructure.ts:403`).

**Impact.** Every annual cycle after the first inspection is reported and rolled as a year late; failure risk saturates instead of reflecting a freshly inspected asset. The committed test `tests/unit/asset-fixes-infrastructure.test.ts` (`F-05`) covers only never-inspected accumulation and same-year inspection, so it does not catch this.

**Fix.** In `infrastructureOverdueDays`, when `lastInspectedYearIndex` is set, anchor the origin to the inspection date (e.g. origin absolute day `lastInspectedYearIndex * 365 + lastInspectedDay`) and compare against the current absolute day, or only add the year term when no inspection has occurred. Keep the never-inspected accumulation that F-05 pins.

**Regression.** Positive: inspect a gate on day 140 of year 0, advance to day 140 of year 1 → overdue 0 and Night risk equal to the condition-only term. Negative: never-inspected asset keeps the F-05 values (10 at day 120, 375 after a year).

## H-02 (High) — Storm damage stamps the catalog event id, so a gate takes each event family once per run

**Evidence.** `applyStructureWeatherDamage` skips an asset when `asset.lastStormDamageEventId === input.eventId` and stamps that value on damage (`src/farmbench/engine/infrastructure-assets.ts:1381`, `:1410`). `src/farmbench/engine/events.ts:1192-1198` passes `eventId: event.eventId`, which is the catalog definition id (`EventState.eventId`, `state/record-state.ts:127-139`), not the occurrence id `event.id` (`EV-<year>-<day>-<phase>-<definition>`). Nothing ever clears `lastStormDamageEventId` (only `infrastructure-assets.ts:202`, `:1381`, `:1410` mention it). The flood path is keyed by the occurrence id (`activeFlood.id`, `events.ts:1224`) and structures carry no such stamp, so only infrastructure assets are affected.

**Impact.** After the first hail (or fire/derecho/blizzard/winter_storm/storm/wind) damages a gate, every later event of that family is a no-op for that asset for the rest of the run, even after repair. The advertised multi-year storm consequence is dead after one hit, while machines in the same event still take damage.

**Fix.** Key the stamp on the event occurrence (`event.id`), e.g. pass a separate `eventOccurrenceId` into `applyStructureWeatherDamage` and compare that, keeping `eventId` for hazard-specific logic such as the hail swath. Alternatively clear the stamp when the asset is repaired/constructed.

**Regression.** Positive: two hail occurrences in one year both reduce the gate's condition (each capped at 40). Negative: replaying the same occurrence id is a no-op, and a different event family still charges.

## M-01 (Medium) — Registration enforces neither the 100-asset cap nor a real field id

**Evidence.** `MAX_INFRASTRUCTURE_ASSETS = 100` is checked only in `assertInfrastructureState` (`src/farmbench/engine/infrastructure-assets.ts:282`, `:3076-3078`). `addInfrastructureAsset` (`:733-774`) and `register_infrastructure_asset` (`src/farmbench/tools/registry/infrastructure.ts:143-228`) enforce neither the cap nor that `fieldId` names an existing field (the invariant checks fields at `:3093-3097`).

**Impact.** The 101st registration, or a registration with a typo'd field id, posts 100,000c and returns OK; the next Night validation throws, which is recorded as a harness error rather than an agent-correctable rejection.

**Fix.** In the registration handler (or in `addInfrastructureAsset`), refuse with a structured code before posting when `assets.length >= MAX_INFRASTRUCTURE_ASSETS` or `fieldId` is not in `state.fields`.

**Regression.** Positive: the 101st registration is rejected without cash movement. Negative: the 100th registration and a valid field-scoped registration still post.

## M-02 (Medium) — Persisted general field service derate has no reader

**Evidence.** `applyInfrastructureServiceDerates` writes `field.infrastructureServiceFactor` from `fieldInfrastructureServiceFactor`, which multiplies every kind present including `gate` (`src/farmbench/engine/infrastructure-service.ts:227-288`). A search over `src/` finds `infrastructureServiceFactor` only in that module and its re-export in `infrastructure-assets.ts:29`, `:46`; no tick, tool or observation reads it.

**Impact.** The documented general derate (`lat.md/land-water.md#Farm utilities`: service "no longer depends only on tile drainage") does not exist. For a gate, the only live service reads are the theft exposure and pasture block.

**Fix.** Either consume the persisted factor in the service it claims to derate (e.g. agronomy/work-rate or drainage reads) with a test, or remove the write and correct the documentation. Do not leave a persisted field that implies a consequence it does not have.

**Regression.** Positive: a failed gate measurably lowers the documented general service read. Negative: a healthy farm with no assets keeps factor 1 and identical hashes.

## M-03 (Medium) — A completed construct order does not restore the asset without a second tool call

**Evidence.** `start_work_order operation=construct assetId=<gate>` stamps a `construct_infrastructure` effect (`src/farmbench/tools/registry-work-orders.ts:403-433`), but `applyFieldOperationCompletion` returns the state unchanged for that kind (`src/farmbench/engine/crop-operations.ts:1592-1596`). Only `repair_infrastructure_asset` with the completed order id applies the 10-point gain (`src/farmbench/tools/registry/infrastructure.ts:289-349`).

**Impact.** An agent that treats the completed construct order as the repair (the `construct_structure` pattern, which is applied at completion) sees no asset change and no notice; the order's fuel/wear/labour are already spent. This is material agent friction, not a money mint.

**Fix.** Apply `applyInfrastructureConstruction` from the construct completion path for `construct_infrastructure`, or emit a completion notice that names the order id and `repair_infrastructure_asset` as the enabling tool.

**Regression.** Positive: after one completed construct order the gate gains exactly 10 points with no second call. Negative: a failed/cancelled order grants nothing and a replay of the same order id gains nothing.

## L-01 (Low) — Inspection RNG draw omits the year

**Evidence.** `inspectInfrastructureAsset` draws `uniform(seed, 'machinery', clock.day, \`infrastructure:${assetId}\`, 0)` (`src/farmbench/engine/infrastructure-assets.ts:920-926`); the year is not part of the coordinate, while the Night draw includes `clock.yearIndex` (`:3240-3246`).

**Impact.** The same calendar day replays the identical uniform in every year, weakening the risk draw's independence across annual cycles.

**Fix.** Include `yearIndex` in the inspection phase coordinate.

**Regression.** Positive: inspecting the same asset on the same day of two years yields different draws for different risk states. Negative: same seed/day/year remains deterministic.

## L-02 (Low) — Storm notice write-down excludes infrastructure-asset cents

**Evidence.** `applyStructureWeatherDamage` accumulates `writeDownCents` only from structures (`src/farmbench/engine/infrastructure-assets.ts:1349-1354`) while `damagedAssetIds` is reported separately; the notice (`:1429-1442`) prints the cents total next to the asset count.

**Impact.** The reported write-down understates the damage when only assets (or assets plus structures) are hit.

**Fix.** Add the asset resale/condition write-down to the reported figure or publish a separate `assetWriteDownCents` field.

**Regression.** Positive: a hail on a 100-condition gate reports a positive asset write-down equal to its NAV delta. Negative: a severity-0 event stays a strict no-op.

## L-03 (Low) — Committed NAV test expects a failed asset to mark at 0

**Evidence.** `tests/unit/asset-fixes-infrastructure.test.ts` (`F-03`) asserts `infrastructureAssetNavCents({ ...asset, failed: true }) === 0` for a 100-condition pump with `repairCostCents: 1_000`. By source arithmetic (`src/farmbench/engine/scoring-nav-helpers.ts:35-48`) the value is `round(100_000 × 1) − 1_000 = 99_000`. The test was not executed in this audit.

**Impact.** Either the test is stale (and would fail) or the source changed without updating the evidence; both are drift in the published NAV contract.

**Fix.** Reconcile the assertion with the current formula (or fix the formula if 0 was the intended failed mark), then keep one authority.

**Regression.** Positive: a failed asset marks at the documented formula. Negative: a healthy asset is unchanged.

## L-04 (Low) — Registration tool description advertises arguments it ignores

**Evidence.** `register_infrastructure_asset`'s description says "with condition, annual due day and repair cost" (`src/farmbench/tools/registry/infrastructure.ts:140-142`), while `conditionPct`, `dueDay` and `repairCostCents` are discarded and echoed in `ignoredArgs` (`:211-215`).

**Impact.** An agent may believe it can set a longer due day or a lower repair cost; the ignored-argument echo prevents silent loss, but the description invites the attempt.

**Fix.** Reword the description to say the condition, due day and repair cost are engine-derived, or drop those keys from the schema.

**Regression.** Positive: the description no longer promises caller control. Negative: the ignored-argument echo stays for legacy callers.
