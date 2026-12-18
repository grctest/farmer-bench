# Findings and fixes — grain-bin dust fire (re-audit)

Lens: hot humid grain and bin dust-fire / mycotoxin risk, with cooling and drying as the
edge. Persona: an AI agent running one fixed-seed 365-day season through the public tool
surface. This is a **static re-audit**: every claim below was read in the current checkout
(`lat.md`, `README.md`, `src/`) with grep/glob. **No runtime probe, test, check chain or
365-day simulation was run** (operator compute limit).

Verdict **READY-WITH-GAPS** (no Critical; 2 High): the confined-space gate, the entry loss
ledger, the seeded Night dust explosion, the smoke-damage discount and the paired lenses are
live, but the smoke grade can be re-priced upward, the dust refusal/cleanup loop is
unreachable from the tool surface, and the oxygen probe still has no writer.

Legend: **source-verified** = read in this checkout · **committed-artifact** = committed
doc/artifact · **runtime-probed** = executed here (none) · **historical** = CHANGELOG/lat.md past.

## Previous findings — status against current code

| Id | Previous title | Status | Now |
|---|---|---|---|
| F1 | Dust-fire loss needs an agent to enter a risky bin | **Resolved** | Seeded Night explosion exists (see below); independent dust index caveat in M5 |
| F2 | Oxygen probe has no writer | **Still present** | M1 |
| F3 | No paired bin-safety lens | **Resolved** | Two lenses now exist (see below), though they are declarative lot-value proxies |
| F4 | Dust-fire loss is flat above the threshold | **Still present** | L1 |
| F5 | No pre-entry dust-fire readout | **Resolved** | `get_bin_safety_status` + `binDustRisk` observation (see below) |

The prompt's "smoke-damage grade overwrite is resolved" claim is **partially** true: the
Night aging ladders leave `smoke_damaged` alone, but two other grade paths can replace it with
the better-priced `sample` grade (H1).

## Resolved since the previous audit

- **F1 (seeded Night ignition) — resolved.** `src/farmbench/engine/infrastructure-assets.ts#applyStorageNightTail` (lines 3371-3381) draws `applyStorageExplosion` (line 2276) on the `events` stream (`uniform(seed, 'events', day, 'storage-explosion:<structureId>')`, lines 2304-2310) whenever `storageDustStatus(...).refusal` and a lot is resident. The tail runs from `advanceInfrastructureNight` (line 3167) via `runNightAutomations` (`automation.ts:547-556`) in the scheduler's Night phase (`scheduler/index.ts:2309`). An explosion damages the structure and lots, stamps `smoke_damaged`, posts liability and records a safety incident (lines 2320-2461). **source-verified.** The prompt's "no seeded Night dust-fire event" caveat no longer matches current code.
- **F3 (paired bin-safety lens) — resolved.** `COUNTERFACTUAL_SPECS` now contains `grain-bin-dust-fire-farmer` (`lifecycle-drivers-environmental.ts:1060-1066`, safe-bin vs dust-fire lot value with a `smoke_damaged` arm) and `ambient-humidity-aeration-farmer` (lines 1114-1120), both exported through `COUNTERFACTUAL_LENSES` (lines 1613-1624). Scope caveat: these are declarative opening-state lot proxies evaluated by `computeNav`, not season-level bin simulations. **source-verified.**
- **F5 (pre-entry dust-fire readout) — resolved.** The `get_bin_safety_status` tool (`src/farmbench/tools/registry/infrastructure.ts:508-588`) publishes `binDustFireRisk`, `advisory`, `lossRisk`, the entry verdict with reasons, and the resolved oxygen/harness/observer sources per lot. The storage observation also publishes `binDustRisk` (`observe-views.ts:2917-2932`). **source-verified.**

## Prompt claim verification

- `MAX_DRYING_AIR_TEMP_C` exists (`drying.ts:1893`) but is effectively unexercised for grain (M7).
- `INVENTORY_CARRY_RATE_PER_DAY` exists (`finance-system.ts:59`) and is charged only while supply shocks are active (`finance-system.ts:62-81`, called at line 188).
- `warehouseReceiptKey` exists (`lender.ts:164`) and is live through `record_warehouse_receipt` (`finance-credit.ts:1362-1402`), collateral eligibility (`lender.ts:243`) and observation (`observe.ts:3988`).
- The working-tree remediation diff touches `drying.ts`, `market-system.ts`, `crop-quality.ts` and `tools/registry/storage.ts`; `storage-logistics.ts` shows **no** diff, so the prompt's changed-file inventory is slightly off. **source-verified** (`git diff --stat`).
- "Hard entry gate, ledger loss and single discount authority remain live" is confirmed (see Verified working).

## Open findings

### Critical

None. The confined-space gate, the entry loss path and the seeded explosion all mutate state and post balanced ledger entries.

### High

#### H1 [High] Smoke-damaged grade is replaced by the better-priced `sample` grade

- **Where:** `src/farmbench/engine/drying.ts#effectiveGradeForLot` (lines 1464-1472); `src/farmbench/engine/elevator.ts#binGradeAfterMixing` (lines 845-862); reached from `market-system.ts` lines 703-716, `tools/registry/logistics.ts` lines 1741-1742 and `markets.ts#spotQuoteForLot` line 865.
- **What:** `effectiveGradeForLot` returns `sample` whenever the co-stored risk reaches `SAMPLE_GRADE_MYCOTOXIN_THRESHOLD` (50), discarding the lot's existing label. `binGradeAfterMixing` does the same for any grade outside `BIN_GRADE_LADDER` once the moisture spread exceeds 2 points. `GRADE_DISCOUNTS` prices `sample` at 15% off and `smoke_damaged` at 35% off (`grade-discounts.ts:45-47`), so a smoke-damaged lot can be re-priced **up** (85% vs 65% of market). The same inversion hits `heat_damaged` (30%) and `sprout_damaged` (25%).
- **Why it matters:** this is the settlement of the exact lens hazard. A fire-damaged lot with high mycotoxin risk, or a smoke lot mixed with wet grain, pays more than the smoke label promises; the Night pass can even persist `sample` over `smoke_damaged` in `lot.grade`.
- **Fix:** make the cap monotonic. In `effectiveGradeForLot`, `return worstGrade([grade, risk >= SAMPLE_GRADE_MYCOTOXIN_THRESHOLD ? 'sample' : grade]) ?? grade;`. In `binGradeAfterMixing`, compute the ladder result and return `worstGrade([grade, downgraded]) ?? downgraded`. Alternatively make `GRADE_DISCOUNTS` monotonic by severity (sample at least as costly as smoke), but the `worstGrade` guard is already the pattern used by `crop-quality.ts#settlementGradeCapForLot` (lines 2721-2726), which these two paths bypass.
- **Evidence:** source-verified (`grade-discounts.ts`, `drying.ts`, `elevator.ts`, `crop-quality.ts`).

#### H2 [High] Dust refusal and dust cleanup are unreachable from the tool surface

- **Where:** `src/farmbench/engine/infrastructure-assets.ts#authorizeStorageEntry` (line 2119) and `#cleanStorageStructure` (line 2209) have no callers. The only writer of `lastDustSweepYearIndex`/`lastDustSweepDay` is `cleanStorageStructure` (lines 2248-2249). `repairInfrastructureAsset` (`infrastructure-assets.ts:1003`, tool at `tools/registry/infrastructure.ts:301-413`) never touches the sweep stamp. The dust-warning and explosion notices point at `repair_infrastructure_asset` (lines 2169-2170, 2194-2195, 2445-2448) and the explosion message names `cleanStorageStructure`, which is not a tool.
- **What:** `bin_entry` and `manage_storage action=enter_bin` call `binEntryAllowed` only (`bin-entry.ts:210-215`); the structure-scoped dust refusal is never applied. The 7,500-cent cleanup (`STORAGE_DUST_CLEANUP_COST_CENTS`) cannot be bought, so the sweep credit can never be earned and the advertised recovery is a dead end. Because the dust load is a function of lot moisture (`storageDustLoadPct`, lines 2013-2036) and an explosion does not change moisture, the same structure stays at/above refusal and can explode on later nights; `lotsInStructure` (lines 2039-2046) also counts zero-quantity lots, so an emptied lot can keep the bin in refusal forever.
- **Fix:** expose `cleanStorageStructure` as `manage_storage action=clean_bin` (or a new infrastructure action), call `authorizeStorageEntry` from both entry paths using `lot.storageStructureId`, point dust notices at the cleanup action, filter `quantity > 0` in `lotsInStructure`, and drop lots emptied by an explosion.
- **Evidence:** source-verified (`infrastructure-assets.ts`, `bin-entry.ts`, `infrastructure.ts`, `crop-operations.md` line 39 documents the 7,500c cleanup and says entry binds `authorizeStorageEntry`).

### Medium

#### M1 [Medium] Oxygen probe has no writer, so the oxygen gate always passes (previous F2)

- **Where:** `src/farmbench/engine/bin-entry.ts#resolveBinEntrySafety` (lines 61-126) reads `state.extendedSystems?.binEntrySafety?.oxygenPct`; the only writer of `binEntrySafety` is `tools/registry/storage.ts#assignBinObserver` (lines 1104-1107), which writes `standbyObserverId`. No tool or engine writes `oxygenPct` or `harnessLotId`.
- **What:** `BIN_ENTRY_SAFE_OXYGEN_PCT` (21, line 39) is always used, so the `oxygen < 19.5` branch of `binEntryAllowed` (`drying.ts:1871`) can never fire. The gate fails open when no probe exists. `harnessLotId` is documented as a lot id but compared to `lot.productId` (`bin-entry.ts:74-79`).
- **Fix:** add a `bin_atmosphere_probe` to `SENSOR_CATALOG` (`info-sensors.ts:34-95`) plus a `manage_storage action=read_bin_atmosphere` that writes `binEntrySafety.oxygenPct`; deny entry with an `enablingTool` when `sources.oxygen !== 'persisted_probe'`; add an invariant for `binEntrySafety`; compare `harnessLotId` against `lot.id`.
- **Evidence:** source-verified; committed-artifact (prompt caveat).

#### M2 [Medium] Grain-temperature basis is fragmented across five readouts

- **Where:** `market-system.ts#PROVISIONAL_GRAIN_TEMPERATURE_C` = 25 (line 1001, used at 659 and `observe-views-slices.ts:124,188`); `food-safety.ts#lotBinTemperatureC` falls back to **20** (lines 330-333, used by `drying.ts:1571`, `logistics.ts:1722`, `markets-tool-sell-spot.ts:597`); `observe-views.ts` `binDustRisk` uses `weatherView.tMaxC` (lines 2922-2926); `get_bin_safety_status` uses `lot.grainTemperatureC ?? mean air` (`infrastructure.ts:572-576`); `bin_entry` uses `lot.grainTemperatureC ?? tMax` (`operations.ts:679-691`); `enter_bin` uses mean air (`storage.ts:1041-1042`). `observability.ts#PROVISIONAL_WARM_GRAIN_TEMP_C` is a second copy of 25 (line 232).
- **What:** the same lot is scored at 20, 25, weather tMax or mean air depending on the surface. The `market-system.ts` comment (lines 564-565) claims "one lot-temperature authority shared with the sale-side storage readout", but the sale readout uses 20 C.
- **Fix:** one exported `lotGrainTemperatureC(lot, provisional)` authority (with a published basis) used by every path; keep weather only for aeration equilibrium and disclose the basis in each readout.
- **Evidence:** source-verified.

#### M3 [Medium] No bin self-heating: grain temperature never rises after entry

- **Where:** the only writers of `grainTemperatureC` are `bin-entry.ts#performBinEntry` (lines 222-241) and `storage-logistics.ts#withAerationMetadata` (lines 90-111). `market-system.ts` reads `lot.grainTemperatureC ?? 25` for `siloHeatingRisk` (line 659), and `siloHeatingRisk` requires temperature > 20 (`storage-logistics.ts:1057-1061`). `SILO_HEATING_EVENT_PROPOSAL` (`storage-logistics.ts:1101-1122`) is still just a constant.
- **What:** spoilage never warms the bin. A first entry on a cold day writes the day's tMax once (never overwritten, `bin-entry.ts:222-231`), so even 25%-moisture grain stays "cold" all year: no silo-heating loss, no heating notice, lower dust and sample risk. The hazard is only hot when the agent entered/aerated on a warm day.
- **Fix:** advance a bounded self-heating temperature in the Night storage pass (moisture × handling class × holding hours, capped) or run the heating predicate on the warm-grain assumption regardless of a recorded cold entry; wire the proposed event or delete the dead constant.
- **Evidence:** source-verified.

#### M4 [Medium] The same entry action computes different dust risk on different tools

- **Where:** `tools/registry/operations.ts#bin_entry` uses `weatherForRunDay(...).tMaxC` (lines 679-691); `tools/registry/storage.ts#enterBin` (lines 1041-1042) and `get_bin_safety_status` (`infrastructure.ts:537`) use `storageAirForDay` = (tMin + tMax)/2 (`storage-logistics.ts:294-299`).
- **What:** the preview and the alternate entry surface understate the risk that the loss-triggering `bin_entry` computes. On a warm day the same lot/day can preview below the 60 threshold and lose grain at entry.
- **Fix:** have `performBinEntry` derive air internally from one weather resolver, or pass the same resolver from both tools; remove the caller-supplied `air` parameter so a tool cannot choose a different basis.
- **Evidence:** source-verified.

#### M5 [Medium] Bin dust-fire risk and storage dust load are two authorities

- **Where:** `bin-entry.ts#binDustFireRisk` (lines 157-173) versus `infrastructure-assets.ts#storageDustLoadPct` (lines 2013-2036) / `#storageDustStatus` (lines 2076-2104). The comment at lines 1955-1960 claims they mirror.
- **What:** the first is mycotoxin(moisture, temperature, wet hours, catalog profile, DON) × humidity; the second is moisture-only plus a wet-hours bonus and an oilseed bonus, with no temperature and no profile. They disagree in both directions: 24%-moisture grain with one wet hour scores dust refusal but a low dust-fire risk; warm, long-held, high-DON grain scores a high dust-fire risk at lower dust load. The boundary also differs (`>= 60` refuses storage, `> 60` triggers the entry loss).
- **Fix:** derive one index from the other (e.g., `storageDustLoadPct` from `binDustFireRisk` per resident lot), export a single threshold constant and use one comparator.
- **Evidence:** source-verified.

#### M6 [Medium] Humid aeration rewets grain without re-arming the wet-holding clock

- **Where:** `drying.ts#aerateGrainLot` (lines 2138-2284) rewrites `moisturePct` but never stamps `wetHoldingHours`/`wetHoldingLimitHours`; `clearWetClockIfDry` (lines 435-456) only clears. Quantity only changes when moisture falls (lines 2217-2222).
- **What:** aeration in humid air can raise a dry lot above its safe ceiling for the price of fan electricity, with no wet clock and no quantity/value change. Mycotoxin index, `binDustFireRisk`, `siloHeatingRisk` and wet-bin spoilage all key off `wetHoldingHours`, so the lot reads dry-safe while wet.
- **Fix:** when aeration raises moisture above the profile's safe ceiling, re-arm the wet clock via `wetHoldingClockAtHarvest` (preserving existing hours) and account for quantity symmetrically, or refuse the run when equilibrium moisture exceeds the lot's safe maximum.
- **Evidence:** source-verified.

#### M7 [Medium] Dryer air setpoint has no writer; heat damage is dead for grain and inconsistent for dry beans

- **Where:** `drying.ts#effectiveDryingAirTempC` (lines 1920-1928) reads `state.dryer.airTemperatureC`; no writer exists (readers only at `automation-effects.ts:834` and `drying.ts:1920`). The manual path `tools/registry/storage.ts#dryBatch` plans with `{dryingTempC, cropId}` (lines 1257-1264), so dry beans use the 35 C ceiling via `cropHeatDamageShare` (`drying.ts:1956-1977`); the Night controller `automation-effects.ts#settleNightDriedLot` (lines 666-773) uses the generic 60 C `heatDamageShare`.
- **What:** at the 60 C default, no grain is ever heat-damaged (`heatDamageShare` is zero at the ceiling); dry beans are heat-damaged on every manual batch (60 > 35); the Night controller never damages dry beans. The `MAX_DRYING_AIR_TEMP_C` "ceiling" is effectively unexercised.
- **Fix:** add `manage_storage action=set_drying_temp` writing a bounded `state.dryer.airTemperatureC`, default to the crop ceiling, and make both manual and Night paths call the crop-aware authority with the same crop id.
- **Evidence:** source-verified.

### Low

#### L1 [Low] Dust-fire loss share is flat above the threshold (previous F4)

- **Where:** `bin-entry.ts#BIN_DUST_FIRE_LOSS_SHARE` 0.1 and `BIN_DUST_FIRE_QUANTITY_LOSS_SHARE` 0.02 (lines 143-150, applied at 388-401).
- **What:** risk 61 and risk 100 lose the same share, so extra risk has no marginal cost.
- **Fix:** scale by `(risk - BIN_DUST_FIRE_LOSS_THRESHOLD) / (100 - BIN_DUST_FIRE_LOSS_THRESHOLD)`, keeping the lot-value cap.
- **Evidence:** source-verified.

#### L2 [Low] Bin-entry history is written but never observable

- **Where:** `bin-entry.ts#recordBinEntry` writes `extendedSystems.binEntries` (lines 375-381); no read path publishes it (`get_bin_safety_status` returns only current gates/risk, `infrastructure.ts:551-585`).
- **What:** an agent cannot review its own entry attempts, denial reasons or risk history, only the `recorded` boolean in the immediate result.
- **Fix:** add a bounded `recentEntries` (filtered by `lotId`) to `get_bin_safety_status`.
- **Evidence:** source-verified.

#### L3 [Low] Declared schema arguments are silently ignored

- **Where:** `get_bin_safety_status` declares `structureId` (input-schema-fallbacks.json) but the handler reads only `lotId` (`infrastructure.ts:538`); `bin_entry` declares `grainTemperatureC` and `confined_space` but the handler never reads or echoes them (`operations.ts:672-700`); `manage_storage action=enter_bin` calls `storageAirForDay({}, ...)` (`storage.ts:1041`) so supplied air overrides vanish, while `aerate` echoes them (`storage.ts:1726-1731`).
- **What:** an agent naming a bin or supplying a reading believes it was used. This contradicts the ignored-argument policy in `tool-domains.md` (every declared argument is honoured, echoed or rejected).
- **Fix:** honour `structureId` as a filter (or remove it), echo `grainTemperatureC`/`confined_space`, and pass `input` to `storageAirForDay` so overrides land in `ignoredArgs`.
- **Evidence:** source-verified.

#### L4 [Low] `bin_entry` description claims a denied entry records a safety incident

- **Where:** `operations.ts` line 671; `bin-entry.ts#performBinEntry` lines 242-263 file a `BIN_ENTRY_DENIED` notice and record `allowed: false`, and never call `recordSafetyIncident`. `lat.md/environmental-systems.md` line 47 repeats "records denied entries ... stores permits, incidents".
- **What:** the advertised consequence is not the implemented one (a denial is deliberately cheap).
- **Fix:** correct the description/doc to "denied entry is recorded and noticed with no incident cost", or actually book the incident if that is the intent.
- **Evidence:** source-verified.

#### L5 [Low] Bin-entry ledger loss has no replay/once key

- **Where:** `bin-entry.ts#recordBinEntry` calls `postLedgerEntry` (lines 403-411); the generated entry id (lines 359-365) is never used as a ledger key.
- **What:** a retried or repeated call on the same lot/day burns another 10% + 2% with no idempotency guard, unlike the drying paths (`dryerBatchOnceKey`).
- **Fix:** post with `postOnceKeyedLedgerEntry` keyed by the entry id (or `lot:year:day:sequence`) and return a `replayed` flag.
- **Evidence:** source-verified.

#### L6 [Low] Advisory threshold is duplicated and the observation is coarser than the tool

- **Where:** `bin-entry.ts#BIN_DUST_FIRE_ADVISORY_THRESHOLD` is private 40 (line 145); `observe-views.ts` hardcodes `riskIndex > 40` (line 2930) and publishes only `advisory` (lines 2927-2931), while `binSafetyStatus` publishes `advisory`, `lossRisk` and `enablingTool` (lines 329-340).
- **Fix:** export the constant, use it in `observe-views.ts`, and add `lossRisk` plus `enablingTool: 'get_bin_safety_status'`.
- **Evidence:** source-verified.

#### L7 [Low] `binDustRisk` is unbounded and the storage slice omits its temperature basis

- **Where:** `observe-views.ts` `binDustRisk` maps every inventory lot with a moisture reading, uncapped (lines 2917-2932); `observe-views-slices.ts` lot rows pass `PROVISIONAL_GRAIN_TEMPERATURE_C` (lines 184-190) without a basis field, while `get_storage_status` labels the same assumption (`observability.ts:285-298, 382-384`).
- **Fix:** cap `binDustRisk` deterministically (highest risk first, bounded), and add `grainTemperatureSource` to the slice rows.
- **Evidence:** source-verified.

#### L8 [Low] `binEntrySafety` is unvalidated and two of its fields are dead

- **Where:** `bin-entry.ts#assertBinEntryState` (lines 444-472) validates only `binEntries`; nothing validates `binEntrySafety`. `resolveBinEntrySafety` compares `lot.productId === persisted?.harnessLotId` (lines 74-79). `crustedGrain` is always returned false (line 103) and never consumed by `performBinEntry`, which computes its own (lines 207-209).
- **What:** a corrupt persisted oxygen/observer/harness record loads silently; `harnessLotId` can never match as documented; `ResolvedBinEntrySafety.crustedGrain` is dead.
- **Fix:** add `assertBinEntrySafetyState` to `assertStateInvariants`, compare `harnessLotId` to `lot.id`, and drop or consume `crustedGrain`.
- **Evidence:** source-verified.

## Verified working

- **source-verified** `binEntryAllowed` requires oxygen, no crust, a harness and a standby observer, and returns each reason (`drying.ts:1863-1877`).
- **source-verified** caller-attested oxygen/harness/observer/crusted values are echoed as `ignoredArgs` and never trusted (`infrastructure.ts:83-108`, `bin-entry.ts:106-125`).
- **source-verified** both `bin_entry` and `manage_storage action=enter_bin` route through `resolveBinEntryInput` → `performBinEntry`, and denials are recorded with reasons in a bounded 40-entry list (`bin-entry.ts:344-381`, `MAX_BIN_ENTRIES` 140).
- **source-verified** the entry loss above 60 posts a balanced `losses`/`inventory` ledger entry, reduces quantity and value with a lot cap, and stamps `smoke_damaged` (`bin-entry.ts:382-441`).
- **source-verified** `smoke_damaged` is priced by the single canonical discount table (`grade-discounts.ts:45`, forwarded by `elevator.ts:319-335`, read by `market-sale-paths.ts:380-405` and `qualityAdjustedPriceCents`).
- **source-verified** a seeded Night dust explosion can damage condition, destroy lot quantity/value, post liability, stamp smoke damage and record an incident (`infrastructure-assets.ts:2276-2462`, `3371-3381`).
- **source-verified** wet-bin spoilage is charged on the Night pass through the one shrink formula (`market-system.ts:602-747` → `drying.ts#grainNightShrinkLoss`), and a high mycotoxin index grades `sample` at the grain outlets (`drying.ts:1382-1473`).
- **source-verified** the two paired bin lenses exist and are evaluated by the declarative lens harness (`lifecycle-drivers-environmental.ts:1060-1066, 1114-1120, 1613-1624`).
