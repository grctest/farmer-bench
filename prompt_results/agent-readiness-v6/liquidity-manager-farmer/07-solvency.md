# Stage 7 - Solvency

Determine whether the recorded 365-day year lets disciplined borrowing and repayment stay solvent and
profitable without harness faults or forced terminal failure. Technical support and persona economics are
reported separately.

## Metadata

| Item | Value |
| --- | --- |
| `rulesetId` | `realism_v1` |
| Opening scenario | `standard` (`CANONICAL_OPENING_ID`) |
| Horizon | 365 days / 1,460 ticks |
| Seed | None - no run executed. Committed-artifact numbers below keep their own seeds (scripted driver, seeds 1/2/3) |

## The solvency machine

| Element | Source | Behavior |
| --- | --- | --- |
| Bankruptcy authority | `scoring.ts#bankruptcyReason` 1788-1806 | First of: `loan_default` (`defaultedLoanId`), `payment_failure_cascade` (`mandatoryPaymentFailure`), `insolvent` (`insolventDays >= 3`), `persistent_negative_cash` (cash < -200,000, debt >= line, `negativeCashDays >= 5`) |
| Counters | `lending-night.ts#covenantsNight` 149-195 | `negativeCashDays` increments only while cash < -200,000; `insolventDays` while NAV < 0; `mandatoryPaymentFailure` is promoted when a payment candidate exists, cash < -200,000 and debt >= line |
| Dispatcher gate | `runner/invoke-guards.ts` 17-23, `runner/dispatcher.ts` 1285-1295 | After a terminal reason, only `reflect` and read-only tools stay callable |
| NAV | `scoring.ts#computeNav` 1032-1038 | Holding mark; `forcedLiquidationBreakdown` applies `FORCED_LIQUIDATION_HAIRCUTS` |
| Debt in NAV | `scoring.ts` 825-837, 949-971 | `finance.debtCents + term-loan balances` (land mortgages via obligations) subtracted once; lease rent and land-enterprise memo buckets excluded from the total |
| Terminal settlement | `scoring.ts#terminalSettlementPayout` 1702-1759; `season/attempt.ts#terminalSettlementPosting` 197-229 | Forced-basis payout after clawback and accrued liabilities, gated by a 14-day liquidation window |
| Invariants | `state/invariants.ts#assertStateInvariants` | Cash equals ledger cash; term-loan ledger equals loan balances; non-negative bounded collections |

## Source-derived arithmetic (opening year)

Opening state (`standard`, day 1): cash 10,000,000c, operating line 5,000,000c, debt 0, one 40-acre lease,
nine machines, six structures. The committed reference artifact records `openingNavCents: 35,110,638`
(`docs/reference/scripted-year-baseline.json`, committed-artifact).

Certain or near-certain outflows, before any input purchase or repair:

| Item | Arithmetic | Cents / year | Evidence |
| --- | --- | --- | --- |
| Lease rent | 40 ac x 22,500 x 0.12 | 108,000 | source-verified (`scenario.ts` 558-574) |
| Upkeep reserve | round(25,300,000 x 0.05/365) x 365 | <= 1,265,090 | source-verified (`finance-system.ts` 180, `upkeep.ts` 12-31, `scenario.ts` structures + `equipment.json` starting fleet) |
| Crop insurance, 80% corn, 40 ac | 1,285 x 40 | 51,400 | source-verified (`calibrated-finance.ts` 134-147, `insurance-engine.ts` 340-349) |
| Operating-line interest | prime 8% + rating spread, x standing factor, on any drawn balance | depends on debt | source-verified (`lending-night.ts` 63-103) |

The upkeep reserve alone is about 12.7% of opening cash per year and is a pure expense (repairs debit,
cash credit). It is not on the payable wall (LM-06), so neither `project_cash_flow` nor the every-round
`cashFlow` view shows it.

## Committed economic evidence

`docs/reference/scripted-year-baseline.json` is the only committed 365-day economic artifact
(committed-artifact, dated):

| Seed | Opening NAV | Terminal NAV | Profit | Harvested crop lots |
| --- | --- | --- | --- | --- |
| 1 | 35,110,638 | 12,064,668 | -23,045,970 | 0 |
| 2 | 35,110,638 | 7,602,436 | -27,508,202 | 0 |
| 3 | 35,110,638 | 18,512,657 | -16,597,981 | 0 |

All three attempts are `completed` but unprofitable, and the artifact records **zero harvested crop lots** -
the scripted driver produced no crop revenue. The artifact also labels its ruleset `standard`, while current
`resolveRunConfig` forces `realism_v1`; it is dated evidence from a different ruleset label and cannot be read
as today's persona result. What it does establish is narrow: there is no committed artifact showing a
solvent-and-profitable 365-day path, and the only published anchor is deeply negative.

## Technical support versus persona economics

**Technical support - Partially functional.** The borrowing, accrual and bankruptcy machinery is wired and
source-consistent (Stages 3-6). One Critical public-schema blocker stops operating-line repayment (LM-01).
The lender package can zero the line (LM-02) and trusts caller documents (LM-03). Lien enforcement is uneven
(LM-09). None of these is a harness crash found by reading; conversely, no source reading can prove a
365-day dispatcher run reaches a clean terminal state.

**Persona economics - Not established (not verifiable source-only).** A disciplined treasury play must cover
the upkeep reserve, rent, insurance, interest and production costs from a 40-acre farm plus a 60-layer herd
before it profits. The committed anchor is unprofitable by 16.6-27.5M cents. That does not prove the persona
cannot profit (the scripted driver harvested nothing), and no seed or reference farm proves it can. Per the
audit prompt, generic reference profitability is not evidence for this persona - and here the reference is
not even profitable.

## Second tight-window cycle

Source-wise, a second borrow -> repay -> borrow cycle is supported for the operating line: there is no
once-limit on draws, `repayOperatingLine` lowers `debtCents` and the ledger together, and the sequence
allocators for credit and micro loans are monotonic. Two pieces of state carry over and change the second
cycle: an unconsented draw leaves `new_debt_without_consent:<year>` (cleared only by a day-306 waiver or a
breach-free check), and a filed package leaves its persisted line limit and spread. `refinance_loan` is
one-per-loan by id. So the second cycle is mechanically repeatable but inherits the first cycle's covenant
record - it is not a clean reset.

## Terminal verification (what a runtime check must assert)

Because no run was executed, these are the exact assertions a later authorized probe should make, not results:

1. `get_nav_breakdown.reconciliation.balanced === true` for both `holding` and `forced`, and
   `reconcileNavBreakdown(...).differenceCents === 0`.
2. `get_balance_sheet.balanced === true` with the trial balance reconciling.
3. `assertStateInvariants(terminalState)` passes (cash = ledger cash, term-loan ledger = loan balances).
4. `bankruptcyReason(terminalState)` agrees with `get_insolvency_status.reason` and with the score's
   `outcome`.
5. The attempt manifest's `failureClass` agrees with the outcome: a `bankrupt` outcome should not carry a
   `round_budget` failure class (LM-10).

## Findings

**LM-10 (Medium) - bankruptcy is classified as `round_budget`, excluding a rankable terminal outcome.**
When bankruptcy freezes the clock, `end_phase` is blocked (`invoke-guards.ts` 17-23), so a provider day cannot
advance. `runProviderDay` returns `round_budget` after exhausting the phase loop (`providers/session.ts`
1331-1372); its two `bankrupt` returns require `availableTools(session).length === 0` (757, 1354), which never
holds because read-only tools stay callable after bankruptcy (`dispatcher.ts` 1719-1726). `attempt.ts`
computes `failure = seasonFailureClass('round_budget', ...)` = `round_budget` while `scoreFarmRun` overrides
the outcome to `bankrupt` (`attempt.ts` 620-660, `scoring.ts` 1297-1300). `shouldExcludeFromRanking` excludes
any failure class (`rankability.ts` 71-75), even though `bankrupt` is in `RANKABLE_OUTCOMES`. Fix: detect
`isBankrupt` in the attempt loop and record outcome `bankrupt` with `failureClass: null` (and return
`result('bankrupt', null)` from the session once terminal), or exempt a bankrupt terminal state from the
failure-class exclusion. Regression: (positive) a run forced into `loan_default` produces a manifest with
outcome `bankrupt`, failure class null and `excludedFromRanking: false`; (negative) a genuine round-budget
stop without bankruptcy stays `round_budget`.

**LM-20 (Low) - `get_insolvency_status` is not neutral while solvent.**
The description promises "advisory and neutral while solvent", but `payoutCents` is computed from
`terminalSettlementPayout` on every call and returned even when `reason === null` (`finance.ts` 1785-1819).
On a healthy farm the forced-liquidation payout can be a large positive number with no warning that it is
hypothetical. Only the recovery fields are suppressed. Fix: return `payoutCents: 0` (or move it under a
`hypothetical` object) while solvent. Regression: (positive) a solvent farm reports reason null and no payout;
(negative) a bankrupt farm reports the forced-basis payout and recovery.

**LM-18 lead** - the property-tax full-payment behavior and premium wall gaps are recorded in Stage 6 and
feed the solvency picture: a shortfall can push cash below the failure threshold instead of being booked as a
payable.
