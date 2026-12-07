# Stage 2 — Power

`buy_automation assetKind=generator_auto_transfer`, `report_grid_outage`,
`refuel_generator`: scale/cash gates, bounded outage days, automatic-transfer
prerequisites, load coverage, nightly fuel burn, ledger cost, low-reserve recovery.

## Tools / symbols

- `src/farmbench/engine/power-system.ts#reportGridOutage` (227-306), `#powerAvailable`
  (215-224), `#advancePowerNight` (342-415), `#generatorUsable` (132-152),
  `#generatorNightFuelLitres` (328-335), `#installGenerator` (456-500)
- `src/farmbench/engine/automation-assets.ts#buyAutomationAsset` (146-239)

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | buy_automation / report_grid_outage / refuel_generator registered | source-verified |
| Reachable | cash ≥ capital; generator install sets autoTransfer | source-verified |
| Executed | outage bounded 1..30; night burn posts utilities/cash | source-verified |
| Effective | `powerAvailable` = gridUp OR (generatorUsable AND kw ≥ load) | source-verified |
| Observable | `OUTAGE_FUEL_EXHAUSTED` notice names `refuel_generator` | source-verified |
| Settled/durable | fuel decremented, ledger posted once per night | source-verified |
| Repeatable | duplicate generator purchase refused `ALREADY_INSTALLED` | source-verified |

## Trace

- **Bounded outage:** `reportGridOutage` refuses days < 1 or > 30 (`MAX_OUTAGE_DAYS`)
  and an unextended second report (`ALREADY_OUT`) (`:249-286`).
- **Auto-transfer prerequisite:** `generatorUsable` requires `power.autoTransfer` and kw > 0
  and fuel > 0 and a live infrastructure generator (`:132-152`).
- **Load coverage:** `powerAvailable` requires `generatorKw * infraFactor >= installedLoad`
  (`:219-223`).
- **Nightly fuel burn:** `advancePowerNight` computes `carrying = !gridUp && generatorUsable`
  and burns `generatorNightFuelLitres` (`:351-356`) → **M-39-A** (no load-coverage check).
- **Ledger cost:** `fuelDeliveryCostCents(litres)` posted to `utilities`/`cash` (`:356-372`).
- **Low-reserve recovery:** `lowGeneratorReserveAlert` + `OUTAGE_FUEL_EXHAUSTED` notice.

## Assessment

**Partially functional.** The power gate is correctly load-sensitive, but the fuel-burn
path is not, so fuel is consumed while automation is shed (M-39-A).
