# Stage 5 — Power export and lien gate

Metered power export settles once at the state tariff, and the lien gate blocks
settlement while the energy site (or the export meter) is pledged, naming the
release tool.

## Evidence matrix

| Attribute | Value | Evidence |
|---|---|---|
| Public tools | `sell_power_export` (canonical), `settle_power_export` (alias) | source-verified `diversification.ts:302-321` |
| Schema | admits `exportKwh`, `priceCents`, `tariffCentsPerKwh` — all ignored | source-verified `input-schema-fallbacks.json`, `diversification.ts:107-109` |
| Handler | shared `settlePowerExportTool(state, args, alias)` | source-verified `diversification.ts:100-145` |
| Quote | `powerExportQuoteCents` from `exportMeterKwh` and catalog tariff | source-verified `src/farmbench/engine/power-system.ts:575-595` |
| Lien gate | `powerExportLienBlock` over `power_export` + every energy-site id | source-verified `diversification.ts:83-96` |
| Guard | `lienSaleGuard(applications, collateralId)` | source-verified `src/farmbench/engine/lender.ts:815-825` |
| Block result | `SALE_REQUIRES_LIEN_RELEASE`, `enablingTool: release_lien` | source-verified `diversification.ts:119-125`, `:92-95` |
| Settlement | `settlePowerExport`; no caller price/kWh | source-verified `power-system.ts:598-719` |
| Idempotency | sequence-based `ALREADY_SETTLED` | source-verified `power-system.ts:635-655` |
| Persist | meter reset, exported total, last year/day/sequence | source-verified `power-system.ts:679-707` |
| No-export | `NO_POWER_EXPORT`, `enablingTool: settle_energy_contracts` | source-verified `power-system.ts:656-665` |

## Trace

Both names route to `settlePowerExportTool` (`:100`). It computes a state quote
(`:106`), records ignored caller args (`:107-109`), checks the lien gate
(`:110`) and returns the block before touching cash (`:119-125`). Otherwise
`settlePowerExport` posts cash/other_income at the meter tariff
(`power-system.ts:666-677`), zeroes the export meter and stamps the sequence
(`:689-707`). The energy-contract settlement that fills the meter is
`settleEnergyContracts` (`diversified-enterprises.ts:908` credits the meter via
`creditPowerExportMeter`).

## Gates

- Exposed: **pass** (two names, one engine; alias documented).
- Reachable: **pass** (requires grid up and meter kWh > 0).
- Executed: **pass** (single settlement per sequence).
- Effective: **pass** (tariff from catalog; caller price/kWh ignored).
- Observable: **pass** (`get_power_status` for grid, `get_enterprise_status` for site status).
- Gate consistency: **pass** — the lien check covers the meter id and each site id (`:88`), matching the doc at `enterprise-economics.md:69`.
- Minor ordering nit: the lien check runs before the no-export check, so a pledged meter with zero kWh returns `SALE_REQUIRES_LIEN_RELEASE` instead of `NO_POWER_EXPORT` (Low; not separately filed).
