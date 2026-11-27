# Stage 3 — Distress

**Verdict: PARTIAL.** Overdraft distress and interest-on-debt post exactly once at their documented gates; the distress rating downgrade is cosmetic in the live tool path because the underwriter prefers a caller-supplied rating.

## Intent (docs)

`lat.md/finance.md#Credit and debt` says distress draws are capped and charged once per 10-day period (`TermLoanState.microInterestChargedThroughDay`) rather than nightly, and `applyOverdraftDistress` charges prolonged overdrafts. Interest accrues separately for term and emergency debt. `lat.md/finance-night.md#Lending and covenants` says interest accrues in the Night lending pass.

## Code trace

- `src/farmbench/engine/credit.ts:330` `OVERDRAFT_DISTRESS_FEE_CENTS = 10_000`; `:333` `OVERDRAFT_DISTRESS_DAYS = 3`; `:414` `applyOverdraftDistress` — fires only when `cashCents < 0 && debtCents >= operatingLineCents` **and** `negativeCashDays >= 3`; posts `fines` debit / `cash` credit (`:428-444`), downgrades `credit_rating:` marker via `applyRatingEvent(...,'overdraft')` (`:453-460`) and emits `OVERDRAFT_DISTRESS` notice (`:461-477`).
- `src/farmbench/engine/credit.ts:270` `emergencyMicroLoanInterestCents` (principal × 8% × periods); `:73` cap 500,000c.
- `src/farmbench/engine/finance.ts:266` `accrueEmergencyMicroInterest` — per-loan `chargedThrough = microInterestChargedThroughDay ?? (due − 10)`; skips while `absoluteDay < chargedThrough + 10` (`:284-291`). `src/farmbench/engine/finance.ts:213` `accrueTermLoanInterest` capitalizes daily on term loans; `:113` `accrueInterest` on the operating line.
- `src/farmbench/engine/finance/lending-night.ts:47` `interestAccrualNight` — `accrueInterest(state, 800, 1)` (flat 8% on the line, `:52`), term interest (`:53`), micro interest (`:54`), `serviceDueTermLoans` (`:55`), disbursements (`:56`), then borrows to cover negative cash from remaining line (`:57-67`). `:106` calls `applyOverdraftDistress` from `covenantsNight`.
- **Ordering nuance:** `covenantsNight` calls `applyOverdraftDistress` at `:106`, but increments `negativeCashDays`/`insolventDays` at `:115-120`. The distress gate therefore reads *yesterday's* counter (a one-Night lag).
- `src/farmbench/tools/registry/finance-credit.ts:131-132` `request_credit` uses `stringArg(input,'rating') || creditRatingFromApplications(...)`, so an honest engine-side C rating is overridden by a caller `rating:'A'`. `src/farmbench/engine/credit.ts:482` `creditProductAvailable` has a rating-D gate, but the tool does not consult it.

## Observed gates / codes (real seed-1 probe output)

| Probe | Result |
|---|---|
| `applyOverdraftDistress` with cash −100,000c, debt = line, `negativeCashDays:3` | 10,000c fee posted once (`fines` debit / `cash` credit), rating **B→C**, `OVERDRAFT_DISTRESS` notice; ledger cash reconciled to 9,990,000c from the opening 10,000,000c |
| Same state with `negativeCashDays:2` | no fee, no notice (gate correctly refuses before day 3) |
| Micro loan 500,000c, interest check at absolute day 5 | balance **500,000c** (no charge) |
| Same loan at absolute day 10 | balance **540,000c** — exactly 8% once per period |
| `borrowOperatingLine` 5,000,000c → `accrueInterest(…,800,1)` | debt 5,000,000 → **5,001,096c** (1,096 ≈ 5,000,000×800/10000/365) — one posting |
| `interestAccrualNight` through the real Night pipeline | debt 5,000,000 → 5,001,096c — matches the single direct accrual (no double-post) |
| `serviceDueTermLoans` on the matured 540,000c micro loan | term-loan array length 1 → **0**, cash reduced; no default |
| Dispatcher repeated `request_emergency_micro` | each draw `OK` up to 500,000c; no cumulative count gate, balance compounds only on the 10-day schedule |

Synthetic-state caveat: the `applyOverdraftDistress` probe built a state with `finance.cashCents = −100,000` but an unchanged opening ledger; the resulting `cashAfter: 9,990,000` reflects `applyOverdraftDistress` reconciling `finance.cashCents = accountBalanceCents(ledger,'cash')` after the 10,000c credit. The *fee amount* and one-shot behavior are valid; the absolute post-value is an artifact of the injected state. The dispatcher terminal probe (`probe7-terminal.ts`) provides the consistent end-to-end version.

## Is the agent told the enabling remedy?

The `OVERDRAFT_DISTRESS` notice states the fee and the rating downgrade, and `get_upcoming_obligations` shows the failed/overdue payables behind the negative cash, but nothing names the remedy (`repay_operating_line`, `pay_payroll`, `pay_estimated_tax`, `refinance_loan`). More importantly, the downgrade itself cannot be relied on: the agent can keep a nominal `'A'` rating by passing `rating:'A'` to `request_credit`, so the distress mechanic does not actually tighten credit.

## Cross-relevance (agent-readiness-v2)

- `agent-readiness-v2/land-expansion-leasing-farmer/README.md` and `findings-and-fixes.md` **LE-12 (FIXED)** — micro-interest now charges 8% once per 10 days via `microInterestChargedThroughDay` (`finance.ts:266-298`); this audit reproduces the fix at runtime (500,000 → 540,000 at day 10).
- `agent-readiness/implementation-status.md` §Third pass — records the same fix; no v2 finding covers the caller-rating override of distress downgrades, so that is new to this lens.

## Proposed fix (prose only — not implemented)

1. `src/farmbench/tools/registry/finance-credit.ts#request_credit`: drop the caller `rating` override; always use `creditRatingFromApplications(state.programsState?.applications ?? [])` and enforce `src/farmbench/engine/credit.ts#creditProductAvailable` so a distress-downgraded farm cannot borrow as an A.
2. `src/farmbench/engine/finance/lending-night.ts#covenantsNight`: compute `negativeCashDays`/`insolventDays` (`:115-120`) **before** calling `applyOverdraftDistress` (`:106`) so the 3-day distress fee and the 5-day bankruptcy counter observe the current Night, or document the one-Night lag explicitly.
3. `src/farmbench/engine/observe.ts#buildObservation`: add a `remedy`/`enablingTool` field to the `OVERDRAFT_DISTRESS` alert naming `repay_operating_line` and the payable-payment tools.
4. `src/farmbench/tools/registry/finance.ts#request_emergency_micro`: track a per-run cumulative micro-credit ceiling (a `funds` marker) if repeated $5k draws are intended to be a distress spiral rather than an unlimited faucet.

See `findings-and-fixes.md` F-06 and F-07.
