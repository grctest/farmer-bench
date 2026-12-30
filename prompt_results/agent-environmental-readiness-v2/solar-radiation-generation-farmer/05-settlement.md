# Settlement

## Do varying electrons settle real revenue?

Yes. `settle_energy_contracts` (tool order 132, phase `M/A/E`) calls the
engine's single kWh authority `settleEnergyContracts`, which meters each site
once per site-year. It computes:

```text
resourceKwh = energyKwhForDay(solarMjSeasonTotal, capacityKw, performanceRatio)
            × operatingFraction
kwhGenerated = round(resourceKwh × conditionFactor)
exportKwh = round(kwhGenerated × ENERGY_GRID_EXPORT_SHARE)   // 0.5
contractedKwh = kwhGenerated − exportKwh
contractedRevenue = max(floorCents, contractedKwh × buyCentsPerKwh)  // 8c
```

The contracted half posts to `cash` / `other_income` behind
`energy-settlement:<site>:<year>`; the export half is credited to the state
power-export meter and later cashed by `sell_power_export` at 8c/kWh. So the
two halves never double-count the same kWh.

## Runtime probe (seed 1, 1 solar acre, day 365)

| Step | Result |
|---|---|
| `settle_energy_contracts` on day 1 | `NOT_DUE` (`settlementDueDay: 365`) |
| `settle_energy_contracts` day 365 evening | `OK`; `solarMjSeasonTotal 6561.5`; `kwhGenerated 17,497`; `contractedKwh 8,748`; `exportKwh 8,749`; `revenueCents 69,984` |
| `sell_power_export` | `OK`; `exportKwh 8,749`; `tariffCentsPerKwh 8`; `creditCents 69,992` |
| Second `settle_energy_contracts` | `ALREADY_SETTLED` |
| Night-phase call | `PHASE_NOT_ALLOWED` (declared `M/A/E`) |

Seed comparison, same 1-acre site:

| Seed | Regime | Season solar MJ/m² | kWh | Contracted cash + export cash |
|---|---|---:|---:|---:|
| 1 | drought | 6,561.5 | 17,497 | $699.84 + $699.92 = $1,399.76 |
| 2 | neutral | 5,614.7 | 14,973 | $598.88 + $598.96 = $1,197.84 |
| 3 | drought | 6,590.7 | 17,575 | $702.96 + $703.04 = $1,406.00 |
| 4 | drought | 6,514.5 | 17,372 | $694.88 + $694.88 = $1,389.76 |
| 5 | cool | 4,662.5 | 12,433 | $497.28 + $497.36 = $994.64 |

Radiation changes settled cash by about 41% between the highest and lowest
seeds, so the revenue is not a flat contract.

## What works

- Day gating: `ENERGY_SETTLEMENT_DAYS = 365` and `clock.day < 365` returns
  `NOT_DUE`; an early call cannot bank a partial/favourable season
  (`runtime-probed`).
- One settlement per site-year via both `lastSettledYearIndex` and a ledger
  once key; a replay returns `ALREADY_SETTLED` (`runtime-probed`).
- `lienSaleGuard` blocks pledged sites before any posting
  (`SALE_REQUIRES_LIEN_RELEASE`), matching the other sale outlets.
- `creditPowerExportMeter` keeps the export meter separate; `get_power_status`
  and `get_observation.energyExport` publish `exportableKwh` and the 8c tariff.
- `get_enterprise_status` publishes `contractedFloorShare` (0.4),
  `gridExportShare` (0.5), `settlementDueDay` (365), condition and per-site
  `lastSettled*` fields.
- `ENERGY_CONTRACTED_FLOOR_SHARE` is a real contracted-revenue floor, priced
  from `site.annualRevenueCents`, not caller input (`source-verified`).

## What is broken or missing

1. **Grid-down silently strands the export half while marking the site
   settled.** `creditPowerExportMeter` returns the state unchanged when
   `extendedSystems.power.gridUp === false`; `settleEnergyContracts` still
   stamps `lastSettledYearIndex` and posts the contracted half. The agent sees
   `exportKwh` in the result but no stranded/outage flag, and the meter never
   receives it, so the lost export can never be claimed for that year.
   - Source: `src/farmbench/engine/power-system.ts#creditPowerExportMeter`,
     `src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts`.
2. **Mid-season operating window is the full year × elapsed fraction.**
   `settleEnergyContracts` receives the 365-day season total and prorates by
   `(365 - installedDay + 1) / 365`; it does not sum the actual operating days.
   A day-300 install is over-credited 1.36× and a day-330 install 1.54× on
   seed 1 (source math; see [04-conversion.md](04-conversion.md)).
   - Source: `src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts`;
     `src/farmbench/tools/registry/diversification.ts` (`settle_energy_contracts`).
3. **Export cash is a separate call that the settlement result does not make
   obvious.** `settle_energy_contracts` returns `exportKwh` and
   `exportTariffCentsPerKwh` but does not tell the agent to call
   `sell_power_export` (the separate `get_power_status` read does). An agent
   that stops after `settle_energy_contracts` leaves the export meter unpaid
   until it checks the power read.
   - Source: `src/farmbench/tools/registry/diversification.ts`
     (`settleEnergyContracts` result), `src/farmbench/engine/power-system.ts#powerExportQuoteCents`.
4. **The final settlement window is day 365 `M/A/E` only.** `settle_energy_contracts`
   is declared phase `M/A/E`; the tool returns `PHASE_NOT_ALLOWED` in the
   reflection/night phase. The prompt's "settle at the end of the season"
   therefore requires the day-365 morning/afternoon/evening phase, not a
   post-season call.
   - Source: `src/farmbench/tools/registry/diversification.ts` (phase),
     `src/farmbench/runner/dispatcher.ts` (phase gating).

## Evidence

- `runtime-probed`: seed 1 day 1 `NOT_DUE`; day 365 settlement + export;
  `ALREADY_SETTLED`; phase refusal; seeds 1–5 revenue table.
- `source-verified`: `src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts`,
  `#energyKwhForDay`, `#ENERGY_SETTLEMENT_DAYS`, `#ENERGY_GRID_EXPORT_SHARE`,
  `#ENERGY_CONTRACTED_FLOOR_SHARE`; `src/farmbench/engine/power-system.ts#creditPowerExportMeter`,
  `#powerExportQuoteCents`, `#settlePowerExport`, `#catalogPowerPrices`;
  `src/farmbench/tools/registry/diversification.ts#diversificationToolEntries`.
- `doc-derived`: `lat.md/enterprise-economics.md` ("Final energy settlement
  guards", "Energy lifecycle"), `lat.md/events-markets.md` ("Events").
