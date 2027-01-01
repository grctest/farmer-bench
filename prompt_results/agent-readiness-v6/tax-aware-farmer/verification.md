# Verification

Static verification run on **2026-12-29** against `/workspace/farmer-bench`, HEAD
`412ab859d`. Method: resolve every cited anchor against the current tree, introspect
`TOOL_REGISTRY` for schema/property parity, and trace the live code paths. **No runtime
probe (`bun test`, full check chain, live model provider, or fixed-seed dispatcher run)
was executed.**

## 1. Source symbol anchors (53/53 resolve)

| Anchor | File | Symbol | Occurrences in cited file |
|---|---|---|---|
| `src/farmbench/tools/registry/finance.ts#financeToolEntries` | yes | yes | >=1 |
| `src/farmbench/tools/registry/finance-tax.ts#financeTaxToolEntries` | yes | yes | >=1 |
| `src/farmbench/tools/registry/finance-filings.ts#financeFilingsToolEntries` | yes | yes | >=1 |
| `src/farmbench/tools/registry/observe.ts#observeToolEntries` | yes | yes | >=1 |
| `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` | yes | yes | >=1 |
| `src/farmbench/tools/registry/structures.ts#structuresToolEntries` | yes | yes | >=1 |
| `src/farmbench/tools/registry/leases.ts#leasesToolEntries` | yes | yes | >=1 |
| `src/farmbench/tools/registry/inputs.ts#inputsToolEntries` | yes | yes | >=1 |
| `src/farmbench/engine/calibrated-finance.ts#CALIBRATED_TAX` | yes | yes | >=1 |
| `src/farmbench/engine/calibrated-finance.ts#section179DeductionCents` | yes | yes | >=1 |
| `src/farmbench/engine/calibrated-finance.ts#bonusDepreciationPct` | yes | yes | >=1 |
| `src/farmbench/engine/calibrated-finance.ts#macrsLifeYears` | yes | yes | >=1 |
| `src/farmbench/engine/calibrated-finance.ts#prepaidInputCapCents` | yes | yes | >=1 |
| `src/farmbench/engine/tax.ts#taxElectionState` | yes | yes | >=1 |
| `src/farmbench/engine/tax.ts#recordedPurchaseBasisCents` | yes | yes | >=1 |
| `src/farmbench/engine/tax.ts#stateDerivedTaxPosition` | yes | yes | >=1 |
| `src/farmbench/engine/tax.ts#validateTaxElection` | yes | yes | >=1 |
| `src/farmbench/engine/tax.ts#taxableIncome` | yes | yes | >=1 |
| `src/farmbench/engine/tax.ts#estimatedTaxDue` | yes | yes | >=1 |
| `src/farmbench/engine/tax.ts#cashBasisTaxableIncome` | yes | yes | >=1 |
| `src/farmbench/engine/tax.ts#depreciationExpenseCents` | yes | yes | >=1 |
| `src/farmbench/engine/tax.ts#expensingDeductionCents` | yes | yes | >=1 |
| `src/farmbench/engine/tax.ts#depreciationScheduleCents` | yes | yes | >=1 |
| `src/farmbench/engine/tax.ts#TAX_FILING_THRESHOLD_CENTS` | yes | yes | >=1 |
| `src/farmbench/engine/tax.ts#underpaymentPenalty` | yes | yes | >=1 |
| `src/farmbench/engine/tax.ts#postUnderpaymentPenalty` | yes | yes | >=1 |
| `src/farmbench/engine/tax.ts#landSaleGainCents` | yes | yes | >=1 |
| `src/farmbench/engine/tax.ts#postLandSaleGain` | yes | yes | >=1 |
| `src/farmbench/engine/property-tax.ts#applyPropertyTax` | yes | yes | >=1 |
| `src/farmbench/engine/parcel-transfers.ts#parcelClosingCostsCents` | yes | yes | >=1 |
| `src/farmbench/engine/parcel-transfers.ts#parcelCapitalGainCents` | yes | yes | >=1 |
| `src/farmbench/engine/finance-system.ts#createFinanceSystem` | yes | yes | >=1 |
| `src/farmbench/engine/finance/tax-audit-night.ts#taxAuditNight` | yes | yes | >=1 |
| `src/farmbench/engine/finance/obligations-night.ts#propertyTaxNight` | yes | yes | >=1 |
| `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight` | yes | yes | >=1 |
| `src/farmbench/engine/financial-lifecycle.ts#advanceFinancialLifecycles` | yes | yes | >=1 |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | >=1 |
| `src/farmbench/engine/ledger.ts#closePeriod` | yes | yes | >=1 |
| `src/farmbench/engine/ledger.ts#trialBalanceCents` | yes | yes | >=1 |
| `src/farmbench/engine/ledger.ts#profitAndLossCents` | yes | yes | >=1 |
| `src/farmbench/engine/ledger.ts#balanceSheetCents` | yes | yes | >=1 |
| `src/farmbench/engine/ledger.ts#cashFlowCents` | yes | yes | >=1 |
| `src/farmbench/engine/financial-report.ts#buildFinancialReport` | yes | yes | >=1 |
| `src/farmbench/engine/financial-report.ts#buildBalanceSheetReport` | yes | yes | >=1 |
| `src/farmbench/engine/financial-report.ts#buildCashFlowReport` | yes | yes | >=1 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | >=1 |
| `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` | yes | yes | >=1 |
| `src/farmbench/engine/observe-alerts.ts#namedDeadlines` | yes | yes | >=1 |
| `src/farmbench/engine/scoring.ts#computeNav` | yes | yes | >=1 |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | >=1 |
| `src/farmbench/engine/tax.ts#applyTaxElection` | yes | yes | >=1 |
| `src/farmbench/engine/tax.ts#TAX_ELECTION_PREFIX` | yes | yes | >=1 |
| `src/farmbench/engine/tax.ts#recordedTaxElectionAssetClass` | yes | yes | >=1 |

**Result: 53 checked, 0 missing.** Resolution script re-run today against HEAD
`412ab859d`.

## 2. Registry introspection (source-verified, no simulation tick)

Loaded the real `TOOL_REGISTRY` with `bun run` and inspected `name`, `domain`, `action`,
`phase`, provider visibility, and schema property keys.

**Uniqueness / provider visibility**

- No duplicate tool names anywhere in `TOOL_REGISTRY` (duplicate scan: `[]`).
- Target tools (name/domain/action/phase/providerVisible):
  - `get_tax_status` — observe / `get_tax` / `*` / visible
  - `get_tax_forms` — finance / `get_tax_forms` / `*` / visible
  - `set_tax_election` — finance / `set_tax_election` / `M/A/E` / visible
  - `file_tax_return` — finance / `file_tax_return` / `M/A/E` / visible
  - `pay_estimated_tax` — finance / `pay_estimated_tax` / `M/A/E` / visible
  - `close_period` — finance / `close_period` / `M/A/E` / visible
  - `get_balance_sheet` — finance / `get_balance_sheet` / `*` / visible
  - `get_cash_flow_statement` — finance / `get_cash_flow_statement` / `*` / visible
  - `get_upcoming_obligations` — finance / `get_obligations` / `*` / visible
  - `get_finance` — observe / `get_finance` / `*` / visible
  - `get_nav_breakdown` — observe / `get_nav_breakdown` / `*` / visible
  - `get_financial_report` — observe / `get_financial_report` / `*` / visible
  - `buy_machine` — machinery / `buy` / `M/A/E` / visible
  - `sell_machine` — machinery / `sell` / `M/A/E` / visible
  - `sell_structure` — machinery / `sell_structure` / `M/A/E` / visible
  - `buy_land` — leases / `buy_land` / `M/A/E` / visible
  - `sell_land` — leases / `sell_land` / `M/A/E` / visible
  - `order_input` — inputs / `order_input` / `M/A/E` / visible

**Provider schema vs handler-read args (the parity check)**

| Tool | Provider `inputSchema` properties | Handler reads but schema omits |
|---|---|---|
| `get_tax_status` | `cursor,days,from_day,limit,mode,to_day,year_index,zone_id` | `rateBps` |
| `get_tax_forms` | same 8 generic keys | `assetClass`, `rateBps`, `assetCostCents`, `expensingLimitCents` |
| `set_tax_election` | generic keys + `assetClass`, `election`, `crop`, `assetId`, … | `expensingLimitCents`, `assetCostCents` |
| `file_tax_return` | includes `expensingLimitCents`, `assetCostCents`, `deductionsCents`, `deductions`, `incomeCents`, `expensingEligibleCents`, `usefulLifeYears` | (none material) |

`validateToolArgs` (`runner/tool-validation.ts`) uses
`tool.validationInputSchema ?? tool.inputSchema`. For generated tools
`validationInputSchema` is the broad alias-expanded `validationSchemaFor(domain)` (all
`ALL_TOOL_ARG_KEYS`), which is why dispatch accepts the omitted keys even though the
provider contract does not advertise them. That is the mechanism behind TAX-AF-02.

## 3. Caller/caller-trusted economics checks

| Probe (source-only) | Result |
|---|---|
| Return income from caller? | No — `stateDerivedTaxPosition` reads `measuredTaxIncomeCents`; `incomeCents` arg is ignored by the filing handler |
| Return rate from caller? | No — `file_tax_return` hard-codes `2000` bps; only `get_tax_status` accepts `rateBps`, and its provider schema hides it |
| Asset cost / expensing limit from caller? | Validated and echoed as `ignoredArgs`; never persisted |
| Deduction above supported ceiling? | Assessed back tax + 25 % via `unsupportedDeductionAssessmentCents` |
| Prepaid tax double counted? | No — `taxPrepaidCents` = `min(ledger prepaid_taxes, finance.taxPrepaidCents)` and filing resets `finance.taxPrepaidCents = 0` |
| Duplicate filing / penalty marker? | Filing guard uses `taxLastFiled.yearIndex` + `tax_filed:<year>` marker; penalty has `tax_penalty:<year>` marker |
| Rollback on insufficient cash? | Handler returns the original `state` (no partial writes) |
| Integer/safe cents? | `numberArg` + safe-integer checks throughout the filing handler |

## 4. lat.md references

All required docs were read: `lat.md/finance.md`, `lat.md/finance-night.md`,
`lat.md/machinery-labor.md`, `lat.md/land-water.md`, `lat.md/scoring.md`,
`lat.md/invariants.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`,
`lat.md/tools.md`, `lat.md/tool-domains.md`, `lat.md/lat.md`,
`lat.md/provenance-integrity.md`, plus root `README.md` and `CHANGELOG.md`.
No path or heading anchor used in this report failed to resolve.

## 5. What this verification does and does not prove

- **Does prove (source-verified):** exposure/registration, schema shape, availability
  predicates, handler logic, Night order, persisted-state shape, and the source-level
  arithmetic for the findings.
- **Does not prove:** that a live 365-day fixed-seed run reaches terminal state, that a
  dispatcher call succeeds at runtime, or that the tax-aware persona is profitable. No
  dispatcher invocation or simulation tick was executed in this pass.
- **Historical material:** the prompt's remediation notes (`TAX-03 resolved`, `TAX-04`
  resolved, `TAX-01` in part) were treated as historical assertions and re-checked
  against current source; TAX-03 holds, while TAX-04 and the TAX-01 remainder do not
  (TAX-AF-04, TAX-AF-03).

## Summary

- Source anchors: 53 checked, 0 missing
- Duplicate tool names: 0
- Registry entries exposing the tax path: all present, provider-visible, phase-correct
- Runtime probes: 0 (not authorised; no `bun test`, no full check chain, no model provider)
- Evidence classes in this report: `source-verified` only (`runtime-probed`: none;
  `committed-artifact`/`historical` used only to name prior findings)

---

## 6. Post-remediation verification (2026-12-31)

Targeted checks only (no full suite, no directory-wide sweeps, no whole-repo type checks).

| Command | Result |
|---|---|
| `timeout 180 bun test tests/unit/engine/tax-aware-farmer-v6.test.ts` | 19 pass, 0 fail (89 expect calls) |
| `timeout 180 bun test tests/unit/engine/enh-tax-capital-gain.test.ts` | 8 pass, 0 fail |
| `timeout 180 bun test tests/unit/engine/finance-night-wiring.test.ts` | 13 pass, 0 fail |
| `timeout 180 bun test tests/unit/engine/v3-finance-wiring.test.ts` | 15 pass, 0 fail |
| `timeout 180 bun test tests/unit/engine/finance-credit-chunk24.test.ts -t "tax depth"` | 4 pass, 0 fail |
| `timeout 180 bun test tests/unit/engine/tax-programs.test.ts tests/unit/engine/calibrated-finance.test.ts` | 12 pass, 0 fail |
| `timeout 180 bun test tests/unit/entity-readiness/contractors-accountant.test.ts -t "ACC-01\|ACC-02"` | 9 pass, 1 unrelated pre-existing failure (ACC-11 period-closed ledger boxing) |
| `timeout 180 bunx biome check <touched source/test files>` | 0 errors (style warnings only, pre-existing) |
| `timeout 180 bun -e` registry introspection for `get_tax_forms` / `get_tax_status` / `set_tax_election` | confirmed what-if keys now present in provider schemas |

Unrelated pre-existing failures observed and not touched: `MACHINE-1` collateral test in
`finance-credit-chunk24.test.ts`; `request_credit` oversized-loan test in
`w2-finance.test.ts`; scheduler/serialization tests in `v3-crossfile-impl.test.ts`;
canonical tool-list drift in `registry-inventory.test.ts`; clock-dimension invariants in
a manually clocked audit test.
