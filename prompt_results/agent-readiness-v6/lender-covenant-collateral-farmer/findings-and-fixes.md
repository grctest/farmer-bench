# Findings and fixes - lender covenant and collateral

## LEND-01 - High - One unconsented operating-line draw permanently breaches the `no_new_debt` covenant

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/finance.ts:426-455` writes `withCovenantMarker(borrowed, COVENANT_NEW_DEBT_MARKER)`; `src/farmbench/engine/lender.ts:1050` reads `applications.includes('new_debt_without_consent')`; `src/farmbench/engine/finance/lending-night.ts:152-190` runs the check from day 306.
- **Why:** the marker is never removed, is not year-scoped, and the later `lender_consent:new_debt` marker (`finance.ts:426`) is never consulted. A single ordinary draw (even one later repaid, or one followed by a granted consent) breaches the covenant in every future year, causing waiver fees, a rate step-up and eventually default. `checkLenderCovenants` only drops `COVENANT_BREACH_PREFIX` entries (`lender.ts:1082-1085`).
- **Fix:** stamp the marker with the crop year (`new_debt_without_consent:<year>`), clear/skip it once consent for that debt is recorded, or derive the input from debt added after the latest consent or package filing date. Also clear it at the year boundary like other breach markers.
- **Positive regression:** borrow without consent, then obtain consent and repay → day 306 has no `no_new_debt` breach, and the next year starts clean.
- **Negative regression:** borrow without consent and never cure → day 306 still breaches, waiver fee posts once, default after the cure window.

## LEND-02 - High - Government guarantee adds the guaranteed portion to disbursed principal

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/finance-credit.ts:416-428` (`guaranteePct = 0.9`, `guaranteedCents = amountCents * guaranteePct`, `approvedAmountCents = min(amountCents + guaranteedCents, COMMERCIAL_CREDIT_MAX_CENTS)`), consumed by `settleDueCreditDisbursements` (`src/farmbench/engine/finance.ts:834-857`).
- **Why:** the guarantee is a credit enhancement on one loan, but its covered share is added as extra principal: a request of X disburses 1.9X (up to the 100M-cent commercial cap) while the fee (`guaranteePricingCents`, `lender.ts:1303-1345`) is 150 bps of 0.9X and the rate discount is 200 bps × 0.9. The reported `guaranteePct`/`guaranteedCents` then describe only ~47% of the disbursed loan. The product cap is also applied before the uplift (`finance-credit.ts:283` vs `:425-428`).
- **Fix:** disburse `amountCents` with the guarantee covering `guaranteedCents` of it (fee/rate as priced), or if extra lending is intended, derive the total first and price the guaranteed share from that total; keep the product cap on the final principal.
- **Positive regression:** request 10M cents guaranteed → scheduled principal is 10M, guarantee covers 9M, fee 15,000 cents, rate reduced by 180 bps.
- **Negative regression:** same request without the guarantee → 10M principal at the base rate and no fee.

## LEND-03 - Medium - Lien payoff artifact survives new borrowing, so release can proceed with debt outstanding

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/finance-credit.ts:995-1115` (`pay_off_lien` records `lender_payoff:<id>` after repaying the whole operating principal), `src/farmbench/engine/lender.ts:798-810` (`recordLienRelease` needs only pledge + payoff), `src/farmbench/tools/registry/finance.ts:358-470` (`borrow_operating_line` never invalidates payoff artifacts).
- **Why:** pay off → artifact; borrow again → new operating debt; `release_lien` still clears the pledge and the sale guard, letting pledged security be sold while the line is drawn.
- **Fix:** in `release_lien`, require current `operating_loan` principal to be zero (or covered by a persisted payoff amount); in `borrow_operating_line`, drop outstanding payoff artifacts when new debt is drawn.
- **Positive regression:** pay off, borrow, release → `SALE_REQUIRES_LIEN_RELEASE`/`PAYOFF_REQUIRED`, pledge remains.
- **Negative regression:** pay off, release without re-borrowing → release recorded once and the collateral sells.

## LEND-04 - Low - `pledge_collateral` accepts an unvalidated loan id

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/finance-credit.ts:790-796`, `:880`.
- **Why:** any string is echoed into the notice as the loan the collateral secures; nothing checks the loan exists.
- **Fix:** validate against operating-line/term-loan ids or remove the field.
- **Positive regression:** an unknown loan id → `VALIDATION_ERROR`.
- **Negative regression:** a real term-loan id is bound and shown in the notice.

## LEND-05 - Low - Implementation-map documents named by the prompt are absent

- **Evidence class:** source-verified (directory listing of `lat.md/`).
- **Where:** `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` do not exist.
- **Fix:** restore the maps or point the prompts at the current documents.
- **Positive regression:** every `lat.md/...` path in the prompt resolves.
- **Negative regression:** removing a referenced map fails the prompt-lint check.

## Notes

- M-43-1 does not reproduce: livestock and insured-crop collateral are computed from state (`lender.ts:233-307`).
- No Critical finding: no proof of a money mint or state corruption; LEND-02 is credit inflation bounded by the commercial cap, LEND-01 is a compliance-state error.
- All runtime behaviour is not re-probed.
