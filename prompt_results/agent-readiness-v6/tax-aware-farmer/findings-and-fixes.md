# Findings and fixes

All findings are **source-verified** against HEAD `412ab859d` on 2026-12-29 unless a
class is stated otherwise. No runtime probe was run.

---

## TAX-AF-01 — §179 deduction reuses cumulative basis every crop year — **High**

**Where:** `src/farmbench/engine/tax.ts#taxElectionState` (`eligibleSpendCents =
recordedPurchaseBasisCents(state)`, `expensingDeductionCents = expensingLimitCents`),
`src/farmbench/engine/calibrated-finance.ts#section179DeductionCents` and
`#CALIBRATED_TAX.section179CapCents = 122_000_000`.

**Why it is wrong:** Section 179 is an annual allowance over *current-year* qualifying
purchases. `recordedPurchaseBasisCents` sums every `tax_basis:*` entry in
`programsState.funds` and never decrements or year-scopes it, so a $50k machine bought
in crop year 0 is expensed again in year 1, year 2, … The same basis also receives
bonus/MACRS on the excess over the cap repeatedly. The `expensingDeductionCents` is the
core economic lever of the persona and this makes the deduction unbounded across years.

**Fix:** store basis with an acquisition year and have `taxElectionState` compute
`eligibleSpendCents` from purchases first recorded in `state.clock.yearIndex` only (e.g.
`funds['tax_basis:<asset>'] = { amountCents, yearIndex }` or a per-year
`tax_basis_year:<year>:<asset>` key), or maintain a separate
`taxBasisConsumedYear`/`taxBasisRemainingCents(x, yearIndex)` accessor. Treat prior
years' basis as MACRS-only, and keep the §179 cap per year.

**Regression scenario — positive:** start two crop years; buy a $50k machine in year 0;
file in year 0 and year 1; assert the year-1 `expensingDeductionCents` is 0 (or only the
year-1 additions) and the tax due uses only year-1 spend.
**Regression scenario — negative:** buy $50k in year 0 and a second $20k in year 1;
assert `eligibleSpendCents` (year 1) = 20k, §179 = 20k, and that the unexpensed
remainder of the year-0 basis is not deducted again.

---

## TAX-AF-02 — Provider schemas hide the what-if and election inputs — **High**

**Where:** `src/farmbench/tools/registry/finance-filings.ts#get_tax_forms` (provider
`inputSchema` is the 8-key generic fallback, omitting `assetClass`, `rateBps`,
`assetCostCents`, `expensingLimitCents` that its own handler reads);
`src/farmbench/tools/registry/observe.ts#get_tax_status` (omits `rateBps`);
`src/farmbench/tools/registry/finance-tax.ts#set_tax_election` (omits
`expensingLimitCents`, `assetCostCents`).

**Why it is wrong:** `TOOL_REGISTRY` builds the closed provider schema from
`fallbackArgKeysFor(name)`; these three tools read arguments that are absent from that
schema. `validateToolArgs` falls back to the broad `validationInputSchema` at dispatch,
so a caller ignoring the schema succeeds — but a schema-obedient provider cannot send
them, so the prompt's mandated what-if comparison is unreachable from the advertised
contract. This is exactly "caller election controls as something to prove, not assume."

**Fix:** add the handler-read keys to `TOOL_ARG_KEYS_BY_NAME` for `get_tax_forms`
(`assetClass`, `rateBps`, `assetCostCents`, `expensingLimitCents`, `deductionsCents`),
`get_tax_status` (`rateBps`) and `set_tax_election` (`expensingLimitCents`,
`assetCostCents`) — or declare them in the tools' explicit `inputSchema` (as
`get_upcoming_obligations` does) — and add a schema-parity test that the
provider-visible `properties` superset every `numberArg`/`stringArg` read by the handler.

**Regression scenario — positive:** introspect `TOOL_REGISTRY` for each of the three
tools; assert `Object.keys(provider.inputSchema.properties)` contains every key passed
to `numberArg`/`stringArg`/`asRecord` in its `invoke`.
**Regression scenario — negative:** a dispatcher call to `get_tax_forms` with
`{ assetClass: "machinery", rateBps: 2500, assetCostCents: 1 }` validates under the
provider schema (not just the broad validation schema) and returns a readout reflecting
the what-if.

---

## TAX-AF-03 — Election does not control expense-vs-depreciate or asset cost — **High**

**Where:** `src/farmbench/engine/tax.ts#applyTaxElection` (only stores
`tax_election:<year>:<class>`; ignores `expensingLimitCents`/`assetCostCents`),
`#taxElectionState` (class only selects a MACRS life on above-cap basis),
`src/farmbench/tools/registry/finance-tax.ts#set_tax_election` handler.

**Why it is wrong:** The persona's edge is "expenses versus depreciates deliberately".
No public mutation lets the agent choose expensing vs depreciation, choose an asset
class that changes anything for realistic spend, or declare an asset cost. `assetClass`
is validated against `CALIBRATED_TAX.macrsLifeYears` but `remainingBasis = max(0,
eligibleSpend − §179)` is 0 for any cumulative basis under $1.22 M, so all three classes
produce identical returns. `expensingLimitCents`/`assetCostCents` are validated and
echoed as `ignoredArgs`. This confirms the prompt's "TAX-01 remainder" is open.

**Fix:** introduce a real per-asset election record (asset id, class, method
`expense`|`depreciate`, elected cost) applied only to the recorded basis of that asset,
and make `taxElectionState` read it. If a full model is out of scope, at minimum split
the §179 amount out of the "macro" calculation by asset class and expose the per-asset
choice through `set_tax_election` with persisted `assetId`/`method` and a `NO_ASSET`
rejection path.

**Regression scenario — positive:** buy a machine, elect
`{ assetId, assetClass: "machinery", method: "depreciate" }`, and assert the return
uses MACRS for that cost and §179 for 0; elect `expense` and assert §179 uses the cost.
**Regression scenario — negative:** elect `method: "expense"` for an asset that has no
recorded `tax_basis:` entry and assert `NO_BASIS` with no marker written.

---

## TAX-AF-04 — Machine and structure disposals never get capital-gain treatment — **High**

**Where:** `src/farmbench/tools/registry/machinery.ts#sell_machine` (memo
`Equipment sale ${machine.equipmentId ?? machineId}`),
`src/farmbench/tools/registry/leases.ts` / `structures.ts#sell_structure` (memo
`Structure sale ${structureId}`), `src/farmbench/engine/tax.ts#applyPendingAssetSaleGains`
(basis lookup `taxBasisKey(assetId)` from the memo id),
`src/farmbench/engine/tax.ts#recordPurchaseBasesFromLedger` (only `Structure purchase `
and `Equipment purchase ` prefixes), `src/farmbench/engine/equipment-acquisition.ts`
(basis recorded under `machine.machineId`).

**Why it is wrong:** for a catalog-purchased machine the basis key (`tax_basis:<machineId>`)
never matches the id in the sale memo (`<equipmentId>`, the catalog id), so
`applyPendingAssetSaleGains` sees `basisCents = 0`, writes `BASIS_MISSING` and leaves
the gain in `other_income`. For structures, `build_structure` emits
`Build structure <id>`, never `Structure purchase `, so no basis is ever recorded.
Only land achieves capital-gain parity. This directly contradicts the prompt note that
TAX-04 was resolved.

**Fix:** (a) have `sell_machine` take the machine's persisted `machineId` into the
memo/id (or fall back to the machine's basis key when `equipmentId` misses); (b) record
structure basis at `build_structure` (`recordPurchaseBasis(state, structureId, cost)`)
and make `recordPurchaseBasesFromLedger` accept `Build structure ` / `Build grain bin `;
(c) unify the sale-memo id to always be the persisted asset id and add a basis-key
alias resolver in `applyPendingAssetSaleGains`.

**Regression scenario — positive:** buy a machine (recorded basis), advance 365+ days,
sell; assert `asset_sale_tax` marker, `NOTICE-ASSET-CAPITAL-GAIN-*`, and a `capital_gains`
credit (not a `BASIS_MISSING`).
**Regression scenario — negative:** sell a machine bought this season; assert the gain
stays `other_income` (0 capital gain due to the holding gate) and no `capital_gains`
credit is posted.

---

## TAX-AF-05 — Accountant consultation writes `tax_filed:`/`tax_election:` markers — **High**

**Where:** `src/farmbench/engine/consultation.ts#resolveConsultation` (taxDeliverables,
lines ~706-720; `applications` append ~763-777).

**Why it is wrong:** when an accountant `finance` consultation resolves with
`quality >= MIN_PROJECTION_QUALITY`, the deliverable `documentKey`s
`tax_election:<year>:<class>` and
`tax_filed:<year>:<income>:<deductions>:<prepaid>` are appended to
`state.programsState.applications`. These are identical in shape to the markers written
by `set_tax_election`, `file_tax_return` and `taxAuditNight`:
- `file_tax_return` returns `ALREADY_FILED` for the rest of the crop year, though no
  return was computed and no tax was paid;
- `postUnderpaymentPenalty` (Night) treats that marker as a filed return and posts a
  real `taxes`/`cash` penalty when `due − prepaid > 0`;
- `set_tax_election` returns `ALREADY_ELECTED` before the agent ever elects.
A legitimate consultation can thus block the whole filing path and extract a spurious
penalty.

**Fix:** namespace consultation deliverables distinctly (e.g.
`consult_tax_election:` / `consult_tax_filed_projection:`) OR gate the filing guard and
penalty reader on `state.finance.taxLastFiled` plus a filing-only marker namespace, so
consultation can never satisfy the filing guard. Do not append filing marker shapes from
a non-filing tool.

**Regression scenario — positive:** resolve an accountant finance consultation, then
call `file_tax_return`; assert it succeeds (no `ALREADY_FILED`) and no underpayment
penalty is posted by `settlementSweepsNight` before the real filing.
**Regression scenario — negative:** after a real filing, resolve a consultation; assert
no duplicate `tax_filed`/`tax_election` markers are created.

---

## TAX-AF-06 — Underpayment penalty and audit branches are pre-empted — **Medium**

**Where:** `src/farmbench/tools/registry/finance-tax.ts#file_tax_return` (writes
`tax_filed:<year>:<income>:<deductions>:<prepaidApplied>` with `deductions` clamped to
the supported ceiling and `prepaidApplied = prepaid − refund`),
`src/farmbench/engine/tax.ts#postUnderpaymentPenalty` (`due − prepaidApplied > 0`),
`src/farmbench/engine/finance/tax-audit-night.ts#taxAuditNight` (compares filing-day
snapshot and claimed deductions vs ceiling).

**Why it is wrong:** for a genuinely filed return, the handler already paid
`payable = max(0, due − prepaid)`, so on the following Night `due − prepaidApplied <= 0`
and `postUnderpaymentPenalty` never fires. The unsupported-deduction branch of
`taxAuditNight` is unreachable because the marker stores `deductions` already clamped to
the supported ceiling (`claimed > ceiling` can never hold). The only live audit trigger
is under-reported measured income, and it compares against the filing-day snapshot,
which normally matches the filed figure. So the advertised compliance loop is mostly
dead code.

**Fix:** compute the underpayment penalty from the *prepayment schedule* (the four
quarterly due dates) rather than from the post-filing shortfall, so late/insufficient
estimated payments are penalised even when the return balances at filing. Persist the
claimed (caller) deduction amount separately from the supported amount in the marker so
the audit can compare them (or drop the branch). Add tests for both paths.

**Regression scenario — positive:** pay no estimates, earn income across quarters, file
on day 300; assert an underpayment penalty is posted for the unpaid quarters.
**Regression scenario — negative:** pay exactly the 4 alerts' suggested installments;
assert no penalty, and filing returns balance 0.

---

## TAX-AF-07 — Tax/property notices have no enabling tool — **Medium**

**Where:** `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` /
`#salesAlertEnablingTool` (no mapping for `PROPERTY_TAX_ACCRUED`,
`PROPERTY_TAX_INSTALLMENT_DUE`, `TAX_AUDIT`, `TAX_AUDIT_WAIVED`, `TAX_EXTENSION`,
`TAX_DEPRECIATION_POSTED`); `src/farmbench/tools/registry/observe.ts#get_tax_status`
(description is the one-liner "Return tax status.").

**Why it is wrong:** every corrective notice must name a next action. These notices
resolve to `enablingTool` undefined, and `get_tax_status` gives no prerequisite or next
step ("file after day 300", "run `pay_estimated_tax`"). `namedDeadlines` does carry
correct enabling tools (`pay_estimated_tax`, `file_tax_return`), so the mapping table is
the only gap.

**Fix:** add the missing `NOTICE_TO_TOOL` entries (`PROPERTY_TAX_INSTALLMENT_DUE` ->
`borrow_operating_line` or a cash-raising tool, `TAX_AUDIT` -> `get_tax_forms`,
`TAX_EXTENSION` -> `file_tax_return`, `TAX_DEPRECIATION_POSTED` -> `get_tax_forms`) and
expand the `get_tax_status` description to state the day-300 filing window and the
enabling tools.

**Regression scenario — positive:** assert each tax notice code resolves to a
registered tool via `noticeEnablingTool`; assert the resolved tool is registered.
**Regression scenario — negative:** assert no tax notice returns `enablingTool`
undefined (negative contract that would fail today).

---

## TAX-AF-08 — Year-end tool hygiene — **Low**

**Where:** `src/farmbench/tools/registry/finance-tax.ts#close_period` (no day guard),
`#get_balance_sheet` (declared schema, `invoke: (state) => …` silently drops args),
`#get_cash_flow_statement` (`monthly`/`category` accepted).

**Why it is wrong:** `close_period` can be called at any day (no year-end gate), and
`get_balance_sheet` accepts arbitrary keys without echoing `ignoredArgs`, which breaks
the "every argument is honoured, echoed, or rejected" contract.

**Fix:** require `state.clock.day >= 300` (or a year-end condition) in `close_period`
with a specific `OUTSIDE_CLOSE_WINDOW` code; accept/echo an `ignoredArgs` list in
`get_balance_sheet`, or declare `additionalProperties: false` and an empty schema.

**Regression scenario — positive:** `close_period` at day 10 returns
`OUTSIDE_CLOSE_WINDOW` and state is untouched; at day 320 it succeeds once.
**Regression scenario — negative:** `get_balance_sheet` with `{ foo: 1 }` either rejects
or echoes `ignoredArgs: ['foo']`.

---

## TAX-AF-09 — Degenerate qualified-farmer test — **Low**

**Where:** `src/farmbench/engine/tax.ts#taxElectionState`
(`qualifiedFarmer: isQualifiedFarmer(incomeCents, incomeCents)`).

**Why it is wrong:** the 2/3-of-gross-income test compares income with itself, so it is
always true when income > 0 and false at 0. It can never bind or disclose a mixed-income
constraint.

**Fix:** pass a real total-income (ordinary + capital gains + non-farm) figure, or
remove the field from `TaxElectionState` and the readout if FarmBench has no non-farm
income model.

**Regression scenario — positive:** a state with capital gains only produces
`qualifiedFarmer: false` (farming share below 2/3).
**Regression scenario — negative:** ordinary farming income only produces
`qualifiedFarmer: true`.

---

## TAX-AF-10 — Dead structure purchase-basis branch — **Low**

**Where:** `src/farmbench/engine/tax.ts#recordPurchaseBasesFromLedger`
(`STRUCTURE_PURCHASE_MEMO_PREFIX = 'Structure purchase '`), with no producer in
`src/farmbench/tools/registry/structures.ts#build_structure`.

**Why it is wrong:** the branch can never run because no code emits a `Structure
purchase ` memo. It is a no-caller helper masquerading as implementation.

**Fix:** wire `build_structure`/`build_grain_bin` to emit a `Structure purchase <id>`
memo (or call `recordPurchaseBasis` directly) and keep this branch; otherwise remove
the dead branch.

**Regression scenario — positive:** build a structure, advance a Night, assert
`funds['tax_basis:<structureId>']` equals the booked cost.
**Regression scenario — negative:** an unrelated `structures` ledger debit does not
create a basis.

---

## TAX-AF-11 — "Prepaid-input cap" is unrelated to actual prepaid expenses — **Medium**

**Where:** `src/farmbench/engine/tax.ts#taxElectionState` (`prepaidInputCapCents:
prepaidInputCapCents(ordinaryTaxIncomeCents(state))`), `src/farmbench/engine/calibrated-finance.ts#prepaidInputCapCents`
(50 % of the argument), `src/farmbench/engine/input-market.ts#placeInputOrder`
(debits `prepaid_expenses`, which is never read by the tax code).

**Why it is wrong:** the deduction is a flat 50 % of ordinary income regardless of
whether any prepaid input was bought. The persona's "respects prepaid caps" is
meaningless — the cap cannot be exceeded and is not tied to the `prepaid_expenses`
asset. Combined with §179, this is what zeroes realistic tax bills.

**Fix:** base the cap on the crop-year `prepaid_expenses` ledger activity (e.g. a
percentage of prepaid eligible inputs, bounded per year), and expose both the spent and
the eligible amounts in `get_tax_forms`. If a percentage-of-income allowance is
intended, document it as an income allowance rather than a prepaid cap.

**Regression scenario — positive:** no input orders in a year -> prepaid-input
deduction is 0 (not 50 % of income); a $20k input order gives a cap derived from the
$20k, bounded by the configured percent.
**Regression scenario — negative:** buying inputs above the configured cap clamps the
deduction to the cap.

---

## Summary ranking

| ID | Severity | Status |
|---|---|---|
| TAX-AF-01 | High | open |
| TAX-AF-02 | High | open |
| TAX-AF-03 | High | open (TAX-01 remainder) |
| TAX-AF-04 | High | open (TAX-04 regression / never actually landed) |
| TAX-AF-05 | High | open |
| TAX-AF-06 | Medium | open |
| TAX-AF-07 | Medium | open |
| TAX-AF-11 | Medium | open |
| TAX-AF-08 | Low | open |
| TAX-AF-09 | Low | open |
| TAX-AF-10 | Low | open |

Resolved as of this pass: TAX-03 (`close_period`, `get_balance_sheet`,
`get_cash_flow_statement` are registered with engine callers), TAX-01 part (public
`set_tax_election` persists one class marker per crop year), TAX-04 part (land gains
work; machinery/structures do not — see TAX-AF-04).

---

## Implementation status (2026-12-31)

All eleven open findings were implemented at the root cause and verified with targeted
tests and static checks. No finding is left partial or deferred.

| ID | Severity | Status | Files and symbols changed | Evidence |
|---|---|---|---|---|
| TAX-AF-01 | High | Implemented and verified | `src/farmbench/engine/tax.ts` (`recordPurchaseBasis` now writes `tax_basis_year:<year>:<asset>`, new `taxBasisYearKey`, `recordedYearAssetBasis`, `recordedYearPurchaseBasisCents`, `computeTaxElection` year-scopes §179/MACRS; `clearPurchaseBasis` removes year keys) | `tests/unit/engine/tax-aware-farmer-v6.test.ts` "TAX-AF-01 section 179 is year-scoped" |
| TAX-AF-02 | High | Implemented and verified | `src/farmbench/tools/registry.ts` (`PER_TOOL_READ_ARG_EXTRA_KEYS` for `get_tax_forms`/`get_tax_status`); `src/farmbench/tools/input-schema-fallbacks.ts` (`TOOL_ARG_KEYS_BY_NAME` for `get_tax_forms`/`set_tax_election`); `src/farmbench/tools/registry/finance-filings.ts` (`get_tax_forms` what-if readout) | `tests/unit/engine/tax-aware-farmer-v6.test.ts` "TAX-AF-02 provider schema exposes tax what-if inputs" (keys + rate what-if) |
| TAX-AF-03 | High | Implemented and verified | `src/farmbench/engine/tax.ts` (`TAX_ELECTION_ASSET_PREFIX`, `TAX_ELECTION_LIMIT_PREFIX`, `TAX_ELECTION_COST_PREFIX`, `TaxElectionMethod`, `recordedAssetElections`, `recordedElectionLimitCents`, `recordedAssetCostCapCents`, `computeTaxElection`, rewritten `validateTaxElection`/`applyTaxElection`); `src/farmbench/tools/registry/finance-tax.ts` (`set_tax_election` passes `assetId`/`method`) | `tests/unit/engine/tax-aware-farmer-v6.test.ts` "TAX-AF-03 per-asset expense-versus-depreciate election" (3 tests); updated stale `ignoredArgs` assertions in `v3-finance-wiring.test.ts` and `finance-credit-chunk24.test.ts` |
| TAX-AF-04 | High | Implemented and verified | `src/farmbench/tools/registry/machinery.ts` (purchase/sale memo uses persisted `machineId`, basis not cleared before Night); `src/farmbench/tools/registry/machinery-auction.ts` (same sale memo); `src/farmbench/engine/infrastructure-assets.ts` (`buildFixedStructure`/`buildGrainBinStructure`/`buildFlowerCoolerStructure` call `recordPurchaseBasis`); `src/farmbench/engine/tax.ts` (`STRUCTURE_PURCHASE_MEMO_PREFIXES`, alias-aware `acquisitionTickFor`, `recordedBasisForSale`, basis retired after disposal) | `tests/unit/engine/tax-aware-farmer-v6.test.ts` machine long-held gain + same-season ordinary tests; `enh-tax-capital-gain.test.ts` 8 pass |
| TAX-AF-05 | High | Implemented and verified | Current source already namespaces accountant tax artifacts (`ACCOUNTANT_TAX_PREVIEW_PREFIX`, `ACCOUNTANT_ELECTION_RECOMMENDATION_PREFIX`) and keeps them off `programsState.applications` (`src/farmbench/engine/consultation.ts` `addedDocumentKeys = addedProjectionKeys`) | `tests/unit/engine/tax-aware-farmer-v6.test.ts` "TAX-AF-05 accountant consultation does not forge filing markers"; `contractors-accountant.test.ts` ACC-01/ACC-02 pass |
| TAX-AF-06 | Medium | Implemented and verified | `src/farmbench/engine/tax.ts` (`TAX_QUARTERLY_DUE_DAYS`, `TAX_ESTIMATED_PAYMENT_MEMO`, `estimatedPrepaymentsThroughTick`, `scheduledUnderpaymentShortfallCents`, rewritten `postUnderpaymentPenalty`); `src/farmbench/tools/registry/finance-tax.ts` (filing marker stores claimed deductions in field 5, unsupported marker stores base); `src/farmbench/engine/finance/tax-audit-night.ts` (compares claimed vs supported, avoids double assessment) | `tests/unit/engine/tax-aware-farmer-v6.test.ts` "TAX-AF-06 underpayment penalty uses the quarterly schedule" (3 tests); `finance-night-wiring.test.ts` 13 pass |
| TAX-AF-07 | Medium | Implemented and verified | `src/farmbench/engine/observe-alerts.ts` (`NOTICE_TOOL_BY_CODE` entries for `PROPERTY_TAX_ACCRUED`, `PROPERTY_TAX_INSTALLMENT_DUE`, `TAX_AUDIT`, `TAX_AUDIT_WAIVED`, `TAX_EXTENSION_FILED`, `TAX_DEPRECIATION_POSTED`, `UNDERPAYMENT_PENALTY`, `CAPITAL_GAIN_RECORDED`, `BASIS_MISSING`); `src/farmbench/tools/registry/observe.ts` (`get_tax_status` description) | `tests/unit/engine/tax-aware-farmer-v6.test.ts` "TAX-AF-07 tax notices resolve to enabling tools" (2 tests) |
| TAX-AF-08 | Low | Implemented and verified | `src/farmbench/tools/registry/finance-tax.ts` (`close_period` already refuses mid-year with `PRECONDITION_FAILED` in current source; `get_balance_sheet` now echoes `ignoredArgs`) | `tests/unit/engine/tax-aware-farmer-v6.test.ts` "TAX-AF-08 year-end tool hygiene"; `period-close-watermark.test.ts` covers close gating |
| TAX-AF-09 | Low | Implemented and verified | `src/farmbench/engine/tax.ts` (`computeTaxElection` passes ordinary farm income vs ordinary + untaxed capital gains to `isQualifiedFarmer`) | `tests/unit/engine/tax-aware-farmer-v6.test.ts` "TAX-AF-09 qualified farmer test is non-degenerate" |
| TAX-AF-10 | Low | Implemented and verified | `src/farmbench/engine/infrastructure-assets.ts` build functions record basis; `src/farmbench/engine/tax.ts` `recordPurchaseBasesFromLedger` accepts `Build structure ` / `Build grain bin ` / `Build flower cooler ` memos | `tests/unit/engine/tax-aware-farmer-v6.test.ts` "building a structure records its tax basis" |
| TAX-AF-11 | Medium | Implemented and verified | `src/farmbench/engine/tax.ts` (`taxYearPrepaidInputCents`, `TaxElectionState` adds `prepaidInputSpentCents`/`prepaidInputLimitCents`, deduction = `min(spend, 50% of ordinary income)`); `src/farmbench/tools/registry/finance-filings.ts` exposes spent/limit/deduction | `tests/unit/engine/tax-aware-farmer-v6.test.ts` "TAX-AF-11 prepaid-input deduction tracks actual prepaid spend" (2 tests) |

### Intentional behaviour changes

- A recorded purchase basis is now scoped to its acquisition crop year; prior-year basis no
  longer produces a fresh Section 179 deduction.
- `expensingLimitCents` within the Section 179 cap and `assetCostCents` within recorded
  basis are honoured rather than echoed as `ignoredArgs`; values above the cap/basis are
  still rejected with `EXPENSING_ABOVE_CAP` / `BASIS_NOT_RECORDED`.
- `set_tax_election` accepts per-asset `assetId` + `method` (`expense`/`depreciate`) and
  persists them; an asset without recorded basis returns `NO_BASIS`.
- Machine sale memos now embed the persisted `machineId` (not the catalog id), and the
  disposal basis is retired after Night classification instead of inside the sale tool.
- The underpayment penalty is assessed from elapsed quarterly due dates rather than the
  post-filing balance; a fully prepaid season posts none.
- The prepaid-input deduction is `min(crop-year prepaid_expenses spend, 50% of ordinary
  income)` rather than always 50% of income.
- `get_balance_sheet` echoes `ignoredArgs` for keys it does not read.

### Verification commands and results

- `bun test tests/unit/engine/tax-aware-farmer-v6.test.ts` — 19 pass, 0 fail
- `bun test tests/unit/engine/enh-tax-capital-gain.test.ts` — 8 pass, 0 fail
- `bun test tests/unit/engine/finance-night-wiring.test.ts` — 13 pass, 0 fail
- `bun test tests/unit/engine/v3-finance-wiring.test.ts` — 15 pass, 0 fail
- `bun test tests/unit/engine/finance-credit-chunk24.test.ts -t "tax depth"` — 4 pass, 0 fail
- `bun test tests/unit/engine/tax-programs.test.ts tests/unit/engine/calibrated-finance.test.ts` — 12 pass, 0 fail
- `bun test tests/unit/entity-readiness/contractors-accountant.test.ts -t "ACC-01|ACC-02"` — 10 run, 9 pass (1 unrelated pre-existing ACC-11 ledger boxing failure)
- `bunx biome check <touched files>` — 0 errors
