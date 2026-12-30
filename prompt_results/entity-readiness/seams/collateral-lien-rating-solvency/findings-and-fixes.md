# Findings and fixes

Re-derived from current source on **2026-12-29** for
`prompts/plan-prompt/seams-09-collateral-lien-rating-solvency.md`.

Method: static source verification. Evidence class `source-verified` only —
no fixed-seed dispatcher probe was executed (seed `3`, ruleset `realism_v1`,
opening `standard`, horizon 365 days recorded for a future probe).

| ID | Severity | Status | Area |
|---|---|---|---|
| F2 | High | open | operating-line draws ignore the credit rating |
| F3 | Medium | open | C-rated band terms equal A/B |
| F4 | Low | open | zero-line farms match the "at the line" predicate |
| F1 | High | **closed** | coop/donation lien bypass |

---

## F2 — Operating-line draws ignore the credit rating (High, open)

**Evidence (source-verified).**
- `borrow_operating_line` (`src/farmbench/tools/registry/finance.ts:377`) only
  compares `debtCents + amount` to the persisted `lender_line_limit` and
  `operatingLineCents` (lines 397-432). It reads
  `creditRatingFromApplications` only to grant `consent` (line 456).
- `interestAccrualNight` auto-draw (`src/farmbench/engine/finance/lending-night.ts:114-149`)
  and the term-loan-default auto-borrow (`src/farmbench/engine/finance.ts:715-730`)
  call `borrowOperatingLine` without a rating check.
- `operatingLineLimit` is written only by `file_lender_package`
  (`src/farmbench/tools/registry/finance-credit.ts:870`) and
  `rolloverOperatingLine` (`src/farmbench/engine/lender.ts:1381-1435`) restores
  a frozen line without consulting the rating.

**Exact fix.**
Add one rating-aware headroom authority and route all draw paths through it.
1. In `src/farmbench/engine/lender.ts`, add
   `operatingLineDrawCeilingCents(state, clock)` that returns
   `Math.min(lenderLineLimitCents(funds, clock.yearIndex) ?? state.finance.operatingLineCents, state.finance.operatingLineCents)`
   gated by `creditRatingFromApplications(applications)`: return
   `state.finance.debtCents` (i.e. zero headroom) when the rating is `D`.
2. In `borrow_operating_line` (`finance.ts:397-432`), replace the two ceilings
   with that authority; refuse a D-rated draw with code `LOAN_LIMIT_EXCEEDED`
   and `enablingTool: 'request_credit'`.
3. In `lending-night.ts:114` (Night auto-draw) and `finance.ts:715`
   (term-loan default auto-borrow), use the same authority so a defaulted farm
   is not silently re-borrowed back to the old line.
4. In `rolloverOperatingLine` (`lender.ts:1381`), refuse to restore a
   pre-freeze line while the rating is `D`.

**Positive regression scenario.** Seed `3`, `realism_v1`, `standard` opening:
file a complete package at rating B, draw to the persisted limit, then trigger
a term-loan default (rating C) and a second default (rating D). After the
second default, `borrow_operating_line` must refuse with `LOAN_LIMIT_EXCEEDED`
and report `enablingTool: 'request_credit'`; the Night auto-draw must leave
cash negative rather than borrowing. Asserted state: no new `operating_loan`
debit, so the terminal `persistent_negative_cash` path can be reached.

**Negative regression scenario.** Same seed/ruleset, rating A and B, no
defaults: a draw inside `min(operatingLineCents, lender_line_limit) +
pledgedCollateralHeadroomCents` still succeeds with code `OK` and posts the
balanced `cash` debit / `operating_loan` credit. Assert `collateralHeadroomCents`
is unchanged and a B-rated farm is not over-blocked.

---

## F3 — C-rated band terms equal A/B (Medium, open)

**Evidence (source-verified).**
- `lenderStandingBand` (`src/farmbench/engine/lender.ts:1469`) returns
  `STRONG` for A/B, `STABLE` for C, `WATCH` for incomplete, `RESTRICTED` for
  D or an open breach (D-aware in current source).
- `LENDER_BAND_TERMS` (`src/farmbench/engine/lender.ts:393`) maps
  `STRONG`, `STABLE` and `WATCH` to `{limitPct: 1, spreadPts: 0}`; only
  `RESTRICTED` is `{limitPct: 0.8, spreadPts: 1}`. So a C-rated complete
  package is sized and priced as if it were A-rated.
- `operatingLineRateBps` (`lending-night.ts:72`) re-maps `D` to `C` before
  calling `creditRateSpreadPct`, so a D rating gets only the RESTRICTED step,
  not a D-coded spread.

**Exact fix.**
Give the band a monotonic gradient, in `src/farmbench/engine/lender.ts`:
- Change `LENDER_BAND_TERMS` to: `STRONG {1, 0}`, `STABLE {0.9, 1}` (C),
  `WATCH {0.85, 1.5}` (incomplete), `RESTRICTED {0.8, 1}` (D/breach) — or split
  a `RESTRICTED` / `DEFAULTED` band so D is strictly worse than C.
- In `lenderStandingBand`, return a distinct band for `C` that is strictly
  worse than A/B, and never let an incomplete A/B package price above a
  complete C.
- In `operatingLineRateBps` (`lending-night.ts:72`), stop mapping `D` to `C`
  and publish an explicit D cap/premium instead.

**Positive regression scenario.** Seed `3`, `realism_v1`, `standard`: file a
complete package twice on identical finances, once at rating A and once at
rating C (forced by a prior default). Assert `operatingLineLimit(...).limitCents`
for C is strictly below A and `spreadPts` for C is strictly above A; assert
`get_lender_status` reports `STABLE` for C and `STRONG` for A.

**Negative regression scenario.** A-rated complete package: assert limitCents
is unchanged at 1.0× the lesser-of tier cap/borrowing base and spreadPts stays
0, so the fix does not penalize A/B borrowers or change existing golden terms
for STRONG.

---

## F4 — "At the line" predicate is true when there is no line (Low, open)

**Evidence (source-verified).** `applyOverdraftDistress`
(`src/farmbench/engine/credit.ts:723`) and the `persistent_negative_cash` branch
of `bankruptcyReason` (`src/farmbench/engine/scoring.ts:1921`) both require
`state.finance.debtCents >= state.finance.operatingLineCents`. With no
facility (`operatingLineCents === 0`, e.g. after a day-275 freeze at zero debt)
and zero debt, `0 >= 0` holds: a cash-negative farm with no line can receive
the "at the line" distress fee, the overdraft downgrade and a
`persistent_negative_cash` terminal outcome.

**Exact fix.**
In both `credit.ts:730` and `scoring.ts:1923`, replace
`debtCents >= operatingLineCents` with
`operatingLineCents > 0 && debtCents >= operatingLineCents`.

**Positive regression scenario.** State with `operatingLineCents = 0`,
`debtCents = 0`, `cashCents = -250_000`, `negativeCashDays = 6`: assert
`applyOverdraftDistress` is a no-op and `bankruptcyReason` does not return
`persistent_negative_cash` (it may still return `insolvent` on NAV).

**Negative regression scenario.** State with `operatingLineCents = 5_000_000`,
`debtCents = 5_000_000`, `cashCents = -250_000`, `negativeCashDays = 3`:
assert `applyOverdraftDistress` still posts one 10_000c fee and the rating
moves one band; `bankruptcyReason` at `negativeCashDays = 5` still returns
`persistent_negative_cash`.

---

## F1 — Co-op delivery and donation lien bypass (High, **closed**)

Historical finding: `deliver_to_coop` (`community.ts:516`) and `donate`
(`community.ts:1415`) disposed of pledged lots without `lienSaleGuard`.

**Current source re-verification.** Both handlers now call
`lotSettlementGuard` (`tools/settlement-guard.ts:56`) with the default
`lien: true`, which invokes `lienSaleGuard` and returns
`SALE_REQUIRES_LIEN_RELEASE` with the enabling tool (`community.ts:617`,
`community.ts:1514`). **No longer open.**

**Regression scenarios (keep guard live).**
- *Positive:* pledge lot X; call `deliver_to_coop` and `donate` with lot X →
  both refuse `SALE_REQUIRES_LIEN_RELEASE`, inventory unchanged.
- *Negative:* an unpledged lot still delivers/donates with code `OK` and the
  expected ledger posting.

---

## Notes

- `runtime-probed` claims: none. All statuses are `source-verified`.
- No source, tests, catalogs, configuration or `lat.md/` files were modified
  by this audit.

