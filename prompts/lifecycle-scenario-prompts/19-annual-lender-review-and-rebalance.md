# Prompt: The annual-lender-review and rebalance farmer

You are auditing FarmBench for agentic readiness under **one narrow multi-week lifecycle: around year-end the farmer compiles the lender package, tests covenants and borrowing base, renews or rebalances the operating line, and handles a covenant breach or credit denial**. The purpose is to find out whether the annual lender review works end-to-end through the public tool surface — not whether the farm is profitable. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/finance.md#Credit and debt` — credit products, ratings, draws and terms.
- `lat.md/finance.md#Lender covenants and collateral` — covenants, borrowing base, liens and remedies.
- `lat.md/finance-night.md#Lending and covenants` — how the review and breach mechanics settle.
- `lat.md/land-water.md#Parcels and ownership` — parcels and mortgages in the balance sheet.
- `lat.md/finance.md#Obligations, tax, and bankruptcy` — what a default or denial triggers.

From these documents first, understand what the annual lender review package contains, which ratios and collateral are measured, and what happens on a breach or denial.

## 2. Adopt the persona

Adopt the perspective of an AI agent farmer approaching the annual lender review. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Complete a full year's operations, then assemble the lender package, check the covenant results and borrowing base, request a line renewal, pledge/release collateral, and take one deliberate covenant breach or denial through its consequence. Record every figure the lender sees.

## 3. Trace the multi-week operational loop

Walk each stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real credit/collateral/review effect, not a notice-only result):

1. **Orientation** — do `get_credit_status`, `get_lender_status` and observations expose the review window, current debt, covenants, collateral and next tool?
2. **Review window** — is the review window governed by the documented day, and does filing outside it fail rather than silently succeed?
3. **Package contents** — does `file_lender_package` read real financials, balance sheet, collateral and acreage from state rather than caller-supplied figures?
4. **Covenants** — do `covenantResults` / `covenantBreached` compute real ratios and report each breached covenant with its remedy?
5. **Borrowing base** — does `borrowingBaseFromState` price eligible collateral at the advance rate, and does a warehouse receipt/pledged lot count once?
6. **Line renewal/reprice** — does a renewal or rollover depend on the current rating/review rather than unconditional extension?
7. **Pledge and lien** — do `pledge_collateral`, `pay_off_lien`, `release_lien` and `record_lien_release` update collateral and the sale guards correctly?
8. **Breach consequence** — does a breach trigger the documented remedy (rate rise, freeze, demand) and is it visible in the status and ledger?
9. **Credit denial** — does a denial block the requested credit, post `record_credit_denial`, and change the rating/standing?
10. **Evidence** — does a fixed-seed annual review show the package, ratios, collateral and renewal/breach outcome reconciling, or is the review cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether the review helpers are wired and read the same state the ledger keeps. Specifically verify:

- `src/farmbench/engine/lender.ts#lenderPackageStatus`, `#lenderReviewWindowOpen`, `#borrowingBaseFromState`, `#eligibleCollateralCents`, `#collateralAdvanceCents`, `#covenantBreached`, `#covenantResults`, `#covenantRemedy`, `#lenderFiledDocuments`
- `src/farmbench/engine/credit.ts#creditDecision`, `#creditRatingFromApplications`, `#pledgedCollateralHeadroomCents`, `#creditProductAvailable`
- `src/farmbench/engine/covenant-markers.ts#hasCovenantMarker`, `#withCovenantMarker`
- `src/farmbench/tools/registry/finance-credit.ts` — `request_credit`, `file_lender_package`, `record_credit_denial`, `release_lien`, `pay_off_lien`
- `src/farmbench/tools/registry/finance.ts` — `get_credit_status`, `get_lender_status`, `repay_term_loan`, `refinance_loan`
- Confirm a caller cannot set covenant results, borrowing base or lien status; the review uses persisted figures.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.

## 5. Scope guardrails

Keep scope focused on the annual lender review, covenants, collateral and credit consequences. Do not audit unrelated farm economics beyond what the review measures. Do not weaken a covenant or lien guard; report the gap instead. Expected refusals (denied credit, breach remedy) are successful outcomes; a silent renewal is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/lifecycle-scenarios/annual-lender-review-and-rebalance/` under `prompt_results/`. Within it create markdown documents mapping each stage of the review loop, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed review exercise showing the observed result.
