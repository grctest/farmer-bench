# Stage 6 - Export meter and power

**Verdict: Fully functional** (metering, pricing, once-only posting, grid gate, lien gate). The standing-receivable friction is recorded in EN-SOL-04.
**Evidence class: source-verified.** No runtime probe was performed.

## Question

Do the 50% export share, `creditPowerExportMeter`, `powerExportQuoteCents`, `settlePowerExport` and `sell_power_export` all post the same metered truth exactly once, with no caller override of share or price, and no cash while the grid is down?

## Evidence matrix

| Trace item | Evidence |
|---|---|
| Public tool/action | `sell_power_export` (canonical, order 132.4) and `settle_power_export` (registered alias, order 132.5) in `src/farmbench/tools/registry/diversification.ts:298-321`. |
| Exact schema | Schema-less; generated fallback narrowed by the description ("exportable kWh, tariff and credit ... caller price and quantity arguments are ignored"). No share/price/kWh key is described as authoritative. |
| Handler | `settlePowerExportTool` (`diversification.ts:99-144`) shared by both names; echoes `priceCents`, `tariffCentsPerKwh`, `exportKwh` in `ignoredArgs`; marks `canonicalTool`/`aliasTool` or `aliasOf`. |
| Lien gate | `powerExportLienBlock` (`diversification.ts:82-95`) runs `lienSaleGuard` over `power_export` and every converted site id, returning `SALE_REQUIRES_LIEN_RELEASE` with `enablingTool: release_lien`. |
| Engine mutation | `creditPowerExportMeter` (`src/farmbench/engine/power-system.ts:524-565`) adds whole kWh and increments `exportCreditSequence`; `powerExportQuoteCents` (`:596-616`) reads the state meter; `settlePowerExport` (`:634-759`). |
| Upstream credit | `settleEnergyContracts` credits only `exportKwh = round(kwhGenerated x 0.5)` (`src/farmbench/engine/diversified-enterprises.ts:909`, `:1008-1011`). |
| Once-only posting | Ledger once key `power-export-settlement:<year>:<sequence>` (`power-system.ts:619-624`), checked at `:672-694` and stamped by the posting at `:705-718`; the meter is zeroed only on success (`:738`). |
| Grid gate | `!power.gridUp` -> `GRID_DOWN` with `enablingTool: get_power_status`, leaving cash and meter intact (`:661-671`); the tool maps it to `PRECONDITION_FAILED` (`diversification.ts:133-138`). |
| Persisted state | `exportMeterKwh`, `exportedKwh`, `exportCreditCents`, `exportCreditTotalCents`, `lastExportYearIndex/Day`, `exportCreditSequence`, `lastExportSequence` - invariant-checked (`invariants-extra.ts:351-391`). |
| Observation / alert | `get_power_status` reports `power`, `exportQuote`, `gridExportShare`, `settlementDueDay`, `lastExportDay`, low-reserve alert and `enablingTool: settle_power_export` (`operations.ts:907-942`); observation sales slice `energyExport` when the meter is positive (`observe-views.ts:1346-1357`). |
| Ledger / NAV | Balanced `cash`/`other_income` posting at the engine export tariff; the meter balance itself is not a NAV asset bucket (it is cash-equivalent state, not scored). |
| Exact source symbols | `ENERGY_GRID_EXPORT_SHARE`, `creditPowerExportMeter`, `powerExportQuoteCents`, `settlePowerExport`, `powerExportSettlementOnceKey`, `POWER_EXPORT_CENTS_PER_KWH`. |

## Trace

1. Generation settlement computes the export share with the published constant and credits the meter. Nothing else in production calls `creditPowerExportMeter`; `creditStandalonePowerSurplus` is advisory and has no tool caller (documented at `enterprise-economics#Final energy settlement guards`).
2. `powerExportQuoteCents` rounds the meter to whole kWh and prices it with `catalogPowerPrices().exportCentsPerKwh` (default 8).
3. `settlePowerExport` re-derives the quote internally, refuses a down grid, refuses a replayed (year, sequence) key, refuses an empty meter, then posts once and zeroes the meter.
4. The meter survives an outage, a storm, and enterprise retirement; the once key - not the meter stamp - is what prevents a second payment of the same credit.

## What holds

- The same metered kWh is never settled twice: the 50% export share is paid here and only here; the other 50% is paid by the contract settlement.
- Caller price/kWh args are ignored and echoed.
- Grid-down export is refused without touching cash or the meter (the prompt's earlier High finding is resolved in current source).
- Lien release is enforced on the meter and every site.
- Persisted meter fields are invariant-bounded.

## Gaps

- **Standing receivable.** The meter is a receivable that only an explicit second tool call converts; there is no Night settlement and no deadline alert. `energyExport` and `get_power_status` do disclose it, so it is not hidden, but it can stand unsettled indefinitely. EN-SOL-04.
- `get_power_status` advertises the alias `settle_power_export` rather than the canonical `sell_power_export`; both are registered, so it is actionable. Folded into EN-SOL-10.
- `catalogPowerPrices` accepts a catalog but no production caller supplies one, so the "catalog-backed tariff" is nominal (defaults only). EN-SOL-09.

## Finding links

EN-SOL-04 (Medium), EN-SOL-09 (Low), EN-SOL-10 (Low).
