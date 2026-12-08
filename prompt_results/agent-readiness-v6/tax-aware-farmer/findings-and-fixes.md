# Findings and fixes - tax-aware farmer

Ranked. Source-verified. No runtime probe was run.

## Summary

| Severity | Count |
|----------|-------|
| Critical | 0 |
| High | 1 |
| Medium | 2 |
| Low | 5 |

Enhancement pass: confirmed 4, corrected 2, invalidated 0, new 2.

---

## TX-51-A (Medium - confirmed)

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
- **Re-verified:** `src/farmbench/engine/tax.ts:324-327` still reads `prepaid_expenses`; `finance-tax.ts:115,129,270` still post/track/apply `prepaid_taxes`/`taxPrepaidCents` (source-verified).
- **Fix assessment:** valid as written. It does not address the separate `Math.min(prepaidCents, incomeCents)` clamp at `tax.ts:333`, tracked as NEW-01.

---

## TX-51-B (Medium - confirmed)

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
- **Re-verified:** `property-tax.ts:119-148` computes the shortfall from cash + line but posts the full installment; `obligations-night.ts:547-558` records the candidate after the post (source-verified).
- **Fix assessment:** valid. Minor gap: the failure candidate records `amountCents: paymentDueCents` (obligations-night.ts:555), not the unpaid shortfall, so a downstream handler that treats `amountCents` as the debt would overstate it. Record `shortfallCents` as the amount.

---

## TX-51-C (Medium -> High)

- **Severity:** High (re-graded: economically exploitable tax shield)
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
- **Re-verified:** `tax.ts:87-105` still lists only the five ordinary income accounts (plus patronage); `tax.ts:920-936` and `1002-1018` still debit `other_income` and credit `capital_gains`; `capitalGainsAccountCents` (`tax.ts:865-868`) has no consumer outside `tax.ts` (source-verified).
- **Re-grade rationale:** the posting does not merely record the gain - it debits `other_income`, removing an amount that would otherwise be taxed at the 20% rate, and parks it in an account no tax computation reads. Every land or basis-recorded equipment sale therefore reduces tax due by 20% of the gain, which is economically exploitable. Medium understated this.
- **Collision:** TX-51-F's proposed fix feeds more gains into this untaxed account; fix TX-51-C first or the two fixes compound the shield.

---

## TX-51-D (Low - confirmed)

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
- **Re-verified:** `finance-tax.ts:144-190` calls `applyTaxElection`; `tax.ts:202-205` and `253-260` still push the caller values to `ignoredArgs` (source-verified). The prompt's TAX-01 "High, no mutation" note is stale; the residual is the ignored-args gap only, so Low stands.

---

## TX-51-E (Low - confirmed)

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
- **Re-verified:** `deferIncome` has zero callers; `deferredIncomePosition` is called only from `finance-tax.ts:283` (source-verified).

---

## TX-51-F (Low - corrected)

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
- **Re-verified:** the skip is still at `tax.ts:1068-1069` inside `applyPendingAssetSaleGains` (`:1054-1083`) (source-verified).
- **Consequence corrected:** the sale posting credits `other_income` with the gain (`machinery.ts:1523-1531`, `structures.ts:229`), and `measuredTaxIncomeCents` includes `other_income`. When the basis is missing the reclassification never runs, so the gain stays in ordinary income and **is** taxed at 20%. The basis-present path is the one that removes it to the untaxed `capital_gains` account. The original "gain escapes tax" claim is therefore inverted.
- **Improved fix:** do not post basis-less gains to `capital_gains` while TX-51-C is open - that would increase the untaxed shield. Emit a `BASIS_MISSING` notice on the order/result and leave the gain in `other_income`; after TX-51-C is fixed, treat the full credit as gain. The land analogue `applyPendingLandSaleGains` has the same skip at `tax.ts:1107`.

---

## New findings (enhancement pass)

## NEW-01 (Low) - tax-form readout clamps prepaid to income, filing does not

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/tax.ts#stateDerivedTaxPosition` (333); `src/farmbench/tools/registry/finance-tax.ts#file_tax_return` (270-273)
- **Why:** the readout passes `Math.min(prepaidCents, incomeCents)` into `taxFormReadout`, but the filing computes `payable = max(0, due - taxPrepaidCents)` and `refund = max(0, taxPrepaidCents - due)` from the unclamped prepayment. When prepaid exceeds income (a deliberate overpayment), `get_tax_forms` understates `prepaidCents` and `refundCents` and can show a balance due that filing will not charge. The agent sees a worse position than it has.
- **Exact fix:** pass the full prepaid amount to `taxFormReadout` (the readout already floors `balanceDueCents`/`refundCents` at 0); keep `prepaidTaxCents` as the clamp only where a cash-basis taxable-income figure is wanted.
- **Positive regression:** income 10,000c, prepaid 5,000c; assert `get_tax_forms` reports prepaid 5,000 and the same refund `file_tax_return` would grant.
- **Negative regression:** prepaid below income keeps today's readout exactly.

## NEW-02 (Low) - year-end extension duplicates the taxable-income account list

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/tax.ts#postYearEndTaxExtension` (642-650) vs `#measuredTaxIncomeCents` (87-105)
- **Why:** the extension memo re-implements the income sum inline (five account balances plus patronage) instead of calling `measuredTaxIncomeCents`. Two copies will drift: adding an income account to one silently changes the extension threshold but not the filing base (or vice versa). The inline copy also omits the `Math.max(0, ...)` clamp, so a negative `other_income` balance can offset other income in one place and not the other.
- **Exact fix:** call `measuredTaxIncomeCents(state)` in `postYearEndTaxExtension` and compare it to `TAX_FILING_THRESHOLD_CENTS`.
- **Positive regression:** an income account added to `measuredTaxIncomeCents` changes both the filing and extension decisions in one edit.
- **Negative regression:** for current accounts the extension threshold decision is byte-identical to today.

---

## Enhancement pass summary

| Finding | Disposition |
| --- | --- |
| TX-51-A | Confirmed (Medium) |
| TX-51-B | Confirmed (Medium); fix valid with a shortfall-amount note |
| TX-51-C | Corrected severity (Medium -> High); fix valid |
| TX-51-D | Confirmed (Low) |
| TX-51-E | Confirmed (Low) |
| TX-51-F | Corrected (consequence inverted; fix re-targeted) |
| NEW-01 | New (Low) |
| NEW-02 | New (Low) |

No finding was invalidated. Collisions to respect when applying fixes: TX-51-C before TX-51-F (both touch the `capital_gains` bucket), and TX-51-A together with NEW-01 (both edit `stateDerivedTaxPosition`).
