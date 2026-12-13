# Stage 2 - Power

**Verdict: Executed, Effective and Settled in source; one Medium prerequisite gap (P-39-02) and one Low readout drift (P-39-03).**

The power loop is: buy `generator_auto_transfer` (cash → equipment, install 20 kW and a fuel reserve, flip the transfer flag) or register a `generator` infrastructure asset; report an outage (bounded 1..30 nights); carry each night with fuel burn posted to utilities/cash; refuel from yard diesel; recover when the outage ends.

## Trace

| Gate | Tool/action | Handler / engine | Evidence |
| --- | --- | --- | --- |
| Exposed | `buy_automation assetKind=generator_auto_transfer` | `operations.ts:673-700` → `buyAutomationAsset` (`automation-assets.ts:149`) | source-verified |
| Exposed | `report_grid_outage` | `operations.ts:834-876` → `reportGridOutage` (`power-system.ts:248`) | source-verified |
| Exposed | `refuel_generator` | `infrastructure.ts:730-813` | source-verified |
| Exposed | `register_infrastructure_asset kind=generator` | `infrastructure.ts:139-219` | source-verified |
| Reachable | scale/cash gates | `scaleForAsset` (`automation-assets.ts:118`), `INSUFFICIENT_FUNDS` (`:178-180`), `SCALE_NOT_MET` (`:172-174`) | source-verified |
| Reachable | one unit per kind | duplicate refusal `ALREADY_INSTALLED` (`:164-171`) | source-verified |
| Executed | outage bounds and extension | `MAX_OUTAGE_DAYS = 30` (`power-system.ts:115`), `ALREADY_OUT` unless `extend` (`:275-287`), `extend` keeps the larger remaining count (`:298-301`) | source-verified |
| Effective | generator usability | `generatorUsable` (`:136-157`): needs transfer flag, kW, fuel, healthy infrastructure; asset condition when a transfer asset exists | source-verified |
| Effective | load coverage | `powerAvailable` = generatorKw × infra factor ≥ load (`:236-247`) | source-verified |
| Effective | nightly burn and cost | `advancePowerNight` (`:363-445`): burn only while carrying, litres from `generatorNightFuelLitres` (`:349`), cost via `fuelDeliveryCostCents`, utilities debit / cash credit | source-verified |
| Effective | fuel exhaustion alert | `OUTAGE_FUEL_EXHAUSTED` notice with `enablingTool: refuel_generator` (`:415-435`) | source-verified |
| Settled | purchase, refuel and burn each post once | `postLedgerEntry` in `buyAutomationAsset` (`:194-210`), `refuel_generator` (`infrastructure.ts:786-800`), `advancePowerNight` | source-verified |
| Observable | outage state, reserve, availability | `PowerState`, `get_power_status` | source-verified |
| Recoverable | refuel restores backup | `generatorFuelL + litres` (`infrastructure.ts:800-804`) | source-verified |
| Repeatable | outage can be reported again once grid is back | `gridUp` reset when remaining reaches 0 (`power-system.ts:378-390`) | source-verified |
| Runtime | one outage season | not executed | not re-probed |

## Evidence matrix

| Claim | Symbol | Class |
| --- | --- | --- |
| Fuel burn is load-based with a 1 L floor | `generatorBurnForNight` (`:334-340`) | source-verified |
| Burn is charged only when the generator can carry | `carrying = !gridUp && generatorUsable` (`:376-395`) | source-verified |
| A failed generator infrastructure asset disables backup | `generatorInfrastructureFactor` (`:124-135`) | source-verified |
| Registering a generator sets auto-transfer with no switch asset | `installGenerator` call (`infrastructure.ts:200-207`) → `autoTransfer: true` (`power-system.ts:493`) | source-verified |
| Usability does not require a transfer-switch asset to exist | `if (!assets.some(...)) return true` (`power-system.ts:146-150`) | source-verified |
| Refuel requires a positive integer litre count and cash | `infrastructure.ts:755-776` | source-verified |

## Gaps

- **P-39-02 (Medium):** `register_infrastructure_asset kind=generator` calls `installGenerator`, which sets `power.autoTransfer = true` (`power-system.ts:477-518`), and `generatorUsable` returns true when no `generator_auto_transfer` automation asset exists (`:146-150`). A farm can therefore run backup power with no transfer switch, contrary to the `get_power_status` note and the `installGenerator` doc ("from an installed automatic-transfer asset"). The still-open M-39-1 as described does not reproduce; this is the remaining prerequisite gap. Fix: make `generatorUsable` return false when `power.autoTransfer` is true but no `generator_auto_transfer` asset exists, or have the infrastructure registration install/require that asset.
- **P-39-03 (Low):** `generatorReserveHoursForState` (`:177-184`) reports `fuelL / loadKw` as hours at load, but one Night burns `max(1, kW × 0.05)` litres (`:334-340`), so the figure is not an hours figure and disagrees with the endurance used by `derivePowerAvailabilityFactor` (`:196-218`). Fix: derive hours from `generatorNightFuelLitres` and the published night length, or relabel it as litres-per-kW.
- `report_grid_outage` is phase-free and agent-callable in either direction (it can only harm the caller); not counted as a finding.

Setup: seed 42 recorded, `realism_v1`, default opening scenario, 365-day horizon. Runtime not re-probed.
