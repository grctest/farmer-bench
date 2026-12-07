# Findings and fixes - tax-aware farmer

Ranked. Source-verified. No runtime probe was run.

## Summary

| Severity | Count |
|----------|-------|
| Critical | 0 |
| High | 0 |
| Medium | 3 |
| Low | 3 |

---

## TX-51-A

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/tax.ts#stateDerivedTaxPosition` (324-335)
- **Why:** the readout's prepaid line is `accountBalanceCents(state.ledger,
  'prepaid_expenses')`, but estimated tax payments post to `prepaid_taxes`
  (`src/farmbench/tools/registry/finance-tax.ts:115`) and are tracked in
  `finance.taxPrepaidCents` (`:129`). `prepaid_expenses` is the prepaid-input account used by
  diesel/seed/fertilizer (`machinery-logistics.ts:1203`, `input-market.ts:447`). So `get_tax_forms`
  shows prepaid input costs as if they were tax prepayments and hides actual estimated-tax payments,
  while `file_tax_return` uses the correct `taxPrepaidCents` (`finance-tax.ts:270`). The readout and
  the filing disagree.
- **Exact fix:** in `stateDerivedTaxPosition`, use
  `Math.max(accountBalanceCents(ledger, 'prepaid_taxes'), state.finance.taxPrepaidCents ?? 0)`.
- **Positive regression:** pay 10,000 cents estimated tax, then `get_tax_forms`; assert
  `prepaidCents` is 10,000 and `balanceDueCents` falls by 10,000.
- **Negative regression:** buy prepaid diesel; assert `get_tax_forms` prepaid is unchanged.

---

## TX-51-B

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/property-tax.ts#applyPropertyTax` (119-155),
  `src/farmbench/engine/finance/obligations-night.ts#propertyTaxNight` (547-558)
- **Why:** `paymentShortfallCents` is computed from cash plus available credit (`:119-126`) but the
  full installment is still posted to `taxes_payable`/`cash` (`:127-148`). The shortfall is only
  recorded as a `paymentFailureCandidate` afterwards (`obligations-night.ts:547-558`), so `cashCents`
  can go negative before any failure handling runs. The credit line is measured but not drawn.
- **Exact fix:** when `paymentShortfallCents > 0`, cap the posted cash payment at available cash
  (leaving a payable balance) or draw the operating line first; post only `paymentDue - shortfall`.
- **Positive regression:** set cash below the installment; assert cash never goes negative and the
  unpaid remainder stays in `taxes_payable` with a `property_tax` failure candidate.
- **Negative regression:** with sufficient cash, assert the installment posts once and
  `propertyTaxInstallmentsPaid` increments.

---

## TX-51-C

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/tax.ts#measuredTaxIncomeCents` (87-105),
  `#postLandSaleGain` (890-971)
- **Why:** land and equipment sale gains are posted to the `capital_gains` account
  (`tax.ts:920-936`, `1002-1018`) and stored on `programsState.funds`, but `measuredTaxIncomeCents`
  sums only `crop_sales`, `livestock_sales`, `other_income`, `gov_payments`, `custom_work` (plus
  patronage). No routine computes tax on `capital_gains`, so a realized gain never increases tax
  due or a penalty. The "gains" edge of the persona is recorded but economically inert.
- **Exact fix:** include `capital_gains` in the taxable income readout at the applicable rate, or
  add a dedicated capital-gains assessment in `taxAuditNight` / `file_tax_return`.
- **Positive regression:** sell a parcel above basis; assert tax due increases by the gain times the
  capital-gains rate.
- **Negative regression:** sell at a loss; assert no tax increase and no negative income.

---

## TX-51-D

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/registry/finance-tax.ts#set_tax_election` (144-190)
- **Why:** the prompt's open note says there is no public election mutation (TAX-01). That is stale:
  `set_tax_election` calls `applyTaxElection` and persists a marker. The remaining gap is narrower -
  the agent can choose the asset class but `expensingLimitCents`/`assetCostCents` are echoed as
  `ignoredArgs` (`tax.ts:202-205`, `253-260`), so expense-vs-depreciate is still not selectable.
- **Exact fix:** update the persona/documentation to reflect the live election tool; if
  expense-vs-depreciate choice is intended, add it to `applyTaxElection` rather than ignoring it.
- **Positive regression:** `set_tax_election assetClass=equipment` persists
  `tax_election:<year>:equipment` and the next `taxElectionState` reports the equipment life.
- **Negative regression:** a second election in the same year returns `ALREADY_ELECTED`.

---

## TX-51-E

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/tax.ts#deferIncome` (818-824),
  `#deferredIncomePosition` (832-842)
- **Why:** `deferIncome` has no live caller; `deferredIncomePosition` is only surfaced in the
  `file_tax_return` response (`finance-tax.ts:283`). The deferral rule is advisory, not an applied
  election.
- **Exact fix:** either wire a deferral action that moves income between years, or remove the
  helpers and the response field to avoid implying a capability.
- **Positive regression:** if wired, deferring income reduces the current-year tax due and raises
  next year's.
- **Negative regression:** the response field never changes the posted tax.

---

## TX-51-F

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/tax.ts#applyPendingAssetSaleGains` (1059-1082)
- **Why:** the loop `continue`s when `basisCents <= 0` (`:1068-1069`), so a machine/structure sale
  with no recorded acquisition basis produces no capital-gain posting at all - the gain escapes tax
  silently. Opening or inherited assets without a `tax_basis:` entry are exactly this case.
- **Exact fix:** when no basis is recorded, treat the full `other_income` credit as gain (basis 0)
  or emit a `BASIS_MISSING` notice and defer, rather than skipping silently.
- **Positive regression:** sell an asset with a recorded basis; assert a capital-gain marker posts.
- **Negative regression:** sell an asset with no basis; assert either a full-gain posting or a
  visible notice, never a silent skip.
