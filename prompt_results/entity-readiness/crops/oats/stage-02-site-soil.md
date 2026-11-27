# Stage 2 — Site and soil: best and worst ground

Stage verdict: **Partially functional**. Soil physics, trafficability, pH and rotation-pathogen pressure are live and observed; the oats-specific flag-driven residue/stubble and stone handling are not.

## Evidence matrix

| Claim | Evidence class | Source symbol | Result |
|---|---|---|---|
| Soil class yield multiplier is applied at planting | source-verified | `engine/crop-completion.ts:489,579` (`soilClassYieldMultiplier`) | Pass |
| `phQualityFactor` reaches daily crop quality | source-verified | `engine/agronomy.ts:1301-1303` | Pass |
| `isTrafficable` gates field work; reason observed | source-verified | `agronomy.ts:779`, `observe-views.ts:1282,1324`; `tools/registry-work-order-planting.ts:532-534` | Pass |
| Compaction state read and persisted | source-verified | `crop-completion.ts:684-715,738`; `agronomy.ts:898-906` | Pass |
| Per-field rain/hail variation reaches quality | source-verified | `agronomy.ts:1019-1057`, `weather.ts#fieldWeather` | Pass |
| `MULCH_BONUS_CROPS` includes oats and reaches state | source-verified | `timing-curves.ts:824-834`; `crop-completion.ts:557-574,731-733` | Pass |
| Preceding small grain raises `rotationPathogenPressure`; favourable rotation bonus | source-verified | `crop-quality.ts:359-361` (`refinedRotationQualityFactor`); `agronomy.ts:1314-1322`; `crop-zones.ts:1287` | Pass |
| `stubble_crop` flag changes harvest residue handling | source-verified | no reader of the literal; `crop-completion.ts:1249-1255,1305` uses generic residue/PLOW_REQUIRED sets | **Fail** (OAT-13) |
| Stone penalty applies to oats | source-verified | `soil-grading.ts:173-177` `STONE_SENSITIVE_CROPS = {potato, sugar_beet}`; `crop-completion.ts:915-919` | **Fail** (OAT-11) |
| 4.4 °C base makes cooler sites viable and is shown | source-verified | `crops/oats.json:5`; `crop-completion.ts:642`; `observe-views.ts` publishes `soilTemperatureC` but not base/gate | Partial |

## Full trace

1. **Public tool / action + exact schema.** `get_field_status` (generated closed schema; `fieldIds`/`field_ids`, `include_zones`, `cursor`, `limit`) — `tools/registry/observability.ts:183-215`; `soil_test` (generated closed schema; `fieldId`, `samplingMode`, `zoneId`) — `field-work.ts:632-640`; `set_tillage_system` (`fieldId`, `tillageSystem|system`) — `field-work.ts:1123-1130`; `install_tile` (`fieldId`, `spacingM`, `depthM`, `drainageCoefficientMmPerDay`) — `field-work.ts:831-838`.
2. **Registration / availability predicate.** `fieldWorkToolEntries` spread into `TOOL_REGISTRY` at `tools/registry.ts:134`; `observabilityToolEntries` at `:116`; `availableToolsForState` (`:498-517`) applies phase/active-domain predicates; `providerVisibleTools` (`:520`) hides placeholders only. No duplicate registration for any of these.
3. **Handler.** `fieldWorkToolEntries` `soil_test.invoke` posts a ledger fee and appends `soilTests` (`field-work.ts:640-827`); `install_tile.invoke` checks `field.soil.temperatureC <= 0` then posts `structures` (`field-work.ts:866-972`); `set_tillage_system.invoke` writes `field.tillageSystem` (`:1131-1149`).
4. **Engine mutation.** Planting multiplies `soilClassYieldMultiplier(field.soilClass)` and `plantingSeedbedFactor` (`crop-completion.ts:489,587`); nightly agronomy writes `soil`, `trafficable`, `compaction`, `residueKgHa`, `gddAccrued` (`agronomy.ts:873-915`) and multiplies quality by `phQualityFactor` (`:1303`) and `refinedRotationQualityFactor` (`:1314-1322`). `MULCH_BONUS_CROPS.has(crop.id)` gates the +2.5% establishment leg (`:566-574`).
5. **Scheduler / Night caller.** `runTick` (`tick.ts:80-106`) runs `scheduler` then `agronomy`; `createAgronomySystem` (`agronomy.ts:629`) performs the nightly field pass; `advanceStoredCropQuality` runs only at night (`:1363-1366`).
6. **Persisted state + invariants.** `FieldState` carries `soilClass`, `soil`, `trafficable`, `compaction`, `residueKgHa`, `fieldHistory`, `lime`, `tillageSystem` (`engine/state/field-state.ts`); `assertStateInvariants` checks safe-integer quantities/ledger cash (`state/invariants.ts:699,967-975`) but no crop-flag invariant.
7. **Observation / alert.** `projectFieldBlocks` publishes texture, field capacity, wilting point, trafficability reason, compaction, stone load, tile condition, lime status, rain accumulators (`observe-views.ts:1272-1379`) — all source-verified before commitment.
8. **Ledger / NAV settlement.** `settleAgronomyCharges` posts fuel/wear/etc. to ledger and debits `finance.cashCents` (`agronomy.ts:1370-1386`); soil N/P/K and structure condition carry NAV adjustments per `lat.md/land-water.md:55` (committed design doc; source-verified `scoring.ts` buckets exist but exact soil adjustments not re-probed).
9. **Exact source symbols.** `soil.ts#phQualityFactor`, `#isTrafficable`, `#soilTrafficabilityReason`; `agronomy.ts:873,1303,1314`; `crop-completion.ts:489,566,731,1249`; `timing-curves.ts:824`; `soil-grading.ts:173`; `observe-views.ts:1272`.
10. **Evidence class.** `source-verified`; no runtime re-probe.

## Gate assessment

| Gate | Result | Note |
|---|---|---|
| Exposed | Pass | Site/soil tools registered once. |
| Reachable | Pass | Trafficability refusal has `trafficOverride` recovery. |
| Executed | Pass | Real state mutations. |
| Effective | Partial | Soil multipliers live, but stubble flag and stone penalty dead (OAT-11/13). |
| Observable + recoverable | Pass | Trafficability reason + enabling data published. |
| Settled + durable | Pass | State/invariants survive tick source-verified. |
| Repeatable + economical | Pass | Guards fail safely. |

**Findings:** OAT-11, OAT-13, OAT-15.
