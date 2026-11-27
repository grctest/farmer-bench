# Findings and fixes — farm lender

Ranking: **Critical** = core-loop blocker, state corruption, harness crash or money mint. **High** = advertised capability dead, materially misleading, economically exploitable or major compliance gap. **Medium** = partial mechanic, hidden state or material agent friction. **Low** = localized schema/document/helper drift. All claims are SV (source-verified) unless marked SV-arith or CA; no runtime probe was performed.

## Critical

### FL-01 — `record_credit_denial` faults the harness on every call

- **Evidence:** `tools/registry/finance-credit.ts:491-521` returns `code: 'ADVISORY_ONLY'` (line 514). `TOOL_RESULT_CODES` (`tools/tool-codes.ts:138-494`) has no `ADVISORY_ONLY`, so `isKnownToolCode` is false and `runner/dispatcher.ts:1408-1421` pushes a harness error and returns `HARNESS_ERROR`. The mutated state (the `unverified_denial_claim:` marker) is still committed at `dispatcher.ts:1439-1459`, so the call both mutates and reports failure. The advertised "provenance-only denial" capability is dead and every use records a harness fault.
- **Fix:** In `tools/tool-codes.ts`, add `'ADVISORY_ONLY'` to `TOOL_RESULT_CODES` and to `DOMAIN_REJECTION_CODES` so `toolStatusForCode` reports `rejected` (not `error`); keep the emitted code unchanged for wire stability.
- **Positive regression:** Call `record_credit_denial` with a valid `product`; expect `ok:false`, `code: ADVISORY_ONLY`, `status: rejected`, no harness fault, and the unverified marker persisted.
- **Negative regression:** Call with an empty `product`; expect `VALIDATION_ERROR` and no marker. Assert no call ever yields `HARNESS_ERROR` or `harness: true`.

### FL-02 — `pay_off_lien` desynchronises debt from ledger liabilities and NAV

- **Evidence:** `tools/registry/finance-credit.ts:758-788` posts a `operating_loan` debit of the entire `state.finance.debtCents` and sets `finance.debtCents = 0`. `engine/finance.ts:321-365` raises `debtCents` on accrued interest but credits the `accrued_interest` account, not `operating_loan`; `issueTermLoan` (`finance.ts:367-419`) adds `term_loan` liabilities without touching `debtCents`. `engine/state/invariants.ts:696-711` only ties ledger cash to `finance.cashCents` and ledger `term_loan` to `termLoans`; nothing ties `debtCents` to `operating_loan`/`accrued_interest`. `engine/scoring.ts:501-505` subtracts `debtCents + termLoans`, so the still-open `accrued_interest` liability disappears from NAV.
- **Fix:** In `tools/registry/finance-credit.ts#pay_off_lien`, compute the payoff as `accountBalanceCents(state.ledger, 'operating_loan')`, post against that account, and set `debtCents` via `engine/finance.ts#syncDebt` to the reconciled residual (`debtCents - payoffCents`), leaving accrued interest and term loans intact. Add a cross-check in `engine/state/invariants.ts#assertLedger` that `finance.debtCents` equals the sum of `operating_loan` and `accrued_interest` balances.
- **Positive regression:** With only operating principal outstanding, payoff zeroes the `operating_loan` balance, `debtCents` and cash consistently; invariant and NAV unchanged except for the payment.
- **Negative regression:** After an interest accrual with a live term loan, payoff must not zero `accrued_interest` or `term_loan`, and `assertStateInvariants` must still hold at the next `runTick`.

## High

### FL-03 — The 80% limit, +1 pt package spread and day 1–30 window are display-only

- **Evidence:** `engine/lender.ts:29-33,213-233` define the haircut/spread; `operatingLineLimit` is called only by `tools/registry/finance.ts:948-952` inside the read-only `get_lender_status`. `lenderReviewWindowOpen` (`lender.ts:97-105`) is called only at `finance.ts:984`. `file_lender_package` (`finance-credit.ts:443-479`) has no day argument, and `borrowOperatingLine` (`finance.ts:230-268`) reads `operatingLineCents + pledged headroom`, never the computed `lineLimit`.
- **Fix:** Have `file_lender_package` record a year/day-stamped filing key and have `engine/lender.ts#operatingLineLimit` feed a persisted `finance.operatingLineCents`/funds key (or a draw gate in `engine/finance.ts#borrowOperatingLine`), with the day-30 predicate applied at filing.
- **Positive regression:** An incomplete package filed after day 30 yields a 20% lower draw ceiling and +1 pt rate on the next Night; a complete in-window filing yields full terms.
- **Negative regression:** A caller passing `day:1` on day 200 or a forged `filedDocuments` array to the *mutation* path cannot obtain full terms; `get_lender_status whatIf` remains display-only.

### FL-04 — No-filing path bypasses covenant checking and rollover refusal

- **Evidence:** `engine/lender.ts:694-696` returns state unchanged from `checkLenderCovenants` when no `lender_doc:` key exists; `lender.ts:818` does the same in `rolloverOperatingLine`. `operatingLineRollover` (`lender.ts:606-636`) would refuse an incomplete package, but is never reached with zero filings. Filing nothing is therefore strictly safer than filing a complete package.
- **Fix:** Remove the zero-filing early returns; treat `lenderPackageStatus([])` as an incomplete package, so breach checks and rollover refusal apply to every run.
- **Positive regression:** A run with no filing still pays the waiver fee on a day-306 breach and freezes the line at day 275.
- **Negative regression:** A complete in-window filing still rolls over cleanly with no breach markers.

### FL-05 — `UNKNOWN_COLLATERAL` and `PAYOFF_REQUIRED` are unregistered rejection codes

- **Evidence:** `tools/registry/finance-credit.ts:562` (`UNKNOWN_COLLATERAL`) and `:646` (`PAYOFF_REQUIRED`) are not in `tools/tool-codes.ts:138-494`; `runner/dispatcher.ts:1408-1421` converts both to `HARNESS_ERROR`. The two most important guard paths (unknown asset, payoff-before-release) are reported as harness crashes rather than specific refusals.
- **Fix:** Register both literals in `TOOL_RESULT_CODES` and `DOMAIN_REJECTION_CODES`; optionally map `UNKNOWN_COLLATERAL` to canonical `NOT_FOUND` via `LEGACY_TOOL_CODE_ALIASES` while keeping the wire code.
- **Positive regression:** `pledge_collateral` with an unknown id and `release_lien` before payoff return `rejected` with their specific codes and `harness: false`.
- **Negative regression:** A valid pledge/release still returns `OK` and writes exactly one marker; no code triggers a harness fault.

### FL-06 — Lien sale gate missing on `sell_structure` and `settle_specialty_contract`

- **Evidence:** `engine/lender.ts:562-592` implements `SALE_REQUIRES_LIEN_RELEASE`; 12 sale call sites use it, but `tools/registry/structures.ts:63-150` (`sell_structure`, which can sell a pledged structure resolved by `engine/lender.ts:483-485`) and `tools/registry/markets-specialty.ts:762-845` (`settle_specialty_contract`, which consumes a real inventory lot) do not. `engine/perennial-blocks.ts:536-538` shows the correct helper pattern.
- **Fix:** Call `lienSaleGuard(applications, structureId)` in `structures.ts#sell_structure` and `lienSaleGuard(applications, lotId)` in `markets-specialty.ts#settle_specialty_contract`, returning `SALE_REQUIRES_LIEN_RELEASE` with `pay_off_lien`/`release_lien` enabling tools; add the same `withCovenantMarker` used at other outlets.
- **Positive regression:** A pledged structure/lot cannot be sold until payoff + release; after release the sale settles once.
- **Negative regression:** An unpledged structure/lot sells normally (guard is a no-op), preserving baseline hashes for unpledged runs.

### FL-07 — Supplier holds clearable at will, including all holds

- **Evidence:** `tools/registry/finance-credit.ts:887-938` filters `SUPPLIER_HOLD_PREFIX` keys unconditionally; omitting `supplierId` clears every hold (`clearingAll`). The hold is created only by `record_returned_payment` (`:829-839`) and is the sole blocker of `supplier_credit` (`:213-223`), so its consequence is freely reversible with no cause or cost.
- **Fix:** Require a cause artifact (e.g. a `supplier_payment_reinstated:` marker posted by a paid reinstatement tool) in `clear_supplier_hold`, and refuse bulk clearing without explicit `all: true` plus cause; add specific `NO_HOLD`/`REINSTATEMENT_REQUIRED` handling.
- **Positive regression:** After a genuine reinstatement event, the hold clears and `supplier_credit` becomes available again.
- **Negative regression:** Immediately after `record_returned_payment`, a bare `clear_supplier_hold` returns `rejected` and the hold remains.

### FL-08 — `no_new_debt` consent marker has no writer

- **Evidence:** `tools/registry/finance.ts:167` reads `lender_consent:new_debt`; `borrow_operating_line` writes `new_debt_without_consent` otherwise (`:171`). No tool or engine helper writes the consent key (source-wide grep). Once a package is filed, any manual draw guarantees a day-306 breach, waiver fee and step-up with no way to avoid it.
- **Fix:** Add a `request_lender_consent` tool (or a `consent: true` path in `get_lender_status`-adjacent flow) that writes `lender_consent:new_debt` only on published conditions, and make `borrowOperatingLine` respect it.
- **Positive regression:** With consent on record, a manual draw does not add the `no_new_debt` marker and no waiver fee posts at day 306.
- **Negative regression:** Without consent, the marker is written and the covenant breach is evaluated exactly once per year.

### FL-09 — Four standing bands and the guarantee discount never move terms

- **Evidence:** `engine/lender.ts:849-865` computes STRONG/STABLE/WATCH/RESTRICTED from real state; the only path to it is `lenderReadoutExtras` → `tools/registry/finance.ts:960-990`. `interestAccrualNight` (`lending-night.ts:63-74`) uses rating + step-up, not band; `request_credit` uses rating and product caps, not band; `lender.ts:867-919` discount is used only for the guaranteed product's `rateBps` (`finance-credit.ts:290`).
- **Fix:** Feed `lenderStandingBand` into `engine/lender.ts#operatingLineLimit` and `engine/credit.ts#creditProductCapCents`/`creditRateBps` via a published band table, and persist the band-driven spread in the funds seam consumed by `interestAccrualNight`.
- **Positive regression:** A RESTRICTED band raises the rate or lowers the cap by the published band amount, visible in both status and the Night accrual.
- **Negative regression:** STRONG with a complete package and no breaches yields the published best terms; a cosmetic `whatIf` band never mutates state.

## Medium

### FL-10 — Breach markers and spread step-up never clear; rollover counts all years

- **Evidence:** `engine/lender.ts:699-706` clears only the current year's breach keys; `checkLenderCovenants` clears those and re-adds current breaches. `lender_spread_step_up_pts` is only incremented (`:750-753`); `lending-night.ts:137-147` resets only `capex_cents`. `rolloverOperatingLine` calls `openCovenantBreaches(applications)` with no year filter (`:822`), while `get_lender_status` filters by `clock.yearIndex` (`finance.ts:896-899`).
- **Fix:** Clear prior-year breach markers at the year boundary and reset/decrement the step-up on a verified cure in `lender.ts#checkLenderCovenants`; make `operatingLineRollover` year-scoped.
- **Positive regression:** A breach cured before day 306 in year 1 does not block rollover in year 2 and the step-up returns to zero.
- **Negative regression:** An uncured day-306 breach still produces the default marker and blocks the current year's rollover.

### FL-11 — Filed documents are not year-scoped

- **Evidence:** `engine/lender.ts:359` uses `lender_doc:<doc>` with no year; `lenderFiledDocuments` (`:385-393`) returns all of them. A single day-1 filing in year 0 makes every later year's package complete.
- **Fix:** Stamp keys with `yearIndex` (`lender_doc:<year>:<doc>`) in `finance-credit.ts#file_lender_package` and `lender.ts#lenderFiledDocuments`, keeping a backward-compatible read of legacy keys.
- **Positive regression:** Each crop year requires a fresh six-document package; year 2 with no filing is incomplete.
- **Negative regression:** Re-filing identical documents in the same year is idempotent and does not duplicate keys.

### FL-12 — Working-capital covenant is a cash-only proxy

- **Evidence:** `engine/lender.ts:658-661` sets `workingCapitalCents: state.finance.cashCents`; the published threshold is 500,000¢ (`:69-74`). The 1.2 current ratio and 0.6 D/NAV are computed from ledger balances, but the advertised working-capital covenant ignores receivables, inventory and payables already available in `covenantInputsFromState`.
- **Fix:** Derive `workingCapitalCents` as current assets minus current liabilities (reuse the values computed at `lender.ts:664-672`) and update the published threshold/proxy note in `lat.md/finance.md`.
- **Positive regression:** A farm with ample receivables but low cash no longer breaches `min_working_capital` when true working capital clears 500,000¢.
- **Negative regression:** A farm with negative true working capital breaches even if cash is temporarily positive.

## Low

### FL-13 — Closed schema drift on ignored guarantee arguments and untyped `documents`

- **Evidence:** `finance-credit.ts:147-162` tolerates `guaranteePct`, `primePct`, `cashFlowProjectionFiled`, etc., but the generated closed schema for `request_credit` (`input-schema-fallbacks.json`) omits `guaranteePct`/`guaranteedAmountCents`/`baseRateBps` (present only for `get_lender_status`), so sending them yields `VALIDATION_ERROR` instead of `ignoredArgs`. `documents` is admitted via `V3_HANDLER_ARG_KEYS` (`input-schema-fallbacks.ts:309`) but `toolArgSchema` returns `{}` for it (`:903-920`), so the array shape is not exported.
- **Fix:** Add the ignored keys to `request_credit` in `input-schema-fallbacks.json` and declare `documents: { type: 'array', items: { type: 'string', enum: LENDER_PACKAGE_DOCUMENTS } }` in `TYPED_TOOL_ARGS` (`input-schema-fallbacks.ts:762-901`).
- **Positive regression:** A caller sending the documented ignored guarantee args receives `OK` with `ignoredArgs` listing them; a typed `documents` array validates.
- **Negative regression:** An unknown document name is still filtered/rejected, and an array passed as a string still fails validation.

### FL-14 — Length-based scheduled ids and fee-marker reuse risk

- **Evidence:** `finance-credit.ts:295-296` builds `scheduledIdBase` from `state.scheduled.length + 1`; `settleDueCreditDisbursements` removes scheduled items (`engine/finance.ts:687-689`). `guarantee_fee_paid:<scheduledIdBase>` therefore depends on transient array length rather than a canonical sequence, contrary to the committed-artifact statement that canonical sequence IDs replaced length-based IDs (`lat.md/remediation-state.md:15`).
- **Fix:** Use `createId`/canonical sequence for `scheduledIdBase` in `finance-credit.ts#request_credit` and key the fee marker on that immutable id.
- **Positive regression:** Two credit requests that settle on different days never share an id or a fee marker; each guaranteed disbursement pays its fee once.
- **Negative regression:** An id already present in `state.scheduled` is never reused; duplicate-id invariant continues to hold.

### FL-15 — Stale `lienSaleGuard` doc comment and inert lender catalog stub

- **Evidence:** `engine/lender.ts:556-561` says "Nothing pledges collateral in the current catalogue, so the guard is a no-op until a pledge writer exists", but `pledge_collateral` (`finance-credit.ts:528-612`) is a live writer. `src/farmbench/catalog/data/realism/lenders.json:1-17` is a provisional two-rule stub with `confidence: low`; `catalog/realism.ts:9-24` loads every realism JSON, but no TS module reads a `lenders` domain, so no named provider identity exists.
- **Fix:** Update the `lienSaleGuard` comment to name the live pledge writer, and either load a named lender identity from a validated catalog into `FarmState` or add an explicit `standalone code-driven lender` notice to `lat.md/catalog.md` and `get_lender_status`.
- **Positive regression:** Documentation and status agree that pledges are active and the lender is code-driven without a named catalog identity.
- **Negative regression:** No behavioral change; catalog hash and golden artifacts remain valid if only comments/docs change.

## Counts

| Severity | Count | IDs |
|---|---|---|
| Critical | 2 | FL-01, FL-02 |
| High | 7 | FL-03, FL-04, FL-05, FL-06, FL-07, FL-08, FL-09 |
| Medium | 3 | FL-10, FL-11, FL-12 |
| Low | 3 | FL-13, FL-14, FL-15 |
