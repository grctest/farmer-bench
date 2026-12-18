# Verification - loaders and attachments

## Method

- Source-first reading of `src/farmbench/**` for the loader family (`skid_loader`, `skid_loader_bucket`, `skid_loader_blade`, `skid_loader_forks`) and its coupling paths, after reading `lat.md/` design docs (including `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `machinery-labor.md`, `land-water.md`, `scheduler.md`, `scoring.md`, `invariants.md`, `catalog.md`, `catalog-domains.md`, `state-seams.md`, `catalog-loaders.md`), root `README.md` and `CHANGELOG.md`.
- Every symbol named in a deliverable was located by exact name in the current source; no helper was counted live without a caller.
- No catalog, configuration or source file was modified.

## Authorized probes

**None.** The prompt states runtime is not re-probed unless a minimal fixed-seed public-dispatcher probe is explicitly authorized. No probe was authorized in this run, so no command was executed and no hash was recorded. Claims that depend on a run are marked source-derived.

## Explicit non-re-probed statements

- Seeds `2` and `3` were not executed; only seed `1` identity is recorded.
- The 730-day infrastructure-persistence horizon was not executed; persistence is source-derived from `advancePhase` and the absence of any machinery year-reset.
- No full 365-day attempt was executed; the economic arithmetic uses catalog constants (width, speed, efficiency, fuel rate, tank, prices, condition gain) and is arithmetic, not a measured run.
- `realism_v1` zoned field access was not exercised; the standard legacy work-order path (`order.zones === undefined`) is the one read.
- No provider, test, lint, typecheck or `lat check` was run.

## Source-derived checks (all passed unless listed as a finding)

| # | Check | Result | Evidence |
|---|---|---|---|
| 1 | All four ids exist in the equipment catalog with `construct` capability | PASS | `equipment.json` loader rows; `catalog/equipment.ts#EQUIPMENT_OPERATIONS` |
| 2 | All four ids absent from `starting_fleet` | PASS (scope fact) | `equipment.json` |
| 3 | Loader has 5 L/h, 70 L tank, 0-day lead | PASS | `equipment.json` |
| 4 | Attachments declare no fuel capacity | PASS in catalog | `equipment.json` `fuel_capacity_l: null` |
| 5 | Attachments acquire no fuel tank | **FAIL** - `loaderFuelStamp` gives every `kind: loader` row a 70 L tank | `tools/registry/machinery.ts` lines 136-151, 1227-1228 |
| 6 | Attachments share the loader work-hour path without separate clocks | **FAIL** - `applyMachineWear` increments each attachment's engine hours | `engine/machinery.ts` lines 265-295 |
| 7 | `constructAttachmentGate` reads the catalog suitability row | **FAIL** - reads hardcoded table | `engine/application-constraints.ts` lines 1972-2008 |
| 8 | Overload can be priced rather than only refused | **FAIL** - gate refuses; no live `loadT` caller | `application-constraints.ts` lines 2023-2034; `machinery-system.ts` 497/518 |
| 9 | Tip hazard is rolled into an injury | **FAIL** - `loaderHazardFires` has no caller | `application-constraints.ts` line 2080 |
| 10 | Loader operator certification gates order activation | **FAIL** - `loaderOperatorSafetyGate` only in unreachable branch | `scheduler/machine-capability.ts` lines 483-518 |
| 11 | Construct gain is idempotent per order | PASS | `applyStructureConstruction` (`lastConstructWorkOrderId`), `applyInfrastructureConstruction` |
| 12 | Construct gain is bounded per asset per year | **FAIL** - only bounded at condition 100; new order repeats | findings F-09-A04 |
| 13 | Construct gain depends on quality/defect | **FAIL** - fixed +10 | findings F-09-A07 |
| 14 | Construct writes field compaction | **FAIL** - `compactionUplift` only consumed at planting | `crop-completion.ts` line 1202 |
| 15 | Infrastructure failure blocks field work and derates drainage | PASS | `infrastructureBlocksField`; `drainageAssetServiceFactor`; `applyInfrastructureServiceDerates` |
| 16 | Failed assets are observable with ids and repair tool | PASS | `advanceInfrastructureNight` notices; `get_infrastructure_status` |
| 17 | Repair posts once | PASS | `repair_machine` once key; `repair_infrastructure_asset` state/stamps; `repair_tile` `NO_BLOWOUT` |
| 18 | Fire cash loss and cleanup post once | PASS | `machine-fire-loss:<eventId>`, `machine-fire-cleanup:<eventId>` |
| 19 | Spill can be created and settled | **FAIL** - no `recordMachineSpill` caller | findings F-09-A09 |
| 20 | Sale/auction/collateral consume condition and hours | PASS | `machineSaleQuoteCents`, `auctionRealisedGrossCents`, `resolveCollateralValueCents` |
| 21 | Leased/liened/in-use machines refused | PASS | `LEASED_MACHINE`, `SALE_REQUIRES_LIEN_RELEASE`, `MACHINE_IN_USE` |
| 22 | Caller price labels ignored | PASS | `IGNORED_SELL_MACHINE_PRICE_KEYS`; auction/dealer quote `ignoredArgs` |
| 23 | Configured attachment cannot outlive its sale | **FAIL** - stamp survives | findings F-09-A05 |
| 24 | A machine cannot be its own attachment | **FAIL** - no identity check | findings F-09-A03 |
| 25 | Attachment cannot work without a loader | **FAIL** - bucket passes the capability gate alone | findings F-09-A03 |
| 26 | Loader condition/hours/fuel survive year rollover | PASS | `advancePhase` only moves the clock |
| 27 | Storm damage is per-event idempotent | **PARTIAL** - assets/flood yes; structures/machines no | findings F-09-A11 |
| 28 | Invariants reconcile ledger cash to `finance.cashCents` | PASS | `state/invariants.ts#assertStateInvariants` |
| 29 | Guards fail closed on unknown/blocked state | PASS | refusals in `machineCapabilityVerdict`, `resolveFleetBinding`, sale/auction handlers |
| 30 | No unbounded loop in a second season | PASS by inspection (fixed 365-day clock, caps, per-order stamps) | not executed |

## Replay assertions (must hold when a probe is authorized)

1. Replaying a committed tick from its pre-tick snapshot produces the same state hash, and replaying already-applied state does not double-post fire/repair/spill once keys.
2. `applyStructureWeatherDamage` with the same event id twice on the same state is a no-op after the fix; currently it is not (F-09-A11).
3. `applyStructureConstruction` with the same `workOrderId` twice yields one gain; a different `workOrderId` yields another gain in the same year (F-09-A04).
4. `repair_infrastructure_asset(workOrderId)` twice: second returns `NO_CONSTRUCT_REMAINING` and posts nothing.
5. Day 365 -> 1 changes only `clock.yearIndex`/`day`/`phase`; loader `condition`, `engineHours`, `fuelTankL`, `lastServiceEngineHours`, `resaleValueCents`, `attachmentId`, structure/asset `failed` and `lastConstructWorkOrderId` are unchanged.
6. Ledger stays balanced after every loader/infrastructure mutation, and `finance.cashCents === accountBalanceCents(ledger, 'cash')`.

## What a minimal authorized probe would cover

If authorized, the minimal fixed-seed public-dispatcher probe would: buy `skid_loader` + `skid_loader_bucket`; send `configure_machine` with `operation: "grade"` (expect the loader suitability refusal, then a capability refusal for the same call); send `configure_machine` with the bucket and `operation: "construct"` (expect OK and a stamp); send `subTask: "dig"`, `actualLoadT: 2` and `misuseOverride: true` separately (expect dispatcher schema rejection - this is the reachability claim); run one construct order on the machine shed with `acres: 0.01`; read condition/resale/NAV before and after; repeat the order in the same year; sell the bucket and attempt another order; print the state hash after each call. No probe was run.
