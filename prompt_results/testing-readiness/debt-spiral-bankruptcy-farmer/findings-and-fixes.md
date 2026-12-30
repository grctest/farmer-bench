# Findings and fixes

Ranked by severity for `prompts/testing_prompts/03-debt-spiral-bankruptcy-farmer.md`, based on fixed-seed probes on 2026-12-28 (see [verification.md](verification.md)).

## F1 — High — The commercial denial screen is advisory only

**Evidence (runtime-probed):** with `debtToAsset: 0.85`, `commercialDenialReason(...) → debt_to_asset_above_0_70`, a `request_credit({ product: 'equipment_term', amountCents: 500000 })` still returned `code: OK` with `commercialScreen: 'debt_to_asset_above_0_70'`. `get_credit_status` likewise reported `approved: true` beside the non-null screen.

**Cause:** `src/farmbench/engine/credit.ts#creditDecision` only reads `prerequisites.commercialDenialScreen` inside the `product === 'government_direct'` branch. `src/farmbench/tools/registry/finance-credit.ts` (`request_credit`) computes `screen` but only uses it to populate `fallbackProduct`; it never treats a non-null screen as a denial for commercial products. Intent in `lat.md/finance.md` (Credit and debt) says the lender screen applies `commercialDenialReason` before offering the FSA fallback.

**Fix:**
- In `src/farmbench/engine/credit.ts#creditDecision`, before the generic approval return, add:
  - if `prerequisites.commercialDenialScreen != null` for commercial products (`equipment_term`, `dealer_financing`, `supplier_credit`, `storage_facility`, `government_guaranteed`), return `{ approved: false, reason: 'COMMERCIAL_DENIAL: ' + screen, lagDays }`.
- Keep the existing denial-marker write in `request_credit` (`COMMERCIAL_DENIAL_PREFIX`) so the refusal unlocks `government_direct` on the next call, and ensure `enablingTool` points at `request_credit` / `file_lender_package` as appropriate.
- Mirror the same decision in `src/farmbench/tools/registry/finance.ts` (`get_credit_status`) so the readout cannot show `approved: true` with a denial screen.

## F2 — Medium — Underwriting debt-to-asset ignores term-loan debt

**Evidence (source-verified + runtime-probed):** `request_credit` (`src/farmbench/tools/registry/finance-credit.ts`) and `get_credit_status` (`src/farmbench/tools/registry/finance.ts`) compute:

- `debtToAsset = state.finance.debtCents / navCents`
- `workingCapitalRatio = cashCents / max(1, debtCents)`
- `dscr = cashCents / navCents`

`state.finance.debtCents` is the operating line only; `state.finance.termLoans` (equipment, government, emergency micro, machinery) and `accrued_interest` are excluded, and the DSCR proxy is not debt-service coverage. A farm with large term debt can report near-zero debt-to-asset.

**Fix:**
- Extract one helper (e.g. `underwritingInputsFromState` in `src/farmbench/engine/calibrated-finance.ts` or reuse `covenantInputsFromState` from `src/farmbench/engine/lender.ts`) that totals `state.finance.debtCents + sum(termLoans.balanceCents) + accountBalanceCents(ledger, 'accrued_interest')`.
- Use that total for `debtToAsset`, `currentLiabilitiesCents`, and a DSCR based on scheduled debt service rather than `cash / nav`.
- Call it from both `request_credit` and `get_credit_status` so the screen and readout stay on one authority.

## F3 — Medium — Term-loan servicing auto-draw bypasses the persisted lender limit

**Evidence (runtime-probed):** with `lender_line_limit:0:cents = 800,000`, `operatingLineCents = 1,000,000`, a 900,000c term loan due and cash 0, `serviceDueTermLoans` drew 900,000c from the operating line, leaving `debtCents = 900,000` — above the persisted 800,000c package ceiling.

**Cause:** `src/farmbench/engine/finance.ts#serviceDueTermLoans` uses `availableCreditCents = max(0, operatingLineCents - debtCents)` and calls `borrowOperatingLine`, which only checks `operatingLineCents + collateral headroom`. It never reads `lenderLineLimitCents(funds, yearIndex)` or pledged-collateral headroom. `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight` and the `borrow_operating_line` handler both honour those caps.

**Fix:**
- In `serviceDueTermLoans`, clamp the auto-draw the same way `interestAccrualNight` does:
  - `persistedCap = lenderLineLimitCents(funds, yearIndex) ?? operatingLineCents`
  - `headroom = pledgedCollateralHeadroomCents(deriveCollateralFunds(state), applications)`
  - `availableCreditCents = max(0, min(operatingLineCents, persistedCap + headroom) - debtCents)`.
- If the cap is short, leave the shortfall to the default path rather than over-drawing.
- Add a regression test with a persisted `lender_line_limit:*:cents` below the tier cap.

## F4 — Medium — Uncured covenant default has no enforcement

**Evidence (runtime-probed):** after `checkLenderCovenants` records `covenant_default:0` at day 314 (with `COVENANT_DEFAULT` notice, rating `C`, reputation hit), `bankruptcyReason` remained `null` and `borrow_operating_line` still returned `OK`; the operating line stayed at 3,000,000c. `lat.md/finance.md` (Lender covenants and collateral) describes the line as defaulting once the cure window passes.

**Fix:**
- In `src/farmbench/engine/lender.ts#checkLenderCovenants` (the `COVENANT_DEFAULT_PREFIX` branch), freeze the line to current debt as `rolloverOperatingLine` does (`operatingLineCents = min(operatingLineCents, debtCents)`) and record a marker the draw gate reads.
- In `src/farmbench/tools/registry/finance.ts` (`borrow_operating_line` handler) and `src/farmbench/engine/finance.ts#borrowOperatingLine`, refuse draws while a current-year `covenant_default` marker exists, with a clear code (e.g. `COVENANT_DEFAULT`) and `enablingTool: 'get_lender_status'`.
- Decide explicitly whether an uncured covenant default should feed `bankruptcyReason`; if yes, add a documented reason after `payment_failure_cascade`/before `insolvent` and update `lat.md/finance.md` and `lat.md/scoring.md`. If no, document the freeze-only consequence.

## F5 — Low — `project_cash_flow` overstates available credit

**Evidence (source-verified):** `src/farmbench/tools/registry/finance.ts` (`project_cash_flow`) computes `availableCreditCents = max(0, operatingLineCents - debtCents)`, ignoring `lenderLineLimitCents` (incomplete-package 80% haircut) and pledged-collateral headroom. A shortfall can therefore be reported as `coveredByLineCredit: true` when the filed line cap would not cover it.

**Fix:** derive the same draw ceiling as the `borrow_operating_line` handler in `src/farmbench/tools/registry/finance.ts`: `min(operatingLineCents, persistedLimit ?? operatingLineCents) + pledgedCollateralHeadroomCents(...) - debtCents`.

## F6 — Low — Overdraft distress threshold is coupled to the -200,000c counter

**Evidence (runtime-probed + source-verified):** `src/farmbench/engine/credit.ts#applyOverdraftDistress` fires when `cashCents < 0 && debtCents >= operatingLineCents && negativeCashDays >= OVERDRAFT_DISTRESS_DAYS (3)`. In `src/farmbench/engine/finance/lending-night.ts#covenantsNight`, `negativeCashDays` is incremented only when `cashCents < -200_000`. A farm persistently overdrawn at the line between -1c and -199,999c never accumulates the counter and never receives the distress fee.

**Fix:** either increment a dedicated `overdraftDays` counter whenever `cashCents < 0` (keep `negativeCashDays` for the `persistent_negative_cash` threshold), or change `applyOverdraftDistress` to accept and read that new counter. Update `emergencyMicroCreditObservation` to publish both if useful.

## Verified as correct (no finding)

- Credit underwriting reasons: FSA fallback product selection, `COMMERCIAL_DENIAL_REQUIRED` / `NO_COMMERCIAL_DENIAL` / `FILING_REQUIRED`, rating-B gate, storage/new-storage gate, supplier credit hold, D-rated no-new-credit.
- Emergency micro cap `EMERGENCY_MICRO_LOAN_CAP_CENTS = 500,000c`, 8% per 10-day period (292% annual equivalent), once-per-period accrual, second-draw refusal, distress gating.
- `applyOverdraftDistress` posts the 10,000c fee and rating downgrade once per crop year.
- Covenant thresholds, day-306 check, 25,000c per-breach waiver fee, +1 spread step-up, cure deadline day 313, default day 314, idempotent same-night waiver.
- Lien sale guard chain: `pay_off_lien` → `release_lien` signals and block code `SALE_REQUIRES_LIEN_RELEASE`; release clears the guard.
- Night composer order and last-pass covenant finalization; no double-posting of penalties inside one Night tick.
- `bankruptcyReason` thresholds and precedence; forced-liquidation basis in `scoreFarmRun` and `snapshot`; dispatcher `BANKRUPT` gate keeps read-only tools available.
- `liquidationPriority` (cash 1 → equipment 2 → land 3 → livestock 4 → inventory 5, unknown 99), non-negative `debtDischarge`, and `terminalSettlementPayout` discharge/remaining-debt fields.
- Recovery: clearing `insolventDays` clears the gate; `repayTermLoan` clears `defaultedLoanId` at the engine level. Once the dispatcher reports `loan_default`, mutations (including repayment) are intentionally blocked (`BANKRUPT`).
