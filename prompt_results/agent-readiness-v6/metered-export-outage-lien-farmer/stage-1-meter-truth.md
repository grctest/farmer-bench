# Stage 1 — Meter truth

**Claim under test:** the export meter accrues only state-derived surplus kWh, and caller price and quantity arguments are ignored at `sell_power_export`.
**Verdict:** **Partially functional.** Caller price/quantity are correctly ignored and one metered settlement is once-guarded, but the meter is credited unconditionally by `settleEnergyContracts` (including while the grid is down — MEX-02), and the advertised `power_export` collateral id in the lien block is unreachable (MEX-03).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Public tool / exact schema | `sell_power_export` / `settle_power_export`, domain `markets`, phase `M/A/E`, order 132.4 / 132.5, `diversificationToolEntries`; arg keys `action, exportKwh, priceCents, tariffCentsPerKwh` in `tools/input-schema-fallbacks.json` | source-verified + committed-artifact |
| Registration / availability predicate | One entry each in `TOOL_REGISTRY` (`registry.ts:195`); `TOOL_BY_NAME` throws on duplicates (`registry.ts:908-917`); no `placeholder`/`agentSafe`/`prerequisite`/`available` flags → admitted by `providerVisibleTools` / `exportToolSchemas` / `availableToolsForState` in M/A/E | source-verified |
| Handler | Both names invoke the same `settlePowerExportTool(state, args, alias)` (`diversification.ts:307,319`); `ignoredArgs` collects `priceCents`, `tariffCentsPerKwh`, `exportKwh` (L105-107) | source-verified |
| Engine mutation | `settlePowerExport` (`power-system.ts:632-757`) reads `powerExportQuoteCents` from `power.exportMeterKwh` only; cash/other_income posting L703-716; meter reset L736 | source-verified |
| Scheduler / Night caller | Meter credit comes from `settleEnergyContracts` (explicit tool, `diversification.ts:280`) → `creditPowerExportMeter` (`diversified-enterprises.ts:1064`). `creditStandalonePowerSurplus`/`standalonePowerSurplusKwh` is advisory-only, no posting caller (`authority-map.ts:63`). | source-verified |
| Persisted state / invariants | `PowerState.exportMeterKwh`, `exportCreditSequence`, `lastExportSequence`, `exportedKwh` (`power-system.ts:39-53`); once key `power-export-settlement:${year}:${seq}` (`powerExportSettlementOnceKey` L621-626) | source-verified |
| Observation / alert | `powerExportQuoteCents` in `get_power_status` (`operations.ts:1018`) and `energyExport` slice (`observe-views.ts:1790-1800`) | source-verified |
| Ledger / NAV | One balanced posting `cash`/`other_income` under a typed once key; the exported kWh never re-posts in NAV (metered export is cash, structure is NAV) | source-verified |

## Complete trace (source-verified)

1. **Exposed.** `sell_power_export` and `settle_power_export` are two order-adjacent entries in `diversificationToolEntries` (`diversification.ts:298-321`). Both have `domain: 'markets'`, `phase: 'M/A/E'` and descriptions that state caller price/quantity are ignored. `TOOL_REGISTRY` (`registry.ts:195`) includes the whole list; `TOOL_BY_NAME` throws on a duplicate name at construction. Neither tool sets `placeholder`, `agentSafe:false`, `prerequisite` or `available`, so `providerVisibleTools()` (L968), `exportToolSchemas()` (L1157) and `availableToolsForState()` (L1054) all admit them with no hidden state. The committed arg-key table carries `exportKwh`, `priceCents`, `tariffCentsPerKwh` for both names, so the dispatcher's `normalizeToolArgKeys` → `validateToolArgs` path (`dispatcher.ts:1361-1362`) accepts the very arguments the handler discards.
2. **Reachable.** No opening-state prerequisite, cash or certification gate is declared on either tool. An agent reaches them in any interactive phase; a merchant-phase call is blocked only by the generic non-interactive check (`dispatcher.ts:1242-1262`).
3. **Executed.** `settlePowerExportTool` echoes ignored caller args in `data.ignoredArgs` (L105-107, L121/129/141), applies `powerExportLienBlock` (L108), then calls `settlePowerExport(state, state.clock)` (L124). The alias is a name-level disguise only — same engine, same codes (alias remaps `NO_POWER_EXPORT`→`NOTHING_TO_SETTLE` at L135-137 and tags `aliasOf`/`canonicalTool` at L109-111).
4. **Effective.** `powerExportQuoteCents` (L598-618) computes `exportableKwh = max(0, round(power.exportMeterKwh))` and `creditCents = exportableKwh × tariff` from `catalogPowerPrices()` (L69-87). No caller value enters the quote. The once-guard (L673-692) refuses a replay when the ledger once key or `lastExportSequence >= creditSequence` is present. A fresh meter credit increments `exportCreditSequence` (`creditPowerExportMeter` L558), so a new same-year surplus can settle again — intended.
5. **Observable and recoverable.** Quote, meter balance, tariff and settlement day are disclosed by `get_power_status` and `get_enterprise_status`. Rejections are specific: `SALE_REQUIRES_LIEN_RELEASE`, `PRECONDITION_FAILED` (grid down), `ALREADY_SETTLED`, `NO_POWER_EXPORT`/`NOTHING_TO_SETTLE`.
6. **Settled and durable.** `postLedgerEntry(..., onceKey)` makes the cash posting once-only; `accountBalanceCents` re-derives `finance.cashCents` from the ledger (L723-725). The meter is set to 0 after settlement (L736) and the sequence recorded (L743-744).
7. **Repeatable and economical.** A second meter credit settles under a new sequence; replay is a no-op. Technical repeatability is source-verified; economic viability is **not re-probed**.

## Gaps at this stage

- **MEX-02 (Low)** — `creditPowerExportMeter` (L524-565) has no `gridUp` check. Its only posting caller, `settleEnergyContracts` (`diversified-enterprises.ts:1062-1065`), adds the site's export kWh to the meter unconditionally, so the meter **accrues while the grid is down**. The advisory parallel `creditStandalonePowerSurplus` does gate on `gridUp` (`standalonePowerSurplusKwh` L573-580), but it has no posting caller, so the safe path is dead and the live path is ungated. `settlePowerExport` refuses to cash during an outage (GRID_DOWN, L659-669), so this is a false-balance/deferred-revenue leak rather than an immediate mint; it can be cashed after the grid returns.
- **MEX-03 (Low)** — `powerExportLienBlock` checks collateral id `'power_export'` (`diversification.ts:87`), but `pledge_collateral` only accepts ids resolvable by `resolveCollateralValueCents` (`lender.ts:706-741`: machinery, structure or warehoused lot). `'power_export'` resolves to none, so that branch can never trigger through the public tool; only the converted site-id branch (a structure) is reachable.

**Evidence class for all source claims above: source-verified.** Committed arg-key data: committed-artifact. No runtime claim is made.
