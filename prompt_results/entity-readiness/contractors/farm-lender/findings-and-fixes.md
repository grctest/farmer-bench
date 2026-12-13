# Farm lender - findings and fixes

Severity: Critical / High / Medium / Low. Every finding is source-verified; none is runtime-probed. Fixes are proposals only - this audit did not modify source.

## LENDER-01 (High) - Covenant and consent markers are permanent and not year-scoped

Evidence:
- `src/farmbench/engine/credit.ts#withCovenantMarker` appends `new_debt_without_consent` / `collateral_sold_without_consent` and never removes them.
- `src/farmbench/engine/lender.ts#covenantInputsFromState:1050,1054` reads those markers with `applications.includes(...)`.
- `src/farmbench/engine/lender.ts#checkLenderCovenants` only filters `COVENANT_BREACH_PREFIX` entries; it re-evaluates the permanent markers every Night from day 306.
- `src/farmbench/tools/registry/finance.ts:426` grants `lender_consent:new_debt` once, then `consented = nextApplications.includes(consentKey)` stays true forever, so later draws never re-add the marker even if conditions regress.

Impact: one unconsented draw or one collateral sale permanently breaches two covenants in every later year. The farm pays the waiver fee again (new year waiver key) and can never reach a clean covenant record, which also blocks rollover at day 275.

Fix:
- In `checkLenderCovenants`, scope the marker read to the current year (e.g. `new_debt_without_consent:<year>` written by `withCovenantMarker`), or clear the markers on day 1 together with the capex reset already in `src/farmbench/engine/finance/lending-night.ts#covenantsNight:159-167`.
- In `borrow_operating_line`, persist consent per draw (or per year) instead of a permanent marker, and re-evaluate `publishedConditionsMet` at each draw.

Regression scenarios:
- Positive: borrow without consent in year 1, cure nothing, cross into year 2 -> the `no_new_debt` covenant no longer breaches in year 2 unless a new unconsented draw occurs.
- Negative: borrow without consent -> day-306 check still breaches and charges the waiver fee in the same year.

## LENDER-02 (High) - Pledged receipted grain is double-counted in the draw ceiling

Evidence:
- `src/farmbench/engine/lender.ts#eligibleCollateralFromState:237-243` counts every warehouse-receipted lot in the borrowing base.
- `src/farmbench/tools/registry/finance-credit.ts:827-854` pledges the same lot and stores `collateral_value:<id>`; `src/farmbench/engine/credit.ts#pledgedCollateralHeadroomCents` turns it into extra headroom.
- `src/farmbench/tools/registry/finance.ts:400-401` adds `collateralHeadroomCents` on top of the persisted package limit (which was itself computed from the borrowing base).

Impact: the same collateral supports roughly twice the advance (base + headroom), so a farm can draw beyond the documented 60% advance rate. This is over-extension, not ledger money minting, but it defeats the collateral authority.

Fix: in `borrow_operating_line` (or `pledgedCollateralHeadroomCents`), exclude collateral ids already counted in `borrowingBaseFromState`'s eligible categories, or compute one combined borrowing base from eligible collateral plus pledged non-base assets. Add a test where a receipted lot is both in the base and pledged and the ceiling does not grow twice.

Regression scenarios:
- Positive: receipt a lot, pledge it, file a package -> draw ceiling equals `min(tierCap, base) * packagePct + 0` for that lot.
- Negative: pledge a machine (not in the base) -> headroom increases by 60% of resale value as intended.

## LENDER-03 (High) - Lien release is not bound to the secured debt

Evidence:
- `src/farmbench/tools/registry/finance-credit.ts:795-796` accepts `loanId` but only writes it into a notice message (`:873`); nothing persists the pledge-to-loan binding.
- `src/farmbench/tools/registry/finance-credit.ts:1039-1043` computes the payoff from `accountBalanceCents(state.ledger, 'operating_loan')` only; term-loan principal is excluded deliberately.
- `:1044-1061` records a payoff artifact with `payoffCents: 0` when there is no operating-loan principal, which `release_lien` (`:927-937`) accepts.

Impact: a pledge made against a term loan (or any non-operating debt) can be released for free whenever the operating line is at zero, leaving the term loan unsecured. The collateral gate then no longer protects the lender.

Fix: persist the loan id with the pledge (e.g. `collateral_pledge:<id>:<loanId>` or a funds key), and make `pay_off_lien`/`release_lien` verify that the bound loan balance is zero (or that the lender recorded a release). Reject a release when any loan remains outstanding against that collateral.

Regression scenarios:
- Positive: pledge a machine against a term loan with a balance -> `release_lien` returns `PAYOFF_REQUIRED`.
- Negative: pledge grain against the operating line, repay it in full -> payoff artifact and release succeed.

## LENDER-04 (Medium) - A refused rollover freezes the line with no recovery path

Evidence:
- `src/farmbench/engine/lender.ts#rolloverOperatingLine:1236-1245` sets `finance.operatingLineCents = min(line, debt)` and appends `line_frozen:<year>`.
- No writer anywhere restores `operatingLineCents` (grep across `src/farmbench/engine` shows only reads and this write).

Impact: even after the debt is repaid and the next package is complete, the line stays at the frozen value for the rest of the run, so the credit relationship cannot recover. The agent is told to "repay from sales" but never told how to re-open the line.

Fix: on a complete package filed in a review window (or on full repayment), restore `operatingLineCents` to the product cap and clear the freeze marker, with a notice. Alternatively expose an explicit re-application tool.

Regression scenarios:
- Positive: fail the day-275 rollover, repay debt, file a complete package next year -> line is restored and a draw succeeds.
- Negative: fail the rollover and do nothing -> line stays frozen and draws above it are refused.

## LENDER-05 (Medium) - Standing bands barely differentiate terms; a D rating reads STABLE

Evidence:
- `src/farmbench/engine/lender.ts#LENDER_BAND_TERMS:361-371` gives STRONG/STABLE/WATCH identical `{limitPct:1, spreadPts:0}`; only RESTRICTED differs.
- `lenderStandingBand:1272-1275` returns `STABLE` for a `D` rating because only `A`/`B` map to STRONG.

Impact: `get_lender_status` advertises four bands but three price identically, and a farm that the underwriting path treats as `NO_NEW_CREDIT` (D) is shown a normal STABLE band. The band is honest about breaches/package but not about rating risk.

Fix: give WATCH and STABLE distinct terms (or document that only RESTRICTED is priced), and map `D` to `RESTRICTED` in `lenderStandingBand`.

Regression scenarios:
- Positive: rating D, complete package, no breaches -> band RESTRICTED and terms tightened.
- Negative: rating A, complete package, no breaches -> STRONG with base terms.

## LENDER-06 (Medium) - Draw path does not re-check open covenant breaches

Evidence: `src/farmbench/tools/registry/finance.ts#borrow_operating_line` checks the persisted limit and headroom, then borrows; `openCovenantBreaches` is consulted only for the optional `consent:true` grant (`:425-431`), not for the draw itself.

Impact: a farm with an open breach (or a defaulted loan) can keep drawing up to the line limit, compounding exposure the covenant was meant to restrain.

Fix: refuse a new draw (or require `consent:true` plus a waiver) when `openCovenantBreaches(...) > 0` or `defaultedLoanId` is set; return a specific code and the enabling tool.

Regression scenarios:
- Positive: open breach -> draw returns a refusal with `enablingTool: 'get_lender_status'`.
- Negative: no breach -> draw succeeds within the limit.

## LENDER-07 (Low) - `record_returned_payment` is repeatable

Evidence: `src/farmbench/tools/registry/finance-credit.ts:1131-1201` posts `RETURNED_PAYMENT_FEE_CENTS` on every call; only the notice id is deduplicated. The hold key is deduplicated, the fee is not.

Impact: a caller can drain cash by repeating a penalty that is meant to be an event, and the rating is rewritten each time.

Fix: add a once-key (e.g. per day/supplier) or make the handler idempotent when the same hold is already on record.

Regression scenarios:
- Positive: call twice for the same supplier on the same day -> one fee posted.
- Negative: a genuinely new returned payment on a later day -> a new fee posts.

## LENDER-08 (Low) - No lender/credit-specific state invariant

Evidence: `src/farmbench/engine/state/invariants.ts` has ledger and general checks but no assertion that a lien release implies a payoff, that pledged ids resolve, or that a breach marker has a matching year. The generic ledger invariants still cover every posting.

Impact: the class of errors in LENDER-01/03 would only be caught by tests, not by `assertStateInvariants`.

Fix: add invariants - every `lien_release:<id>` has a `lender_payoff:<id>` and a pledge; every `collateral_pledge:<id>` resolves to a live asset; every breach marker starts with the current year prefix.

Regression scenarios:
- Positive: hand-crafted state with a release but no payoff fails the invariant.
- Negative: a normal release after payoff passes.

## LENDER-09 (Low) - Stale catalog documentation

Evidence: `lat.md/catalog.md` says `get_lender_status` reports `namedCatalogProvider: null`; the catalog now has named lenders and the tool returns the primary one when the catalog is in context (`src/farmbench/tools/registry/finance.ts:1386`, `:1467-1482`). The identity is still display-only and terms remain code-driven.

Impact: documentation drift; an agent reading lat.md would believe there is no named counterparty.

Fix: update the section to state that identity is catalog-provided (estimate/low confidence) and terms are code-driven.
