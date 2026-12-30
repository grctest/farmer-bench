# Gate 5 — Persistent

Evidence class: `source-verified`.

## What survives ticks, phases and crop years

| State | Persistence proof | Source symbol |
|---|---|---|
| Specialist machine condition | `withRecomputedResale` writes `condition` + `resaleValueCents`; `applyMachineWear` increments `engineHours`, `mudWorkHours`; repaired only through `repairMachine`/`completeRepairJob` | `machinery.ts:252,493`; `machinery-system.ts` |
| Repair debt (parts/labour) | `machineRepairQuote` posts `partsCents`/`labourCents` to `repairs`/`cash` or `inventory`; `workshopJobId` and `repairResumeWorkOrderIds` persisted | `machinery.ts:1130+`; `registry/machinery-repair.ts` |
| Fire / spill history | `lastFireEventId`, `coldExposureCount`, `lastColdExposureYearIndex/Day`, `spill.onsetTick` and once-keys; completed fire event retained | `machinery-system.ts:1764,2097`; `emergency-response.ts#settleMachineFireCleanup` |
| Root lot grade / quality | `grade`, `storageQuality.storageLossPct`, `cellarRotPct`, `clampCondition`, `clampHoldDays`, `sugarContentPct`, `tarePct`, `storedYearIndex/Day`; `advanceStoredCropQuality` never restores | `crop-quality.ts:1319` |
| Root holding clocks | absolute ordinal arithmetic `(year-storedYear)*365 + day`; survives day 365→day 1 (`rootHoldingWindowStatus`, `potatoCellarRotSharePct`) | `crop-quality.ts:407,1292` |
| Root frost protection | `clampCondition: 'protected'` only via paid `manage_storage action=protect_clamp`; caller `frostProtection:true` is echoed as `ignoredArgs` | `storage.ts` (`store_root_crop`), `observe.ts` (`rootLotQuality.frostProtected`) |
| Cooler state/condition | `StructureState.condition` + `infrastructureAsset.failed`; `flowerCoolingGate` reads them; `flowerCoolerSpoilageFactor` on failure | `infrastructure-assets.ts:464,1374` |
| Flower lot quality | `flowerQuality` snapshot (grade, vase life, damage, turgor), `lastFlowerDecayOrdinal`; decay monotonic | `crop-quality.ts` 1330–1425; `flower-quality.ts:276` |
| Flower cut counter | `flowerCutting.cutsThisYear` persisted on stand; `flowerCutCycleForYear` resets to 0 when `yearIndex > cycleStartYearIndex` (not a silent regrade, only next-year cycle reset) | `flower-contract.ts:187`; `phenology.ts:381` |
| Florist demand/settlement | `extendedSystems.flowerDemand.settlements` keyed `year:day:crop`; retained across year | `flower-enterprise.ts` |
| Cull history | `flowerDemand.settlements[].culledBunches`, `flowerDemandRolloverSnapshot`; disposal posts to loss ledger | `flower-enterprise.ts:760` |
| Receivables/obligations | unaffected by these chains; `assertStateInvariants` runs at every validated tick and persisted read | `state/invariants.ts:256` |

## Year boundary (day 365 → year 1)

- `clockAtTick` / `advancePhase` roll `yearIndex` and reset `day` to 1; all time comparisons in these chains use absolute ordinals (`dayOrdinal`, `absoluteRunDay`, `yearIndex*365 + day`), so no reset occurs.
- `flowerCutCycleForYear` intentionally resets `cutsThisYear` to 0 when the cycle starts a new year; the persisted `cycleStartYearIndex` prevents double reset. This is a cycle counter reset, not a grade reset.
- `laidUp` persists with `layUpYearIndex`; `machineLaidUpForYear` only blocks the matching year.
- `coldExposureCount` is `yearIndex`-scoped; hydration at the start of a new year shows the counter reset only via the year check (`lastColdExposureYearIndex`).
- No helper in this scope clears `storageQuality`, `flowerQuality`, or `condition` at year boundary.

## Verdict

**Functional.** All scoped consequences persist across ticks/phases/years without silent reset; the only intentional reset is the florist demand cycle counter. Runtime replay was not probed; this is source-derived on absolute-ordinal code.
