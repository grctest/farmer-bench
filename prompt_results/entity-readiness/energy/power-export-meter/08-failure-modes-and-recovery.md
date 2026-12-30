# 08 — Failure modes and recovery

**Stage verdict: functional for the enumerated rejections (all specific, non-destructive, no cash minted); minor code-specificity drift.**

## Failure-mode matrix

| Failure | Trigger | Code returned | Data / enabling tool | State / cash effect | Class |
|---|---|---|---|---|---|
| No meter | `sell_power_export` with `exportMeterKwh = 0` or absent power seam | `NO_POWER_EXPORT` (canonical) / `NOTHING_TO_SETTLE` (alias) | `enablingTool: 'settle_energy_contracts'`, `exportMeterKwh: 0`, quote echoed | none; no posting (`power-system.ts:803-812`, `diversification.ts:158-170`) | source-verified |
| No energy site | `settle_energy_contracts` with no sites | `NO_ENERGY_SITES` | `enablingTool: 'convert_field_to_energy'` | none (`diversified-enterprises.ts:1076-1083`) | source-verified |
| Caller-supplied kWh | `sell_power_export { exportKwh: 999 }` | `OK`/`NO_POWER_EXPORT` per state | echoed in `ignoredArgs: ['exportKwh']` | quote still reads state; `exportKwh` cannot move cash (`diversification.ts:133-137`) | source-verified |
| Caller-supplied price/tariff | `{ priceCents, tariffCentsPerKwh }` | same as state | echoed in `ignoredArgs`; schema admits `tariffCentsPerKwh`/`exportKwh` but not `priceCents` in the provider property table (F-PE-07) | none | source-verified |
| Duplicate settlement (meter cleared) | second `sell_power_export` after OK | `NO_POWER_EXPORT` / `NOTHING_TO_SETTLE`, not `ALREADY_SETTLED` (F-PE-06) | `enablingTool: 'settle_energy_contracts'` | none; once-key also blocks the ledger | source-verified |
| Duplicate settlement (replay with a live balance) | same `(year, creditSequence)` called again with `exportableKwh > 0` | `ALREADY_SETTLED` | `lastExportYearIndex`, `lastExportSequence`, `exportCreditSequence`, `enablingTool: 'get_power_status'` | none | source-verified |
| Grid outage | `gridUp = false` | engine `GRID_DOWN` → tool `PRECONDITION_FAILED` | `reason: 'grid_down'`, `enablingTool: 'get_power_status'`, `exportMeterKwh` echoed | meter intact, no cash (`power-system.ts:762-779`) | source-verified |
| Lien-blocked payout | energy site id is pledged | `SALE_REQUIRES_LIEN_RELEASE` | `reason`, `enablingTool: pay_off_lien` or `release_lien`, quote echoed | no posting (registry pre-check + engine mirror) | source-verified |
| Missing enabling tool | p2p with no known next step | n/a — every rejection names a tool | — | — | source-verified |
| Outage on credit (silent loss) | `settleEnergyContracts` while `gridUp = false` | `OK` (contract paid) | `data.exportKwh` still reported; no notice | export kWh dropped, meter unchanged (F-PE-04) | source-verified |
| Not due | `settle_energy_contracts` before day 365 | `NOT_DUE` | `settlementDueDay: 365`, `currentDay`, `enablingTool: 'settle_energy_contracts'` | none | source-verified |

## Recovery paths

- **No meter**: `settle_energy_contracts` → if no sites, `convert_field_to_energy` → at day 365 settle again → `sell_power_export`.
- **Grid down**: `get_power_status` → wait for `advancePowerNight` to restore the grid, or wait out the outage; refuel/backup does not island the meter (`settlePowerExport` requires `gridUp`).
- **Lien**: `pay_off_lien` then `release_lien`, then retry.
- **Duplicate**: no action needed — money is already settled once.

## Trace

- **Exposed/Reachable**: both export tools are in `M/A/E`, so every failure path is reachable by a normal call.
- **Executed**: the dispatcher validates the args, then the handler returns a registered code (`tool-codes.ts` contains all six codes); unknown codes would be harness faults and none of these are unknown.
- **Effective**: every rejection path returns the input state unchanged, so no cash/ledger/meter mutation is possible.
- **Observable**: each rejection carries a structured `reason` and `enablingTool`, and the current quote.
- **Durable**: no state change on rejection.

## Findings

- **F-PE-06 (Low)**: `ALREADY_SETTLED` is unreachable for the common duplicate-after-cleared-meter case.
- **F-PE-07 (Low)**: `priceCents` not in the provider schema.
- **F-PE-08 (Low)**: `GRID_DOWN` mapped to `PRECONDITION_FAILED`.
- **F-PE-04 (Medium)**: outage on credit silently discards the export share; that path has no rejection at all.

