# Findings and fixes

All findings were re-derived from current source in this audit. Prior-audit leads (V34-*) are historical only;
where one matches, the current finding restates it with new evidence. No finding here is claimed as
runtime-probed.

| ID | Severity | Stage | One-line summary |
| --- | --- | --- | --- |
| LM-01 | Critical | Servicing | `repay_operating_line`'s exported schema omits `amountCents` |
| LM-02 | High | Covenants | Lender package persists a zero line limit in the review window |
| LM-03 | High | Covenants | Five of six lender-package documents are caller labels |
| LM-04 | High | Borrowing | Advertised down payments are never collected or checked |
| LM-05 | High | Covenants | `get_lender_status` what-if unreachable from the schema; mixed-basis readout |
| LM-06 | Medium | Projection | Wall/projection omit Night recurring cash charges and accounts payable |
| LM-07 | Medium | Projection | `get_financial_report` schema omits `days`, `category`, `monthly` |
| LM-08 | Medium | Borrowing | `get_credit_status` prerequisites diverge from `request_credit` |
| LM-09 | Medium | Covenants | Several lot outlets skip the lien sale guard |
| LM-10 | Medium | Solvency | Bankruptcy classified as `round_budget` and excluded from ranking |
| LM-11 | Medium | Servicing | Term-loan default is terminal, unnotified and unrecoverable |
| LM-12 | Medium | Alerts | Maintenance/upkeep notices carry no enabling tool |
| LM-13 | Medium | Borrowing | Pledged grain counted in both borrowing base and draw headroom |
| LM-06b | Low | Projection | Unpaid premium rows vanish from the wall after the due day |
| LM-11b | Low | Servicing | Emergency-micro response reports a crop day for an absolute-day charge |
| LM-14 | Low | Borrowing | `borrow_operating_line` advertises `amount` but reads only `amountCents` |
| LM-15 | Low | Orientation | Read tools drop handler args (`focus`, `section`) |
| LM-16 | Low | Borrowing | `get_credit_status` lag quote can differ from the scheduled lag |
| LM-17 | Low | Alerts | Deadline surface gaps and two wrong hints |
| LM-18 | Low | Alerts | Property-tax installment posts in full despite a shortfall |
| LM-19 | Low | Covenants | Collateral-sale covenant marker has no writer |
| LM-20 | Low | Solvency | `get_insolvency_status` publishes a payout while solvent |
| LM-21 | Low | Servicing | Operating-line repayment silently clamps and returns `OK` |
| LM-22 | Low | Covenants | `pledge_collateral` advertises livestock but rejects it |
| LM-23 | Low | Borrowing | Unconsented draw records a covenant marker without saying so |
| LM-24 | Low | Alerts | Payable-wall alert is not severity-protected from prompt trimming |

---

## Critical

### LM-01 - `repay_operating_line` cannot be expressed through its exported schema

- **Stage:** 4 (Servicing). **Evidence class:** source-verified (committed schema artifact corroborates).
- **Evidence:** `src/farmbench/tools/registry/finance.ts` 486-526 registers the tool with no `inputSchema`;
  `src/farmbench/tools/registry.ts` 434-465 generates the schema through `fallbackInputSchema` and filters
  keys with `mutationToolArgKeys` (391-413). The description "Repay operating line principal." contains no
  "amount"/"cents", so `amountCents` is dropped. `docs/reference/tools/finance-2.json` shows only `action`,
  `lineId`, `verb`, `dry_run`. The handler reads `amountCents` (496) and never reads `lineId`. A conforming
  call yields `INVALID_AMOUNT`; `amountCents` is only accepted by the broader dispatch schema, which the
  provider never sees.
- **Fix:** add `repay_operating_line: [['amountCents', 'amount']]` to `REQUIRED_TOOL_ARGS` in
  `src/farmbench/tools/registry.ts` (and read/echo `amount`), or give the entry a dedicated `inputSchema`;
  remove the unread `lineId`. Pin it in `tests/unit/tool-schema-parity.test.ts`.
- **Regression (positive):** dispatcher call `repay_operating_line {amountCents: 100000}` lowers cash and
  `finance.debtCents` by 100,000c and the ledger reconciles.
- **Regression (negative):** `{amountCents: 0}` returns `INVALID_AMOUNT` with unchanged state.

## High

### LM-02 - Filing the lender package in the review window persists a zero operating-line limit

- **Stage:** 5 (Covenants). **Evidence class:** source-verified.
- **Evidence:** `src/farmbench/tools/registry/finance-credit.ts` 687-715 persists
  `operatingLineLimit(...).limitCents`; `src/farmbench/engine/lender.ts` 384-409 returns
  `round(min(tierCap, borrowingBase) * pct)`. The canonical opening borrowing base is 0
  (`eligibleCollateralFromState`, lender.ts 237-311: no receipts, no tagged livestock, no prepaid, no owned
  land, no insured crop). The review window is days 1-30 (`lenderReviewWindowOpen`, 128-136). Afterwards
  `borrow_operating_line` (`finance.ts` 388-415) refuses every draw beyond pledged headroom.
- **Fix:** floor the persisted limit at the current tier when the base is zero (or recompute on collateral
  change), and do not let a day 1-30 filing reduce the current ceiling.
- **Regression (positive):** file a complete package on day 10, then draw 100,000c successfully.
- **Regression (negative):** an incomplete package still records the 0.8 haircut rather than zero.

### LM-03 - Five of six lender-package documents are caller labels

- **Stage:** 5 (Covenants). **Evidence class:** source-verified.
- **Evidence:** `finance-credit.ts` 614-686 accepts `balance_sheet`, `prior_year_tax_return`,
  `insurance_proof`, `lease_copies`, `crop_plan` as strings and records year-stamped markers. Only
  `cash_flow_projection` is resolved through `resolveProjectionArtifact`
  (`src/farmbench/engine/consultation.ts` 1710-1732).
- **Fix:** derive each document from persisted state or require an evidence id, as the projection already
  does; `prior_year_tax_return` should be impossible in year 0.
- **Regression (positive):** a package containing only the projection artifact reports incomplete.
- **Regression (negative):** a fully evidence-backed package reports complete.

### LM-04 - Advertised down payments are never collected or checked

- **Stage:** 3 (Borrowing). **Evidence class:** source-verified.
- **Evidence:** `finance-credit.ts` 306 passes `downPaymentPct` unconditionally and 587-593 reports
  `requiredDownPaymentCents` for storage; `src/farmbench/engine/credit.ts` 385-484 and 779-810 never read it;
  no posting collects it. Same for the equipment-term 20% in `calibrated-finance.ts` 517-524 and
  `buy_machine financed` (`machinery.ts` 1071-1145).
- **Fix:** post the down payment at request or disbursement and gate `creditDecision` on the state-derived
  paid share.
- **Regression (positive):** a storage request without 15% cash is refused `INSUFFICIENT_FUNDS`.
- **Regression (negative):** a fully funded request issues a loan for amount minus down payment.

### LM-05 - `get_lender_status` what-if is unreachable and mixes bases

- **Stage:** 5 (Covenants). **Evidence class:** source-verified (committed schema corroborates); historical
  V34-02 lead re-derived.
- **Evidence:** handler what-if at `finance.ts` 1505-1612; generated read schema filtered by
  `readToolArgKeys` (`tools/registry.ts` 345-389); `docs/reference/tools/finance-12.json` has no `whatIf`.
  The unit test (`tests/unit/engine/enh-slice-03.test.ts` 136-181) invokes the handler directly. When invoked
  directly, `covenants`/`covenantInputs` remain recorded while `covenantBreached`/`borrowingBaseCents`/
  `lineLimit`/`rollover` are hypothetical; ignored keys are not echoed in what-if mode.
- **Fix:** export `whatIf` and the override vocabulary (or a dedicated schema), return hypothetical rows in a
  `hypothetical` section, and echo ignored keys in what-if mode.
- **Regression (positive):** a dispatcher call with `whatIf: true` returns a self-consistent hypothetical
  section.
- **Regression (negative):** a non-what-if call with `debtCents` echoes it in `ignoredArgs` and does not
  change recorded values.

## Medium

### LM-06 - The wall and projection omit recurring Night cash charges and accounts payable

- **Stage:** 2 (Projection). **Evidence class:** source-verified.
- **Evidence:** `obligations-night.ts#upcomingObligationItems` 66-315 has no upkeep-reserve, carry, or
  `accounts_payable`/`taxes_payable` rows; `finance-system.ts` 180 charges the upkeep reserve every Night
  (`upkeepReserve`, `upkeep.ts` 12-31), about 3,466c/night on the opening fleet; `postUncoveredObligation`
  (342-389) books unpaid rent to payables while the wall drops that installment (229-241).
- **Fix:** add prorated upkeep/carry rows derived from the same helpers, add AP/tax-payable rows, and keep an
  uncovered installment listed until its payable clears.
- **Regression (positive):** a 30-day projection at opening includes at least 3,466 x 30 of upkeep.
- **Regression (negative):** a paid lease installment does not reappear.

### LM-07 - `get_financial_report`'s exported schema omits implemented modes

- **Stage:** 2 (Projection). **Evidence class:** source-verified.
- **Evidence:** handler modes at `tools/registry/observe.ts` 194-306 (`days`, `category`, `monthly`); absent
  from the generated fallback key set, so the closed schema rejects them (`docs/reference/tools/observe-2.json`).
- **Fix:** add the three keys to the tool's recorded argument surface and a schema-parity test.
- **Regression (positive):** `{monthly: true}` returns monthly rows.
- **Regression (negative):** an unknown category is a structured `VALIDATION_ERROR`.

### LM-08 - `get_credit_status` prerequisites diverge from `request_credit`

- **Stage:** 3 (Borrowing). **Evidence class:** source-verified.
- **Evidence:** status derives `newStorage`/`promotionalRateOffered`/`downPaymentPct` only under what-if
  (false unless the caller passes them) and never a supplier hold (`finance.ts` 1312-1358); request derives
  them from state (`finance-credit.ts` 267-283). A storage what-if says unavailable while request approves on
  the opening farm (has `grain_bin_hopper`); a supplier what-if can say available while request refuses
  `SUPPLIER_HOLD`.
- **Fix:** one shared state-derived prerequisite builder; map availability reasons to the true enabling tool.
- **Regression (positive):** status availability equals request refusal for every product on the same state.
- **Regression (negative):** what-if overrides never change recorded fields.

### LM-09 - Several lot outlets skip the lien sale guard

- **Stage:** 5 (Covenants). **Evidence class:** source-verified.
- **Evidence:** no `lienSaleGuard` in `sell_product` (`tools/livestock/registry-livestock-sales.ts` 476+),
  `donate` (`tools/registry/community.ts`), or finished-good/graded-lot disposal
  (`value-added-processing.ts#disposeExpiredFinishedGood`, `postharvest.ts#disposeExpiredGradedLot`).
  `record_warehouse_receipt` accepts any lot (`lender.ts` 178-198) and `pledge_collateral` resolves any lot
  (706-741). `lat.md` finance.md claims livestock-product and donation parity.
- **Fix:** route every lot-consuming outlet through `lienSaleStatusForLot`; restrict warehouse receipts to
  stored grain.
- **Regression (positive):** selling a pledged lot without release returns `SALE_REQUIRES_LIEN_RELEASE`.
- **Regression (negative):** an unpledged lot sells normally.

### LM-10 - Bankruptcy is classified as `round_budget` and excluded from ranking

- **Stage:** 7 (Solvency). **Evidence class:** source-verified path analysis (not probed).
- **Evidence:** see Stage 7. `providers/session.ts` 1331-1372 returns `round_budget`; `attempt.ts` 620-660
  sets failureClass from the raw day outcome; `rankability.ts` 71-75 excludes any failure class although
  `RANKABLE_OUTCOMES` includes `bankrupt`.
- **Fix:** detect a bankrupt terminal state in the attempt loop and record `bankrupt` with a null failure
  class.
- **Regression (positive):** a forced `loan_default` run manifests as `bankrupt`, rankable.
- **Regression (negative):** a non-bankrupt round-budget stop stays `round_budget`.

### LM-11 - Term-loan default is terminal, unnotified and unrecoverable

- **Stage:** 4 (Servicing). **Evidence class:** source-verified.
- **Evidence:** `serviceDueTermLoans` (finance.ts 641-732) sets `defaultedLoanId` with no notice;
  `bankruptcyReason` (scoring.ts 1788-1791) returns `loan_default`; `invoke-guards.ts` 17-23 blocks
  `repay_term_loan` afterwards, making the `clearedDefault` branch (finance.ts 886-916) unreachable.
- **Fix:** emit a high-severity notice with the insolvency tool at default time, and either permit a funded
  cure or document the terminal rule in the tool description.
- **Regression (positive):** an uncoverable balloon emits one notice and `reason: loan_default`.
- **Regression (negative):** a coverable balloon emits none.

### LM-12 - Maintenance/upkeep notices carry no enabling tool

- **Stage:** 6 (Alerts). **Evidence class:** source-verified.
- **Evidence:** `MAINTENANCE_DEFERRED` (`machinery-system.ts` 2734-2745) and `UPKEEP_DEBT_ACCRUAL`
  (`upkeep.ts` 418-431) are absent from `NOTICE_TOOL_BY_CODE` (`observe-alerts.ts` 4406-4532) and carry no
  field of their own.
- **Fix:** map them to `repair_machine`/`get_upkeep` and `complete_upkeep`.
- **Regression (positive):** each notice carries a resolving enabling tool.
- **Regression (negative):** unmappable notices stay unmapped rather than pointing at a phantom.

### LM-13 - Pledged grain is counted in both the borrowing base and the draw headroom

- **Stage:** 3 (Borrowing). **Evidence class:** source-verified arithmetic.
- **Evidence:** `eligibleCollateralFromState` counts receipted lots (lender.ts 237-311); headroom adds 60%
  of the same pledged value (credit.ts 962-1011; finance.ts 388-432). A 1,000,000c pledged lot inside a
  2,000,000c base yields a 2,600,000c ceiling - a 120% advance on that lot.
- **Fix:** exclude pledged collateral from the base before adding headroom, or add headroom only beyond the
  tier cap.
- **Regression (positive):** base-derived limit plus headroom never exceeds 60% of eligible collateral.
- **Regression (negative):** unpledged grain still raises the base.

## Low

### LM-06b - Unpaid premium rows vanish from the wall after the due day
`obligations-night.ts` 183-218 skips premiums once past their due/renewal day even if unpaid. Fix: keep the row
while unbilled/unpaid and flag overdue. Positive: an unpaid premium remains on the wall. Negative: a paid
premium is removed once.

### LM-11b - Emergency-micro response reports a crop day for an absolute-day charge
`finance.ts` 611 returns `chargedThroughDay: state.clock.day` while 799 stores an absolute day and
`credit.ts` 157-170 reads it absolutely. Fix: publish year and day from one coordinate. Positive: a day-360 draw
reports the next charge consistently. Negative: a same-period retry is not charged twice.

### LM-14 - `borrow_operating_line` advertises `amount` but reads only `amountCents`
`finance.ts` 378 reads only `amountCents`, while `REQUIRED_TOOL_ARGS` (registry.ts 578) and the exported schema
admit `amount`. Fix: read both or alias them. Positive: `{amount: 100000}` draws. Negative: a negative amount is
refused.

### LM-15 - Read tools drop handler arguments
`get_profit_levers` loses `focus`; `get_nav_breakdown` loses `section` (`READ_ARG_ALLOWLIST`, registry.ts
304-328, 345-389). Fix: extend the allowlist/recorded surface. Positive: `focus` filters. Negative: an unknown
section does not throw.

### LM-16 - `get_credit_status` lag quote can differ from the scheduled lag
`finance.ts` 1399-1409/1477-1489 use `creditProcessingLagDays`, while an A-rated request uses a 3-day lag
(`credit.ts` 475-483). Fix: derive the quote from `creditDecision`. Positive: quote equals the scheduled
disbursement for every pair. Negative: a C rating keeps the base lag.

### LM-17 - Deadline surface gaps and two wrong hints
Line/covenant deadlines gated on term loans (`finance.ts` 273-280); insurance deadlines missing from the
obligation tool; `lender:review` names `file_report` (`observe-alerts.ts` 1066-1071); `SALE_REQUIRES_LIEN_RELEASE`
maps to `release_lien` before payoff. Fix: gate on operating-line debt, add insurance deadlines, correct the
hints. Positive: an operating-line-only farm sees the day-275 deadline. Negative: a paid line does not.

### LM-18 - Property-tax installment posts in full despite a shortfall
`property-tax.ts` 119-155 computes the shortfall yet credits cash for the full installment, unlike
`leaseRentNight` (obligations-night.ts 458-497). Fix: pay covered cents and book the remainder as a payable.
Positive: a partial payment books the liability and stays on the wall. Negative: a funded installment posts
once.

### LM-19 - Collateral-sale covenant marker has no writer
Only readers exist (`lender.ts` 1062-1065, 807-815; `finance.ts` 444-448); `sell_structure` and the machinery
auction refuse pledged sales without stamping it (`structures.ts` 230-244, `machinery-auction.ts` 192-207),
contrary to `lat.md` tool-plumbing.md. Fix: stamp on refusal or remove the dead covenant input. Positive: a
refused pledged sale appears as a breach. Negative: an unpledged sale stamps nothing.

### LM-20 - `get_insolvency_status` publishes a payout while solvent
`finance.ts` 1785-1819 always returns `payoutCents`; the description promises neutrality while solvent. Fix:
zero it or nest it under `hypothetical` while `reason === null`. Positive: a solvent farm reports no payout.
Negative: a bankrupt farm still reports the forced payout.

### LM-21 - Operating-line repayment silently clamps and returns `OK`
`finance.ts` 320-334 caps at cash, and the tool 494-523 returns `OK`. Fix: return `PARTIAL_FILL` or
`INSUFFICIENT_FUNDS` with the shortfall when underpaid. Positive: a short repayment reports the shortfall.
Negative: a funded repayment stays `OK`.

### LM-22 - `pledge_collateral` advertises livestock but rejects it
Description at `finance-credit.ts` 785-786 says grain/equipment/livestock; `resolveCollateralValueCents`
(lender.ts 706-741) has no livestock branch. Fix: resolve herd value or narrow the description. Positive: a
herd id either pledges or is no longer advertised. Negative: an unknown id still returns `UNKNOWN_COLLATERAL`.

### LM-23 - Unconsented draw records a covenant marker without saying so
`finance.ts` 435-468 returns `OK` with `consentGranted: false` but no marker field; the marker surfaces only
through `get_lender_status`. Fix: add `covenantMarkerRecorded` and its enabling tool to the payload. Positive: a
draw without consent reports the marker. Negative: a consented draw reports none.

### LM-24 - Payable-wall alert is not severity-protected
It is `high` (`observe-views.ts` 5313-5319), ranked behind every critical alert; the 25-alert trim
(`providers/prompt.ts` 701-746) can drop it silently when no floor truncation follows. Fix: reserve a slot or
promote it to critical when the shortfall is large. Positive: 30 critical alerts still carry the cash warning or
an explicit dropped marker. Negative: a solvent day adds nothing.

---

## Reconciliation with prior leads

| Prior lead | Current status | Current finding |
| --- | --- | --- |
| V34-01 `get_credit_status` caller overrides gated | Substantially fixed in source (`finance.ts` 1342-1375) | LM-08 (different prerequisite divergence remains) |
| V34-02 `get_lender_status` what-if shape differs | Still open, and worse: unreachable through the exported schema | LM-05 |
| V34-03 payables-only projection disclosed but incomplete | Still open as disclosed incompleteness | LM-06, LM-06b |
