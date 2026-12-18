# Stage 5 — Power and lien

**Verdict: partial.** Metered export is state-metered, settled once at the catalog tariff, ignores caller price/quantity, and is blocked by the lender guard on `power_export` and every converted site id. The block hardcodes `release_lien` even when the guard's own next step is `pay_off_lien`.

## Complete trace

| Gate | Current reality | Exact source symbol | Evidence class |
|------|-----------------|---------------------|----------------|
| Public tools / actions | `sell_power_export` (order 132.4) and alias `settle_power_export` (132.5), domain `markets`, phase `M/A/E`; both call `settlePowerExportTool`. | `diversification.ts:298-320` | source-verified |
| Schema / registration | Two distinct names, one handler; alias marker in data (`aliasOf` / `canonicalTool`+`aliasTool`); both provider-visible, phase-gated, no hidden predicate. Caller keys `priceCents`, `tariffCentsPerKwh`, `exportKwh` are accepted then echoed in `ignoredArgs`. | `diversification.ts:98-143`, `:301-320`; `registry.ts:908-917`, `:962-970` | source-verified |
| Lien gate | `powerExportLienBlock` checks `lienSaleGuard(applications, id)` for `['power_export', ...energySites.map(s=>s.id)]`, returns first blocked check with `reason` and **hardcoded** `enablingTool: 'release_lien'`. | `diversification.ts:82-95`; `lender.ts:844-849` | source-verified |
| Guard's own enabling tool | `lienSaleDecision` returns `enablingTool: hasLienPayoff ? 'release_lien' : 'pay_off_lien'`; i.e. an unpaid pledge must be paid off first. The export block discards this and always says `release_lien`. | `lender.ts:856-871` | source-verified |
| Meter quote | `powerExportQuoteCents` reads `state.extendedSystems.power.exportMeterKwh` and catalog tariff; `creditCents = round(kwh × exportCentsPerKwh)`; no caller input. | `power-system.ts:598-618`; `diversification.ts:104-116` | source-verified |
| Grid precondition | `settlePowerExport` refuses `GRID_DOWN` (mapped to `PRECONDITION_FAILED` in the tool) with `get_power_status` and leaves the meter intact; a generator never substitutes for a live grid. | `power-system.ts:659-669`; `diversification.ts:132-137` | source-verified |
| Once-only settlement | `onceKey = power-export-settlement:<year>:<exportCreditSequence>`; replay guarded by ledger once key and `lastExportYearIndex`/`lastExportSequence`. | `power-system.ts:621-626`, `:670-692` | source-verified |
| Meter credit origin | `settleEnergyContracts` credits the export meter from metered generation once per site-year (`creditPowerExportMeter`), sharing the same 365-day weather basis as agronomy; `creditStandalonePowerSurplus` is advisory-only with no posting caller. | `diversified-enterprises.ts:896-1080`, `:1063-1065`; `power-system.ts:524-565`, `:567-595`; `diversification.ts:544-551` | source-verified |
| Ledger / NAV | cash debit / other_income credit `creditCents`; NAV cash bucket increases once; no receivable duplicate. | `power-system.ts:703-716`; `scoring.ts:839` | source-verified |
| Observation / alert | `get_enterprise_status.energySiteStatus` publishes `settlementDueDay`, `lastSettledYearIndex`, condition and enabling tool; `get_power_status` discloses grid outage; `powerExportQuoteCents` is projected in observation sales slice `energyExport` when `exportableKwh > 0`. | `diversification.ts:476-504`, `:544-551`; `observe-views.ts:1790-1801` | source-verified |
| Invariants / recovery | Dispatcher invariant sweep; `NO_POWER_EXPORT` names `settle_energy_contracts`, `GRID_DOWN` names `get_power_status`, lien block names `release_lien` (wrong first step). State preserved on all refusals. | `diversification.ts:117-142`; `dispatcher.ts:1618-1638` | source-verified |
| Scheduler / Night caller | None for export settlement; it is a synchronous tool action. Meter credit is produced by `settle_energy_contracts`, also a tool action. | `diversification.ts:280-283`, `:307`, `:319` | source-verified |

## Evidence matrix

| Claim | Verdict | Evidence |
|-------|---------|----------|
| Metered export settles once at state tariff | Pass | `powerExportQuoteCents`, `powerExportSettlementOnceKey`, `settlePowerExport` |
| Lien gate blocks both tools while pledged | Pass | `powerExportLienBlock` + `lienSaleGuard` over `power_export` and site ids |
| Caller price/quantity ignored | Pass | `ignoredArgs` `:105-107`; engine reads only state |
| Rejection returns the release enabling tool | **Partial (F-05)** | hardcoded `release_lien` at `:93` vs guard's `pay_off_lien` at `lender.ts:867-869` |
| Observable / recoverable | Pass (status + actionable codes, aside from F-05) | `get_power_status`, `get_enterprise_status` |
| Settled and durable | Pass | once key + cash bucket |

## Resolved since prior audit

- "Metered-export tools (`sell_power_export`/`settle_power_export`) apply the lien gate and ignore caller price/quantity" is confirmed current source (`diversification.ts:82-143`, `:301-320`). Not re-reported as open.
- "lien gate checks `power_export` and every converted energy-site id" confirmed (`:87-89`). The enabling-tool mismatch (former F-07) is still open as F-05; the hardcoded `release_lien` (former F-06 of the historical lead) is the same defect, not a separate finding.

## Findings

F-05 (Medium). Note in passing (out of seam scope): `market-system.ts:1568` and other outlets also hardcode `release_lien`, so the same enabling-tool drift is a cross-cutting pattern, but this audit reports only the power-export instance. See [findings-and-fixes.md](findings-and-fixes.md).
