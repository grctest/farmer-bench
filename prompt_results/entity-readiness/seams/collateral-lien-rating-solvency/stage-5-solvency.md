# Stage 5 — Solvency

**Scope:** `applyOverdraftDistress` and the NAV basis agree on a single terminal
outcome with no free cash.

**Outcome: fully functional (source-verified), with one Low predicate nuance
(F4).**

## Gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | pass | `get_insolvency_status` (`finance.ts:1862`) publishes the terminal reason and `terminalSettlementPayout`. |
| Reachable | pass | A farm that spends below zero while carrying line debt for three straight days reaches `applyOverdraftDistress` (`credit.ts:723`). |
| Executed | pass | `covenantsNight` calls `applyOverdraftDistress` (`lending-night.ts:236`) after `checkLenderCovenants` and `rolloverOperatingLine`. |
| Effective | pass | The fee is a balanced posting: `fines` debit, `cash` credit by `OVERDRAFT_DISTRESS_FEE_CENTS = 10_000` (`credit.ts:585`). Cash decreases; no cash is minted. |
| Observable and recoverable | pass | The `OVERDRAFT_DISTRESS` notice states the fee and the downgrade; the rating event is persisted; paying the line / releasing collateral is the published recovery. |
| Settled and durable | pass | One fee per crop year via `distress_fee:<yearIndex>` (`credit.ts:739`); the rating write is a single `credit_rating:` marker. Survives ticks and the year boundary. |
| Repeatable and economical | pass | The marker prevents a second fee/rating hit in the same crop year; the following year is a fresh marker, not a compound of the prior year. |

## Terminal outcome agreement

- `bankruptcyReason` (`scoring.ts:1911`) is the single authority: it returns
  the first of `loan_default`, `payment_failure_cascade`, `insolvent`
  (`insolventDays >= 3`), `persistent_negative_cash`
  (`cash < -200000 && debt >= line && negativeCashDays >= 5`), else `null`.
- `covenantsNight` counts `negativeCashDays` and `insolventDays`
  (`lending-night.ts:245-256`) using `computeNav(next).total < 0`, matching
  `bankruptcyReason`'s NAV basis.
- `isBankrupt` (`scoring.ts:1150`) and snapshots/dispatcher share
  `bankruptcyReason`.
- `terminalSettlementPayout` (`scoring.ts:1825`) runs `insolvencyRecovery`
  (`fsa.ts:251`) and caps `payoutCents` at
  `Math.max(0, assetsCents - creditorSettledCents)` — creditors are paid before
  any residual reaches the owner, so no free cash is created.
- `terminalSettlementPosting` in `season/attempt.ts:207` posts the payout only
  on the forced basis.

## Evidence matrix

| Element | Trace |
|---|---|
| Public tools | `get_insolvency_status` (`finance.ts:1862`), `get_lender_status`, `get_credit_status` |
| Handler | `get_insolvency_status` invoke; read-only |
| Mutation | `applyOverdraftDistress` posts fee + rating marker; `covenantsNight` writes day counters |
| Night caller | `covenantsNight` (`lending-night.ts:236`) |
| Observation | `OVERDRAFT_DISTRESS` notice; `get_insolvency_status` reason/payout |
| Ledger effect | `fines` debit / `cash` credit (`postLedgerEntry`, balanced) |
| Exact symbols | `applyOverdraftDistress` (`credit.ts:723`), `bankruptcyReason` (`scoring.ts:1911`), `computeNav` (`scoring.ts:1141`), `terminalSettlementPayout` (`scoring.ts:1825`), `insolvencyRecovery` (`fsa.ts:251`) |
| Evidence class | `source-verified` |

## F4 — "At the line" predicate is true when there is no line (Low, open)

`applyOverdraftDistress` and the `persistent_negative_cash` branch of
`bankruptcyReason` both test `debtCents >= operatingLineCents`. When a farm has
no line (`operatingLineCents === 0`, e.g. after a day-275 freeze at zero debt)
and `debtCents === 0`, `0 >= 0` is true, so a cash-negative farm with no
facility in fact gets the "at the line" distress fee and downgrade, and can
trip `persistent_negative_cash`. Fix: require `operatingLineCents > 0` (see
[findings-and-fixes.md](findings-and-fixes.md)).

