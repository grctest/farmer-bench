# 43 Findings and fixes (severity-ranked)

All fixes are proposals — no source was modified in this audit. Each finding has an exact file/symbol fix and a proposed positive + negative regression scenario (to be run by the maintainer; none were run here).

## F43-1 High — Guarantee disbursement double-adds the guaranteed portion

- **Evidence (source-verified):** `src/farmbench/tools/registry/finance-credit.ts` `request_credit` handler: `approvedAmountCents = Math.min(amountCents + (guarantee?.guaranteedCents ?? 0), COMMERCIAL_CREDIT_MAX_CENTS)` (:405-408), with `guaranteePct = CALIBRATED_LENDERS.fsaGuaranteed.federalGuaranteePct/100 = 0.90` (:392-395, `calibrated-finance.ts:531`). `guaranteePricingCents` (`lender.ts:1206-1233`) defines `guaranteedCents` as a *share of* amountCents. Night settlement issues a term loan for the full scheduled amount (`finance.ts#settleDueCreditDisbursements:766`, `issueTermLoan:413`).
- **Impact:** borrower receives ≈1.9× the underwritten/capped amount; product cap applied to `amountCents` is effectively bypassed (only the global commercial max remains).
- **Exact fix:** in `finance-credit.ts#request_credit`, schedule `amountCents` (post-cap), not `amountCents + guaranteedCents`: replace line :405-408 with `const approvedAmountCents = amountCents;` and keep `guaranteedCents` as a risk-share readout only. Add data field `guaranteedShareCents: guarantee.guaranteedCents` if desired. No change to `guaranteePricingCents`.
- **Regression (positive):** request `government_guaranteed` 10,000,000c with sufficient cash for fee → scheduled item `amountCents === 10,000,000`, fee = 1.5%×9,000,000 posted once, rate discounted 180bps.
- **Regression (negative):** request above product cap → scheduled amount equals cap (not cap×1.9); re-request while pending → `DUPLICATE_CREDIT_REQUEST`.

## F43-2 High — Covenant consent/sale markers are permanent; consent never clears them

- **Evidence (source-verified):** `lender.ts#covenantInputsFromState:953,957-959` reads `new_debt_without_consent` / `collateral_sold_without_consent` markers; writers: `finance.ts#borrow_operating_line:408`, lien-refusal paths e.g. `markets.ts:611`, `logistics.ts:1452`. Grep over `src/` finds **no removal** of either marker; `lender_consent:new_debt` (`finance.ts:380`) is never consulted by covenant inputs. Waiver/default markers are year-scoped, these are not.
- **Impact:** one unconsented draw (or one refused sale attempt) breaches `no_new_debt`/`no_collateral_sale_without_consent` at every future day-306 check, re-charging waiver fees yearly and pinning band RESTRICTED. The documented cure path (file package + consent) cannot cure.
- **Exact fix:** (a) in `lender.ts#covenantInputsFromState`, compute `newDebtWithoutConsent` as marker-present **and** `lender_consent:new_debt` absent for the current year (year-stamp the consent key `lender_consent:new_debt:<year>` written in `finance.ts:380-394`); (b) clear `collateral_sold_without_consent` when the collateral is subsequently payoff+released — remove it in `finance-credit.ts#release_lien` success path, or scope the marker by collateral id + year (`collateral_sold_without_consent:<year>:<id>`) and have `checkLenderCovenants` drop prior-year markers like breach markers (:985-987). Minimal safe variant: year-scope both markers at write sites and filter in `covenantInputsFromState` by `state.clock.yearIndex`.
- **Regression (positive):** borrow without consent in year 0 (breach at 306), file complete package + borrow with `consent:true` in year 1 → year-1 day-306 check shows `no_new_debt` not breached, step-up reset.
- **Regression (negative):** refused sale of pledged lot in year 1 still breaches that year's check (fee posts once), but year-2 check is clean after release; repeat refused sale in year 2 re-breaches year 2 only.

## F43-3 Medium — pay_off_lien releases term-loan-secured pledges at zero operating balance

- **Evidence (source-verified):** `finance-credit.ts#pay_off_lien:987-1012` — payoff is operating_loan balance only; `payoffCents<=0` auto-writes `lender_payoff:<id>`. Pending pledges from `request_credit collateralId` become live term pledges at disbursement (`finance.ts:771-787`), but release never checks term-loan balance.
- **Exact fix:** payoff amount = operating_loan balance + balances of term loans whose disbursement pledged this collateral (track via existing pending-pledge records or a `lender_payoff` fund key per collateral written at disbursement); refuse zero-payoff fast path when secured term balance > 0 with `PAYOFF_REQUIRED` data listing `securedTermCents`.
- **Regression (positive):** operating zero + secured term loan outstanding → `pay_off_lien` charges term balance (or refuses with enabling guidance), release only after payment; **(negative):** operating-only pledge with zero balance still auto-releases (no behaviour change) and double `pay_off_lien` returns `alreadyPaid:true, payoffCents:0`.

## F43-4 Medium — Lender package documents (except projection) are self-attested strings

- **Evidence (source-verified):** `finance-credit.ts#file_lender_package:579-633`: five of six documents accepted on name alone; only `cash_flow_projection` requires `resolveProjectionArtifact`. Completeness drives limit (0.8× haircut) and spread (`lender.ts#operatingLineLimit:378-403`).
- **Exact fix:** require state evidence per document analogous to projection: `balance_sheet` from a filed `close_period`/balance-sheet read marker, `insurance_proof` from an active policy (`cropPolicyActiveFor`), `lease_copies` from existing leases/parcels, `prior_year_tax_return` from `taxLastFiled` marker, `crop_plan` from farm-plan seam — or explicitly relabel the return `claimedDocuments` vs `verifiedDocuments` and price only verified ones. Owner: `finance-credit.ts#file_lender_package` + `lender.ts#lenderFiledDocuments:595`.
- **Regression (positive):** filing with real policy/lease/tax markers → complete, full limit; **(negative):** naming all six with no state evidence → `MISSING_DOCUMENT` listing unverified docs, limit stays at incomplete terms, no markers written for unverified docs.

## F43-5 Medium — get_lender_status whatIf guarantee keys have no declared schema / TS fallback entry

- **Evidence (source-verified):** handler reads `guaranteePct/guaranteedAmountCents/baseRateBps/day/tierCapCents/rating/filedDocuments/...` (`finance.ts:1297-1329`), entry declares no `inputSchema` (:1254-1258); no `get_lender_status` key in TS fallback lists read (`input-schema-fallbacks.ts` V3 :604-696, COMMON :771-929 scanned — guarantee keys absent). Registry falls back to generated schema (registry.ts:599-605) whose contents live in `input-schema-fallbacks.json` (unreadable as lines). Parity therefore unproven from TS source.
- **Exact fix:** give `get_lender_status` a declared `inputSchema` (or a `TOOL_ARG_KEYS_BY_NAME`/`HANDLER_ARG_KEY_MAPS` entry in `input-schema-fallbacks.ts`) listing every handler-read whatIf key with types; keep other rate-tenor keys explicitly ignored.
- **Regression (positive):** exported schema for `get_lender_status` admits `whatIf:true, guaranteePct:0.5, guaranteedAmountCents:…, baseRateBps:…` and handler returns `guarantee.feeCents` = 150bps×50%×amount; **(negative):** unknown key rejected by closed schema in strict mode; non-whatIf guarantee keys are echoed in `ignoredArgs` and change nothing (`recorded` block unchanged).

## F43-6 Medium — record_returned_payment is repeatable caller-forged distress

- **Evidence (source-verified):** `finance-credit.ts:1076-1146` — no payment referent, posts 3,500c and downgrades rating on every call; notice id derives from year-day only.
- **Exact fix:** bind to a real returned-payment event: require a scheduled/ledger payment id that exists and is unsettled (once-only key `returned_payment:<paymentId>` in applications), or gate behind an existing supplier-hold precondition with `PRECONDITION_FAILED` when no unpaid supplier invoice exists. Minimum: once-per-day-per-supplier guard + `ALREADY_RECORDED` on repeat.
- **Regression (positive):** record against a real unsettled supplier payment → fee+rating+hold exactly once; **(negative):** second call same payment → `ALREADY_RECORDED`/no posting, rating unchanged; call with unknown paymentId → `UNKNOWN_ID`, no ledger entry.

## F43-7 Medium — Night auto-borrow bypasses consent/marker discipline of manual draws

- **Evidence (source-verified):** `lending-night.ts#interestAccrualNight:104-114` auto-borrows against the line to cover negative cash with no consent check and no `new_debt_without_consent` marker, while `finance.ts#borrow_operating_line:405-408` poisons the covenant for the identical manual draw.
- **Exact fix:** either (preferred) record Night draws under the same rule — they settle *covered* negative cash, so mark them consented-by-mechanism (set year-scoped `lender_consent:new_debt:<year>` when auto-draw occurs) **or** apply the marker symmetrically. Owner: `lending-night.ts#interestAccrualNight` + F43-2 fix.
- **Regression (positive):** negative-cash Night with headroom → cash floored at ≥0 via line, day-306 `no_new_debt` clean; **(negative):** manual unconsented draw same year still breaches (distinguishes paths intentionally and visibly in tool data).

## F43-8 Low — Second review window never closes (day ≥ 275)

- **Evidence:** `lender.ts#lenderReviewWindowOpen:120-128`.
- **Exact fix:** publish `REVIEW_WINDOW_2_CLOSE_DAY` (e.g. 306, the covenant check) and require `day<=close` in the second clause; surface both windows in `get_lender_status`.
- **Regression (positive):** file complete package day 280 → in-window terms; **(negative):** file day 320 → documents persist but limit priced incomplete until next window, response says so.

## F43-9 Low — Alias tools are separate registry entries (pledge/release)

- **Evidence:** `record_collateral_pledge` (order 21.95) and `record_lien_release` (21.97) in `finance-credit.ts:1336-1359` duplicate canonical entries 21.8/21.9 (order 21.95 also collides with `record_returned_payment`).
- **Exact fix:** either drop the aliases from `financeCreditToolEntries` (keep name-alias mapping in `registry.ts#findTool` like `ENV_ALIAS_TOOLS`) or document them as intentional provider aliases and renumber order to a unique value.
- **Regression (positive):** canonical names route identically before/after; **(negative):** registry construction still throws on duplicates and `exportToolSchemas` contains exactly one entry per pledge/release capability (or a documented alias set asserted by a schema test).

## Historical IDs (not current findings)

- **M-43-1 (historical, resolved in current source):** `eligibleCollateralFromState` now computes `livestockWithIdCents` (tagged herds) and `insuredGrowingCropCents` (policy×growing acres, lender.ts:254-297) and `eligibleCollateralCents` includes them (:313-326). The prompt note "still open" is superseded by source. Remaining livestock *pledge* gap is F43-related Medium in §3 (folded into stage 03 notes; not separately ranked to avoid double-counting M-43-1).
- **M-43-3 / L-43-4 (historical):** guarantee fee now posts live (see §5); package status has the single `lenderFiledDocuments` year-scoped path. Current-source defects F43-1/F43-4/F43-5 are distinct from those historical IDs.
