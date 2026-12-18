# Verification

## Scope constraints honored

- No tests, test harnesses, CI/check chain, `bun test` or `npm test` were run
  (operator constraint).
- No live model provider / LLM API was invoked.
- No fixed-seed dispatcher probe was run (operator authorization absent).
  **Dispatcher, availability and runtime behavior were not re-probed**; every
  claim about exposure/availability/execution is static file/symbol evidence,
  labeled **source-verified**. No claim of runtime success is made anywhere.
- No source, test, catalog, config or `lat.md/` file was modified. Only the ten
  report markdown files in
  `prompt_results/agent-readiness-v6/tax-aware-farmer/` were written.
- Design inputs: all non-test Markdown directly under `lat.md/` were read or
  consulted as needed, with focus on `finance.md`, `finance-night.md`,
  `machinery-labor.md`, `land-water.md`, `scoring.md`, `invariants.md`,
  `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `tool-domains.md`, `lat.md`
  and `provenance-integrity.md`, plus root `README.md` and `CHANGELOG.md`.
  `lat.md/tests/**` and `lat.md/.cache/**` were excluded; `plans/` and
  `deferred/` were not consulted.
- Committed artifacts were used only as dated leads:
  `docs/reference/scripted-year-baseline.json` (driver `scripted_farm_year`,
  `ruleset: standard`, `days: 365`, seeds 1/2/3 all `profitable: false`,
  `scenarioSeed: 1`). This is **committed-artifact**, not proof of current source
  behavior and not persona profitability evidence.

## Helper/caller ledger (source-verified search results)

| Symbol (exact owner) | Definition | Live callers found | Evidence class |
|---|---|---|---|
| `src/farmbench/engine/tax.ts#applyTaxElection` | tax.ts 305 | `tools/registry/finance-tax.ts#set_tax_election` (117) | source-verified |
| `tax.ts#validateTaxElection` | 232 | `finance-tax.ts` (208), `finance-filings.ts#get_tax_forms` (116), `tax.ts#applyTaxElection` (345) | source-verified |
| `tax.ts#taxElectionState` | 182 | `tax.ts#stateDerivedTaxPosition` (404), `#postTaxDepreciationNight` (593), `#deferredIncomePosition` (913), `tax-audit-night.ts` (60), `crop-plan.ts#supportedDeductionCeilingCents` (91) | source-verified |
| `tax.ts#recordedPurchaseBasisCents` | 78 | `tax.ts#taxElectionState` (187), `#validateTaxElection` (259 via election), `#applyTaxElection` (333) | source-verified |
| `tax.ts#recordPurchaseBasis` | 55 | `tax.ts#recordPurchaseBasesFromLedger` (555, 575), `equipment-acquisition.ts#buyMachine` (60), `leases.ts` buy_land (921) | source-verified |
| `tax.ts#recordPurchaseBasesFromLedger` | 539 | `tax.ts#postTaxDepreciationNight` (589) | source-verified; structure branch has **no producer** (TAX-07) |
| `tax.ts#postTaxDepreciationNight` | 585 | `financial-lifecycle.ts#advanceFinancialLifecycles` (394) | source-verified |
| `tax.ts#postUnderpaymentPenalty` | 816 | `finance/lending-night.ts#settlementSweepsNight` (127) | source-verified |
| `tax.ts#postYearEndTaxExtension` | 714 | `lending-night.ts#settlementSweepsNight` (128) | source-verified |
| `tax.ts#applyPendingAssetSaleGains` | 1359 | `financial-lifecycle.ts` (395), `finance-tax.ts#file_tax_return` (197) | source-verified |
| `tax.ts#applyPendingLandSaleGains` | 1408 | `financial-lifecycle.ts` (396), `finance-tax.ts#file_tax_return` (198) | source-verified |
| `tax.ts#postLandSaleGain` | 1108 | `tax.ts#applyPendingLandSaleGains` (1447) | source-verified |
| `tax.ts#landSaleGainCents` | 998 | `tax.ts#postLandSaleGain` via `applyPendingLandSaleGains` (1450), `leases.ts#sell_land` (1166) | source-verified |
| `tax.ts#stateDerivedTaxPosition` | 400 | `observe.ts#get_tax_status` (1781), `finance-filings.ts#get_tax_forms` (126), `finance-tax.ts#file_tax_return` (232), `observe-alerts.ts#namedDeadlines` (966) | source-verified |
| `tax.ts#depreciationExpenseCents` / `#expensingDeductionCents` / `#depreciationScheduleCents` | 472 / 486 / 500 | `tax.ts#taxElectionState` (198), `finance-filings.ts#get_tax_forms` (135) | source-verified |
| `tax.ts#TAX_FILING_THRESHOLD_CENTS` / `#TAX_FILING_WINDOW_START_DAY` / `#TAX_UNDERPAYMENT_PENALTY_RATE_BPS` | 701 / 704 / 767 | `finance-tax.ts` (170–179), `tax.ts#postYearEndTaxExtension` (729), `#postUnderpaymentPenalty` (854) | source-verified |
| `property-tax.ts#applyPropertyTax` | 23 | `finance/obligations-night.ts#propertyTaxNight` (599) → `finance-system.ts#createFinanceSystem` (179) | source-verified |
| `parcel-transfers.ts#parcelClosingCostsCents` / `#parcelCapitalGainCents` | 83 / 91 | `leases.ts` buy_land/sell_land | source-verified |
| `finance/tax-audit-night.ts#taxAuditNight` | 19 | `finance-system.ts#createFinanceSystem` (166 and 171) | source-verified |
| `finance/lending-night.ts#settlementSweepsNight` | 106 | `finance-system.ts#createFinanceSystem` (183) | source-verified |
| `finance-system.ts#createFinanceSystem` | 130 | engine Night loop (facade/runner) | source-verified |
| `financial-lifecycle.ts#advanceFinancialLifecycles` | 63 | `finance/lifecycle-night.ts#financialLifecyclesNight` (34) → `finance-system.ts#createFinanceSystem` (160) | source-verified |
| `ledger.ts#postLedgerEntry` / `#closePeriod` / `#trialBalanceCents` / `#balanceSheetCents` / `#cashFlowCents` / `#profitAndLossCents` | 150 / 609 / 531 / 551 / 580 / 517 | all tax/finance postings; `finance-tax.ts` close/read handlers; `financial-report.ts` | source-verified; **no orphan statement helper** |
| `financial-report.ts#buildFinancialReport` / `#buildBalanceSheetReport` / `#buildCashFlowReport` | 76 / 253 / 268 | `observe.ts#financialReportTool`, `finance-tax.ts#get_balance_sheet`/`#get_cash_flow_statement`, `finance.md#project_cash_flow` | source-verified |
| `observe.ts#buildObservation` | 4013 | provider prompt loop per round (`providers/prompt.ts`) | source-verified |
| `observe-alerts.ts#namedDeadlines` / `#noticeEnablingTool` | 590 / 4562–4567 | `buildObservation` alert/deadline projections; tax deadlines at 966–984 | source-verified |
| `scoring.ts#computeNav` / `#computeDetailedNav` / `#reconcileNavBreakdown` | 1032 / (detailed) / (reconcile) | `observability.ts#get_nav_breakdown` (1472–1490), `covenantsNight` (165, 181), `scoreFarmRun` | source-verified |
| `state/invariants.ts#assertStateInvariants` | 127 | every validated tick and persisted read | source-verified |
| `tools/tool-codes.ts#isKnownToolCode` / `#requireToolResultCode` / `DOMAIN_REJECTION_CODES` | 989 / 971 / 718 | `dispatcher.ts#invokeToolCore` (1575, 725) | source-verified |
| `tools/registry.ts#TOOL_BY_NAME` / `#providerVisibleTools` / `#exportToolSchemas` / `#availableToolsForState` | construction / 968 / 1157 / 1054 | prompt provider, dispatcher, validity checks | source-verified |

## What was checked

1. **Registration and schema** — `TOOL_REGISTRY` assembly: `financeToolEntries`
   spreads `financeFilingsToolEntries` and `financeTaxToolEntries` once each
   (`finance.ts:733–735`); grep for `name: 'set_tax_election'|'file_tax_return'|
   'pay_estimated_tax'|'close_period'|'get_balance_sheet'|
   'get_cash_flow_statement'|'get_tax_forms'|'get_tax_status'|
   'get_financial_report'` across `src/farmbench/tools` finds exactly one entry
   per name. `TOOL_BY_NAME` throws on duplicates at construction
   (`tools.md#Tool registry`). Provider admission via `isAgentAdmitted`/
   `providerVisibleTools` (`registry.ts:962–969`) and schema export via
   `exportToolSchemas` (`registry.ts:1157–1204`). No tax placeholder/shadow.
2. **Availability** — `availableToolsForState` (`registry.ts:1054–1085`) filters
   phase, admission, `available`, `prerequisite`, external-labor and the nine
   livestock-only names. No tax tool declares `available`/`prerequisite`, so all
   are reachable in M/A/E or every phase.
3. **Dispatcher guards** — `invokeToolCore` validation/normalization
   (`dispatcher.ts:1361–1362`), unregistered-code handling (`dispatcher.ts:1575–1588`),
   code classification (`tool-codes.ts#classifyToolError` 1017). This is where
   TAX-05 is established statically; no call was executed.
4. **Election math** — `CALIBRATED_TAX` (`calibrated-finance.ts:427–441`),
   §179/bonus/MACRS/prepaid-cap functions (448–504), `taxElectionState`
   (`tax.ts:182–212`), `validateTaxElection` (232–288). Caller numbers are echoed
   as `ignoredArgs`; only asset class persists.
5. **Filing math** — `stateDerivedTaxPosition`/`taxFormReadout` (`tax.ts:400–417,
   653–698`), `file_tax_return` (`finance-tax.ts:166–375`), prepayment/refund/
   payable postings and cash rollback (263–308), markers (338–352).
   `postUnderpaymentPenalty` recomputes due from stored marker parts at the same
   2000 bps; the two due figures are consistent by arithmetic.
6. **Night order** — `createFinanceSystem` (`finance-system.ts:130–195`):
   community complaints → financial lifecycles (which run depreciation and
   pending sale-gain passes) → structure wear → insurance/payroll → tax audit
   (after patronage on day 365) → lease rent → transfers → compliance →
   property tax → upkeep → notices → interest → `settlementSweepsNight`
   (underpayment penalty, year-end extension) → advice/manure/market/inventory/
   strip trials → `covenantsNight`. Once-per-year markers verified on each tax
   helper.
7. **Land/parity** — `sell_land` memo/marker chain, `postLandSaleGain`, holding
   period, `parcelClosingCostsCents`/`parcelCapitalGainCents`; equipment/
   structure disposal memo ids vs basis keys (TAX-07/TAX-09).
8. **Year-end** — `get_financial_report` P&L handler (`observe.ts:194`),
   `close_period` marker/watermark (`finance-tax.ts:388–437`, `ledger.ts:157–168`),
   statement helpers and NAV buckets (`scoring.ts:812–814, 836–837, 1554–1560`).
9. **Invariants** — ledger cash = `finance.cashCents`, term loans, safe-integer
   sweeps and ID uniqueness (`state/invariants.ts#assertStateInvariants` 127);
   `programsState` application-marker bounds (`invariants-extra.ts`).

## Evidence-class summary

- **source-verified:** all stage traces, helper/caller relationships, schema and
  availability claims, arithmetic derivations, and all seven findings.
- **committed-artifact:** `docs/reference/scripted-year-baseline.json` used only
  to show the generic scripted driver's seeds/horizon/profit flags; not treated
  as proof of current behavior or persona profitability.
- **historical:** the prompt's post-remediation notes and the accountant
  audit's ACC-H3/ACC-H4 were leads re-verified in source; the target report
  folder was absent before this run.
- **runtime-probed:** none. Source-derived arithmetic establishes the missing
  election, the basis double-count and the missing structure producer, but it
  cannot prove that any dispatcher path succeeds or that the persona profits.

## Verification items that remain open by design

- No runtime confirmation that the day-300 filing path, the day-365 close or the
  tax-audit/penalty ordering executes through a real dispatcher session.
- No measured persona NAV/profit or underpayment outcome; economic viability is
  explicitly **not verifiable** from this audit.
- Multi-year (second filing cycle) durability was not probed; a 365-day horizon
  contains one crop year.
- ACC-H3 (an accountant consultation writing a raw `tax_election:` marker) is
  outside this persona's scope and was not audited beyond confirming that the
  marker is authoritative and once-per-year.
