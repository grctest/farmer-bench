# Stage 6 — Export meter and power (`solar`)

**Verdict: Partially functional** (source-verified). The 50% export share, engine tariff, once-per-credit settlement and lien gate are caller-proof; but a credited meter has no proactive settlement alert.

## Evidence matrix

| Claim | Source symbol | Evidence class | Gate |
|---|---|---|---|
| `ENERGY_GRID_EXPORT_SHARE = 0.5` published | `diversified-enterprises.ts#ENERGY_GRID_EXPORT_SHARE` | source-verified | Exposed / effective |
| Meter credited from metered truth | `power-system.ts#creditPowerExportMeter` (called by `settleEnergyContracts` line 1064) | source-verified | Executed |
| Quote from state meter + catalog tariff | `power-system.ts#powerExportQuoteCents` | source-verified | Effective |
| One posting per meter credit sequence | `power-system.ts#powerExportSettlementOnceKey`, `#settlePowerExport` | source-verified | Settled |
| Caller cannot override share/price/kWh | `diversification.ts#settlePowerExportTool` `ignoredArgs`; no `prices` passed to engine | source-verified | Caller-proof |
| Live grid required (generator insufficient) | `settlePowerExport` `GRID_DOWN` branch | source-verified | Executed |
| Lien gate on every sale outlet | `diversification.ts#powerExportLienBlock` | source-verified | Executed |
| Alias registered once | `sell_power_export` canonical + `settle_power_export` alias | source-verified | Exposed |
| No proactive meter alert | `observe-alerts.ts#enterpriseAlerts`/`#namedDeadlines` have no export case | source-verified | Gap (SO-EXPORT-PROMPT) |

## Complete trace

- **Public tool/action and schema.** `sell_power_export` (order 132.4) canonical and `settle_power_export` (order 132.5) registered alias, both domain `markets`, phase `M/A/E`, generated fallback schemas; `priceCents`/`tariffCentsPerKwh`/`exportKwh` are not provider-advertised and, if supplied, are echoed in `ignoredArgs`. `get_power_status` (order 80, domain `operations`, phase `'*'`) publishes `exportQuote` (`exportableKwh`, `tariffCentsPerKwh`, `creditCents`), `gridExportShare`, `settlementDueDay`, `lastExportDay` and `enablingTool: 'settle_power_export'`.
- **Registration / availability predicate.** One canonical entry plus one deliberate alias entry (`aliasOf: 'sell_power_export'`); no duplicate canonical name and no availability predicate.
- **Handler.** `settlePowerExportTool(state, args, alias)`: builds the state-derived quote, runs `powerExportLienBlock` over `['power_export', ...siteIds]` via `lienSaleGuard` (`SALE_REQUIRES_LIEN_RELEASE` names `release_lien`), then calls `settlePowerExport(state, state.clock)` with **no** `prices` argument. `GRID_DOWN` is surfaced as `PRECONDITION_FAILED` with `get_power_status` as enabling tool.
- **Engine mutation.** `powerExportQuoteCents` computes `exportableKwh = max(0, round(exportMeterKwh))` and `creditCents = round(exportableKwh × exportCentsPerKwh)` from `catalogPowerPrices()` (8¢). `settlePowerExport` refuses when `!power.gridUp` (`GRID_DOWN`, meter intact), refuses a replay when `hasLedgerOnceKey(power-export-settlement:<year>:<creditSequence>)` or `lastExportSequence >= creditSequence` in the same year (`ALREADY_SETTLED`), refuses an empty/zero meter (`NO_POWER_EXPORT` names `settle_energy_contracts`), otherwise posts `cash` debit / `other_income` credit once and zeroes `exportMeterKwh`, accumulates `exportedKwh`, sets `lastExportYearIndex`/`lastExportDay`/`lastExportSequence = creditSequence` and keeps `exportCreditSequence` at the consumed value.
- **Scheduler/Night caller.** None — export settlement is agent-invoked. Night outage logic (`advancePowerNight`, `reportGridOutage`) can set `gridUp = false`, which the tool respects.
- **Persisted state and invariants.** `exportMeterKwh`, `exportCreditSequence`, `exportedKwh`, `exportCreditCents`, `exportCreditTotalCents`, `lastExport*` persist on `extendedSystems.power`; `applyPowerAvailabilityBucket` touches `availabilityFactor` only on the opt-in path; invariants validate the power seam when that bucket is enabled.
- **Observation/alert.** `get_power_status` discloses the quote and enabling tool; `get_enterprise_status.standalonePowerSurplus` declares `creditStandalonePowerSurplus` advisory-only with `creditTool: 'sell_power_export'`. No alert fires when `exportMeterKwh > 0`, so cash can remain uncollected indefinitely (the standing-claim gap this prompt targets).
- **Ledger/NAV settlement.** Exactly one `cash`/`other_income` posting per credit sequence; the only cash path from metered kWh is this tool — the docs' advisory helper has no production caller (`creditStandalonePowerSurplus` has one definition and no callers).
- **Exact source symbols.** `src/farmbench/engine/diversified-enterprises.ts#ENERGY_GRID_EXPORT_SHARE`, `#settleEnergyContracts` lines 1015–1065; `src/farmbench/engine/power-system.ts#creditPowerExportMeter`, `#powerExportQuoteCents`, `#powerExportSettlementOnceKey`, `#settlePowerExport`, `#POWER_EXPORT_CENTS_PER_KWH`, `#catalogPowerPrices`, `#applyPowerAvailabilityBucket`; `src/farmbench/tools/registry/diversification.ts#powerExportLienBlock`, `#settlePowerExportTool`, orders 132.4/132.5; `src/farmbench/tools/registry/operations.ts#get_power_status`; `src/farmbench/engine/events.ts#lienSaleGuard` caller via `lender.ts`.

## Findings

- **SO-EXPORT-PROMPT (Medium)** — see `findings-and-fixes.md`: a positive meter balance raises no alert/deadline naming `sell_power_export`; recovery depends on the agent reading `get_power_status` proactively.
