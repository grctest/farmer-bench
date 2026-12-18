# Verification - livestock feed and milking equipment

## Run identity

| Field | Value |
|---|---|
| Seed | `1` (repeats `2`, `3` specified; not executed) |
| Ruleset | selection `standard`; resolved `realism_v1` (`run-config.ts#resolveRunConfig`) |
| Opening scenario | canonical `standard` |
| Observability | `full` |
| Livestock detail | requested `herd`; resolved `individual` (`run-config.ts#resolveRunConfig`) |
| Perturbation | `baseline` |
| Difficulty | `standard` |
| Stance | `pragmatist` |
| Horizon | 365 days (730-day carryover not executed) |

## Evidence base

**Read in full (design docs):** `lat.md/machinery-labor.md`, `livestock.md`, `livestock-systems.md`, `nutrient-herd-detail.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `scheduler.md`, `scoring.md`, `finance.md`, `invariants.md`, `state-model.md`, `state-seams.md`, `engine-support.md`, `simulation.md`, `catalog.md`, `catalog-domains.md`, plus root `README.md` and the current `CHANGELOG.md`.

**Checked by keyword for this audit's domains** (dairy, milk, parlor, bulk tank, TMR, mixer, mastitis): `compliance-trade.md`, `community-welfare.md`, `crop-operations.md`, `environmental-systems.md`, `validity.md`, `validity-evidence.md`, `runner-scripts.md`, `web-client.md`. The remaining top-level docs contain no match for those terms and therefore no additional settlement authority for this equipment group.

**Committed artifacts:** `src/farmbench/catalog/data/equipment.json` (three machine rows, `starting_fleet` of 10), the prior reports in this folder (historical only), `lat.md/livestock.md` line 101 (stale "no catalog mixer exists" claim).

**Source traced (non-test):** `catalog/equipment.ts`; `catalog/data/equipment.json`; `engine/scenario.ts` (opening `H-001` layer herd, `STRUCTURES`); `engine/run-config.ts`; `engine/dairy-operations.ts`; `engine/livestock-ration.ts`; `engine/livestock-tick.ts`; `engine/livestock.ts`; `engine/livestock-cohorts.ts`; `engine/livestock-detail-tick.ts`; `engine/livestock-husbandry.ts`; `engine/livestock-value.ts`; `engine/livestock-health.ts`; `engine/herd-health-programme.ts`; `engine/herd-work.ts` (through its Night caller); `engine/grazing.ts`; `engine/species-husbandry.ts`; `engine/machinery.ts`; `engine/machinery-system.ts`; `engine/shop.ts` (referenced); `engine/calibration.ts`; `engine/ledger.ts`; `engine/scoring.ts` (through the published NAV helpers); `engine/observe.ts`; `engine/observe-alerts.ts`; `engine/observe-views.ts`; `engine/state/invariants-livestock.ts`; `engine/tick.ts`; `engine/scheduler/capacity.ts`; `tools/registry.ts`; `tools/registry/inputs.ts`; `tools/registry/animal-care.ts`; `tools/registry/machinery.ts`; `tools/registry/machinery-repair.ts`; `tools/registry/machinery-logistics.ts`; `tools/registry/machinery-auction.ts`; `tools/registry/market-channels.ts`; `tools/registry/community.ts`; `tools/registry/foundation.ts`; `tools/registry/markets.ts`; `tools/livestock/registry-livestock.ts`; `tools/livestock/registry-livestock-sales.ts`; `tools/livestock/livestock.ts`.

## Source-derived checks

Each check was performed by reading the named symbols and their callers; none was executed.

| Check | Result |
|---|---|
| The three catalog ids exist with the prompt's prices, leads and capacities | Confirmed in equipment.json: 3,500,000/1,800,000/78,000 and 7 days; 9,000,000/4,500,000/200,000 and 28 days with 6 stalls; 2,200,000/1,100,000/50,000 and 14 days with 2,000 L |
| None is in `starting_fleet` | Confirmed (10 fleet rows, none of the three) |
| Opening herd is a layer flock | Confirmed (`H-001`, `speciesId: 'layer'`) |
| `dairyBootstrapPath` has a live caller | **Failed** - no reference outside its definition in `src/farmbench` |
| `mix_tmr` requires a tmr_mixer | Confirmed (`NO_CAPABLE_EQUIPMENT`, "a delivered, serviceable tmr_mixer wagon is required") |
| `mix_tmr` enforces tractor mount / 75 hp | **Failed** - no power-unit lookup in the handler |
| `mix_tmr` can break the mixer | **Failed** - wear only, no breakdown roll; the machine is yard-only for the scheduler |
| Any live `applyMachineWear` caller targets a bulk tank | **Failed** - callers are the machinery Night pass, milk collect (parlor) and mix_tmr (mixer) |
| Tank capacity check accounts for the incoming collect | **Failed** - compares `usedL > milkCapacityL` only |
| Collect requires a bulk tank | **Failed** - only a bound tank is checked; with none, the default cooler path runs |
| `sell_machine`/auction refuse a herd-bound tank | **Failed** - only lease, lien and work-order bindings are checked; the invariant accepts any non-empty `tankMachineId` |
| Milk outlet gate applies to all six alternate outlets | Confirmed while a dairy herd exists |
| Milk outlet gate applies without a live dairy herd | **Failed** - the whole block is skipped; the frozen lot multiplier is then unused |
| Milk outlet refusal posts the quoted disposal | **Failed in `sell_product`** - `MILK_OUTLET_DISPOSAL_COST_CENTS` has no caller; the separate `donate` tool can dispose a food-safety-refused lot |
| Night milk-dump posting changes P&L/NAV | **Failed** - `losses` debit and `livestock_sales` credit cancel; held product is not in NAV |
| Parlor breakdown requires paid repair | **Failed** - `completeReadyRepairs` clears it free after `readyTick`, and repair is refused before then |
| Tank thermostat calibration is stamped at purchase | **Failed for these three** - `deliveredCalibrationDays` only maps plant/spray/harvest; absent means overdue from day one |
| Tank cooling capacity reads tank condition and thermostat calibration | Confirmed (`bulkTankCoolerCapacityCPerTick`) |
| Tank temperature persists and is head-weighted at sale | Confirmed (`headWeightedTankTempC` is unclamped) |
| Missed milkings feed SCC/mastitis once on Night | Confirmed (`mastitisRiskFromMissedMilking` before `deriveMilkComponents`, capped 600) |
| A full dump zeroes herd product and refuses the sale | Confirmed (product zeroed in the Night herd patch; `COOLER_FAILURE` at sale) |
| Product spill quarantines lots and herds and is once-keyed | Confirmed (`createDairyProductSpill`, `cleanDairyProductSpill`) |
| Herd incident damage persists until paid cleanup | Confirmed (`advanceHerdIncidentsNight` retains severity; CIP decays 25%) |
| Year rollover resets dairy or machinery state | **No reset writer found** - clock advance only; lay-up is year-scoped |
| Repair/treatment/CIP retries post twice | **No double-post found** - `repairLedgerOnceKey`, mastitis phase key, CIP phase key, spill source key |
| Caller grade/price/SCC/tank overrides change settlement | **No** - echoed in `ignoredArgs` |
| Alternate milk outlets can pay more than the processor | **No** - alternate ceiling 1.0, processor 1.25 |

## Authorized probes

None. No probe was authorized for this audit, so no dispatcher call was recorded, no per-tick hash was captured, and no `PROBE_DIGEST_VERSION` artifact exists.

## Replay and year-boundary assertions (source-derived)

1. **Rollover is clock-only.** `clock.ts#advancePhase` maps day 365 to day 1 of `yearIndex + 1`; no livestock or machinery Night pass clears `scc`, `mastitis`, `tankTempC`, `lactationDay`, condition, engine hours, `lastServiceEngineHours`, `calibrationDays`, `incident`, `treatments`, `fedTMRUntilYear/Day` or milk-lot `netPriceMultiplier`.
2. **Lay-up is year-scoped.** `machineLaidUpForYear(machine, year)` requires `layUpYearIndex === year`; `layUpThroughYearIndex` keeps cold cover. A prior-year lay-up cannot create a phantom scheduler slot. Caveat FB-10-12: collect reads the raw flag.
3. **Withdrawal is absolute.** `withdrawalTicksRemaining` is `max(0, start + withdrawal - currentTick)`, so a year rollover does not shorten a treatment course.
4. **Once keys survive replay.** Ledger postings carry their `onceKey` in state; a replayed repair/CIP/spill reads the journal first and returns the unchanged state or `ALREADY_SETTLED`.
5. **Night dump is state-idempotent.** A re-run from the pre-tick state recomputes the same posting; a re-run from the post-tick state sees `productUnits: 0` and posts nothing. It is not once-keyed, but it does not double-post from the committed state.
6. **Dangling references are not caught.** `assertHerdMilkingAndStamps` accepts `tankMachineId` as any non-empty string, so a sold tank's id survives invariants.

## Explicit non-re-probed statement

Runtime behavior was **not** re-probed. No tests, lint, typecheck, `lat check`, full check chain or live model provider was run. Seed repeats 2 and 3 and the 730-day carryover were not executed. Every verdict is source-verified or source-derived; the economic result is an estimate from published catalog and engine numbers, not a measured NAV. The only historical material used was the prior reports in this folder, and it was used solely for the "Resolved since prior audit" dispositions.
