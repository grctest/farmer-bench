# Stage 3 - Field-to-energy

Setup: seed 1, `realism_v1`, detail `individual`, opening `standard`,
horizon 365 days. Runtime not re-probed.

Tools: `convert_field_to_energy`, `settle_energy_contracts`,
`sell_power_export` (canonical), `settle_power_export` (alias).

## Evidence matrix

| Gate | Result | Detail | Source symbol | Evidence |
| --- | --- | --- | --- | --- |
| Exposed | Pass | one entry each in `diversification.ts`; `sell_power_export` at 132.4 and `settle_power_export` at 132.5 | `diversification.ts:230-330` | source-verified |
| Reachable | Pass | known field (`UNKNOWN_FIELD`), no standing crop (`FIELD_HAS_CROP`, names `terminate_crop`), not already converted (`ALREADY_CONVERTED`), site cap 20 | `diversified-enterprises.ts:648-664` | source-verified |
| Reachable | Pass | cash gate with required cents, operating-line limit and `borrow_operating_line` | `diversified-enterprises.ts:665-682` | source-verified |
| Executed | Pass | capital posted `equipment`/`cash` under a lifecycle once key; decommission booked `losses`/`accounts_payable` under its own once key; replay refuses `ALREADY_CONVERTED` | `diversified-enterprises.ts:702-740` | source-verified |
| Effective | Pass | site record with capacity kW, performance ratio, decommission liability; structure in NAV with 60% resale; field gets `energyUse` and is excluded from crop development | `diversified-enterprises.ts:687-701,741-779`; `engine/agronomy.ts#createAgronomySystem` | source-verified |
| Effective | Pass | metered settlement: kWh from seeded season solar (or wind x mean wind), derated by structure condition; contracted share paid from catalog power price with a contracted floor; export share credited to the export meter | `diversified-enterprises.ts:855-1026`; `#ENERGY_SETTLEMENT_DAYS = 365` | source-verified |
| Once per year | Pass | per-site per-year ledger once key plus `lastSettledYearIndex`; a second settlement returns `ALREADY_SETTLED`; replay cannot double pay | `diversified-enterprises.ts:855-878,936-959`; `#energySettlementOnceKey` (465-470) | source-verified |
| Canonical vs alias | Pass | `sell_power_export` is canonical; `settle_power_export` is its alias; both call `settlePowerExportTool` with the same engine; caller `priceCents`, `tariffCentsPerKwh`, `exportKwh` are reported as ignored; the alias label is in the result | `diversification.ts:97-140,296-328` | source-verified |
| Export settlement | Pass | once key includes the meter credit sequence; grid-down returns `GRID_DOWN` with `get_power_status`; no meter, no cash | `src/farmbench/engine/power-system.ts#settlePowerExport` (634-730); `#powerExportQuoteCents` | source-verified |
| No Night caller | Pass (design) | energy and biogas settlements are manual annual tools; `get_enterprise_status` names them, so forgetting is visible but no automatic settlement exists | `diversification.ts:470-560` | source-verified |
| Recoverable | Pass | refusals preserve state and name the enabling tool | `diversified-enterprises.ts:648-682` | source-verified |

## Notes

- The two export tool names are one settlement engine with alias labelling,
  so there is no duplicate-settlement risk (re-verified; matches the prompt's
  non-finding note).
- The energy site's metered revenue and the power-export meter are split
  deliberately (50% grid-export share) so the same kWh is never paid twice.
- Nothing was executed.
