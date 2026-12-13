# Stage 5 - Power export and lien gate

Metered power export settles once at the state tariff, and the lien gate blocks
settlement while the export meter or an energy site is pledged, naming a
release tool.

## Evidence matrix

| Attribute | Value | Evidence |
|---|---|---|
| Public tools | `sell_power_export` (canonical, order 132.4) and `settle_power_export` (alias, 132.5) | source-verified `diversification.ts:299-322` |
| Schema | admits `exportKwh`, `priceCents`, `tariffCentsPerKwh` - all ignored and echoed | source-verified `input-schema-fallbacks.json`, `diversification.ts:106-108` |
| Handler | shared `settlePowerExportTool(state, args, alias)` | source-verified `diversification.ts:98-146` |
| Quote | `powerExportQuoteCents` from `exportMeterKwh` and catalog tariff | source-verified `src/farmbench/engine/power-system.ts:596-614` |
| Lien gate | `powerExportLienBlock` over `power_export` + every converted energy-site id | source-verified `diversification.ts:82-96` (`:87-90`) |
| Guard | `lienSaleGuard` -> `lienSaleDecision` -> `pledgedSaleAllowed` | source-verified `src/farmbench/engine/lender.ts:846-873`, `:952-964` |
| Guard result | `SALE_REQUIRES_LIEN_RELEASE`, `enablingTool` `pay_off_lien` or `release_lien` | source-verified `lender.ts:858-873` |
| Tool result | `SALE_REQUIRES_LIEN_RELEASE` with `enablingTool: 'release_lien'` (hardcoded) | source-verified `diversification.ts:92-95`, `:118-125` |
| Settlement | `settlePowerExport`; no caller price/kWh | source-verified `power-system.ts:634-760` |
| Grid gate | `GRID_DOWN` with `enablingTool: get_power_status` | source-verified `power-system.ts:661-671` |
| Idempotency | once key `power-export-settlement:<year>:<sequence>` + last sequence -> `ALREADY_SETTLED` | source-verified `power-system.ts:619-623`, `:672-694` |
| No-export | `NO_POWER_EXPORT`, `enablingTool: settle_energy_contracts` | source-verified `power-system.ts:695-704` |
| Persist | meter zeroed, exported total, last year/day/sequence | source-verified `power-system.ts:736-748` |
| Meter fill | `creditPowerExportMeter` from `settleEnergyContracts` | source-verified `diversified-enterprises.ts:1008-1011`, `power-system.ts:524-565` |
| Recovery | `pay_off_lien` then `release_lien` on the collateral id | source-verified `src/farmbench/tools/registry/finance-credit.ts:891-984` (`release_lien`), `:991-1120` (`pay_off_lien`) |

## Trace

Both names route to `settlePowerExportTool` (`diversification.ts:98-146`). It
computes the state quote (`:105`), records ignored caller args (`:106-108`),
checks the lien gate (`:109`) and returns the block before touching cash
(`:118-125`). Otherwise `settlePowerExport` requires a live grid
(`power-system.ts:661-671`), refuses a replay (`:672-694`) and a zero meter
(`:695-704`), posts cash/other_income at the meter tariff (`:705-758`), zeroes
the meter and stamps the sequence (`:736-748`). The meter is filled only by
`settleEnergyContracts` (`diversified-enterprises.ts:1008-1011`);
`creditStandalonePowerSurplus` has no posting caller.

## Gates

- Exposed: **pass** - two names, one engine, the alias is documented.
- Reachable: **pass** - requires a converted energy site (or external meter credit), grid up, meter kWh > 0.
- Executed: **pass** - one settlement per meter credit sequence.
- Effective: **pass** - tariff from catalog; caller price and kWh ignored.
- Observable: **partial** (F6) - the block always advertises `release_lien`,
  while the guard's own answer is `pay_off_lien` until a payoff artifact is
  posted (`lender.ts:866-872`). The agent is sent to a tool that answers
  `PAYOFF_REQUIRED` with `enablingTool: pay_off_lien`
  (`finance-credit.ts:927-936`).
- Gate consistency: **pass** - the check covers the meter id and each site id
  (`diversification.ts:87-88`), matching `enterprise-economics.md:69`.
- Minor ordering nit: the lien check runs before the grid/no-export checks, so
  a pledged meter with zero kWh answers `SALE_REQUIRES_LIEN_RELEASE` instead of
  `NO_POWER_EXPORT` (Low; folded into F6).
- Durable: **pass** - meter reset and sequence stamp survive the tick; the once
  key survives the year boundary (year is part of the key).
