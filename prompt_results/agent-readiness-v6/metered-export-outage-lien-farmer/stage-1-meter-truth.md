# Stage 1 — Meter truth

**Verdict:** Fully functional. The export meter accrues only state-derived surplus kWh; caller price and quantity arguments are ignored at both `sell_power_export` and its alias, and both share one settlement engine.

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Metered export tools | `src/farmbench/tools/registry/diversification.ts#diversificationToolEntries` (`sell_power_export` :245, `settle_power_export` :307) | source-verified | pass |
| Caller args ignored | `ignoredArgs` list `priceCents`/`tariffCentsPerKwh`/`exportKwh` at `:254-258` and `:318-322`; settlement called as `settlePowerExport(state, state.clock)` | source-verified | pass |
| State-derived quote | `src/farmbench/engine/power-system.ts#powerExportQuoteCents:441-461` (state meter + catalog tariff) | source-verified | pass |
| Meter accrual | `diversified-enterprises.ts:881-883` → `creditPowerExportMeter` (`power-system.ts:369`) | source-verified | pass |
| One-time settlement | `settlePowerExport:503-521` `ALREADY_SETTLED` via `exportCreditSequence` | source-verified | pass |
| Cash posting | `settlePowerExport:532-554` `debit cash / credit other_income`, `finance.cashCents` synced | source-verified | pass |

## Complete trace

- **Exposed:** two registry entries (canonical + documented alias), domain `markets`, phase `M/A/E`, provider-visible; no placeholder/shadow.
- **Reachable:** requires a live grid, exportable kWh > 0, credit > 0 and no prior same-year settlement; no enabling capital hidden.
- **Executed:** dispatcher → tool handler → `powerExportQuoteCents` + `settlePowerExport`; state meter truth only.
- **Effective:** cash rises by the engine tariff credit once; meter/sequence persisted; caller labels ignored.
- **Observable/recoverable:** `get_power_status` and `get_enterprise_status` disclose meter/freshness; `GRID_DOWN`/`NO_POWER_EXPORT`/`ALREADY_SETTLED` map to registered result codes with enabling tools.
- **Settled/durable:** one ledger posting; NAV includes cash; invariants bound sequence.
- **Repeatable/economical:** a second season re-accrues meter and settles again; profitability not re-probed.
- No open finding in this stage.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `reportGridOutage`, `generatorUsable`, `lienSaleGuard`, `credit_request_seq` notice ids, `settlePowerExport`. Historical stage analysis above is retained.
