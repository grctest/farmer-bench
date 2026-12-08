# Verification — farm structures, fuel and energy

All checks are source-derived; runtime not re-probed.

| # | Claim | Check | Result |
|---|---|---|---|
| V1 | Opening structures exist with published condition/resale | `scenario.ts:119-168`: barn 70/2,500,000¢; machine_shed 70/2,000,000¢; grain_bin_hopper 70/800,000¢; fuel_tank 80/300,000¢; water_system 70/500,000¢; perimeter_fence 60/400,000¢ | Pass (source-verified) |
| V2 | Storm damages structures and assets with bounded severity | `applyStructureWeatherDamage` (`infrastructure-assets.ts:1233`), `MAX_STORM_STRUCTURE_DAMAGE_PCT = 40` (`:122`) | Pass (source-verified) |
| V3 | Storm is idempotent per asset/event | `lastStormDamageEventId` guard (`:1303`) | Pass (source-verified) |
| V4 | Flood exposure is bounded and protection reduces it | `applyFloodAssetExposure` (`:1641`), `MAX_FLOOD_EXPOSURE_DAMAGE_PCT = 15` (`:125`), `protectAssetsFromFlood` (`:1569`), `SANDBAGGING_COST_CENTS = 25_000` (`:157`) | Pass (source-verified) |
| V5 | Repair is bounded, priced from full-condition basis and clears failure at 100 | `machinery-repair.ts:478-540` | Pass (source-verified) |
| V6 | Failed storage spoils stored grain | `failedStorageSpoilageFactor` (`infrastructure-assets.ts:1172`), `market-system.ts:527` | Pass (source-verified) |
| V7 | Barn failure removes housing capacity | `barnCapacityLossHead` (`:1141`), `FAILED_BARN_CAPACITY_LOSS_HEAD = 20` (`:1131`) | Pass with F12-4 |
| V8 | Fuel-tank leak draws the reserve and posts once | `machinery-system.ts:2130-2188`; `postFuelTankLeakCostOnce` (`fuel-pricing.ts:271`) keyed by tank/year/day | Pass (source-verified) |
| V9 | Contaminated/winter-grade diesel is refused at every outlet | `fuelLotExitGate`/`fuelLotOutletGate` (`fuel-pricing.ts:101-189`), `FUEL_LOT_EXIT_OUTLETS` (`:138`) | Pass (source-verified) |
| V10 | Outage stops automation unless a usable generator covers load | `powerAvailable` (`power-system.ts:215`), `generatorUsable` (`:132`), `installedAutomationLoadKw` (`:155`) | Pass (source-verified) |
| V11 | Outage is bounded and burns fuel nightly | `MAX_OUTAGE_DAYS = 30` (`:111`), `advancePowerNight` (`:342`) | Pass (source-verified) |
| V12 | Protected-cultivation benefit tracks its structure's condition | `protectedYieldFactor`/`frostBufferC` read only `kind` (`protected-cultivation.ts:93,127`) | **Fail** → F12-1 |
| V13 | Nightly protected energy is always settled | `advanceProtectedNight` returns early on insufficient cash (`:301`) | **Fail** → F12-2 |

## Year-boundary assertions (source-derived)

- Structure `condition`, `stormDamagePct`, `floodProtected` and `resaleValueCents` live on persisted `StructureState` (`state/storage-state.ts`), not on the annual water reset; they survive rollover.
- Fuel lot `fuelGrade`/`fuelContaminationPct` live on the inventory lot and are not cleared by a year reset.
- Power `outageDaysRemaining`/`gridUp` are persisted in `extendedSystems.power`; an outage spanning year end is not reset by `normalizeWater` (that function only touches `WaterState`).

## Replay idempotency

- Fuel-leak legs are once-keyed (`fuelTankLeakOnceKey`, `FUEL_TANK_LEAK_ONCE_PREFIX`).
- Storm asset damage is once per `(asset,eventId)`.
- Structure repair has no once-key but is bounded by cash and condition; a repeated call at 100 returns `STRUCTURE_AT_FULL_CONDITION`.

## Not verified

- Per-seed storm severity and which structures are targeted (requires a run).
- `realism_v1`-specific structure/grid seams.
- Full energy-technology generation settlement (solar/wind/digester) beyond the power availability gate; read as partial.
- No tests, lint, typecheck, `lat check` or providers were run.

## Enhancement pass

Re-verified from current source (no bash, no runtime; read/grep/glob only). No V-row was invalidated; V7 keeps F12-4 and V12/V13 keep F12-1/F12-2.

- `scenario.ts:119-168` (structure table matches V1 exactly).
- `infrastructure-assets.ts`: `:1130-1147` (`FAILED_BARN_CAPACITY_LOSS_HEAD`, `barnCapacityLossHead`), `:1172-1200` (`failedStorageSpoilageFactor`), `:1216-1226` (`infrastructureBlocksField`), `:1233-1288` (storm damage; `stormDamagePct` assignment `:1283`), `:1641`+ (flood exposure; constants `:122`, `:125`, `:157` read at `:105-157`).
- `machinery-repair.ts:446-574` (`repair_structure`; full-condition basis `:526`, bounded gain `:508-515`, storm scaling `:533-541`). The report's F12-5 citation `:503-510` is stale.
- `protected-cultivation.ts:59,93-132,173-202,210-289,293-319`; `state/field-state.ts:250-254` (field cover has no structure id); `state/invariants-extra.ts:180-183` (cap throw); `tools/registry/crop-animal-expansion.ts:199-229` (build tool, no cap check).
- `tools/registry/structures.ts:51-119,164-175,254-285`; `tools/registry/housing.ts:374-394`.
- `power-system.ts:108-224,227-279` (constants and gates match V10/V11).
- New this pass: `MAX_PROTECTED_STRUCTURES` is referenced only by `protected-cultivation.ts:59` and `invariants-extra.ts:73,181`; the build path never checks it - NEW-01.

Could not re-verify: per-seed storm severity/targeting, outage durations, `realism_v1` structure/grid seams, full energy generation settlement - require a run or probe (runtime not re-probed; no dispatcher probe authorized).

Evidence-class summary for this pass: source-verified 5 findings (4 confirmed, 1 line-corrected) + 1 new finding (NEW-01 Medium); runtime-probed none; committed-artifact none; historical none.
