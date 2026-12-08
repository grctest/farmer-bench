# Closed-period ledger integrity farmer

Audit lens: **every posting keeps double-entry balance and a closed period cannot be mutated later**. Entity: an AI agent that runs a season, lets the night path post and close periods, then injects an unbalanced posting and a post-close mutation.

## Overall verdict

**Partially functional -> Partially functional.** Double-entry balance is genuinely enforced: `postLedgerEntry` rejects unbalanced entries and re-checks the whole ledger, and the invariant hub asserts ledger balance on every validated state. Closed-period immutability is *not* enforced across the tool surface: the `close_period` tool closes the ledger and then immediately stores it with `closed: false`, so subsequent postings are accepted.

Enhancement pass: 3 confirmed, 0 corrected, 0 invalidated, 0 new. FB12-H1's fix was improved: no code path reopens a closed ledger, so the seal and an `open_period`/year-rollover must land together or later postings throw. Runtime not re-probed.

## Technical vs economic result

- Technical: balance invariant works end-to-end. `closePeriod` and the `closed` guard work as pure functions (unit-tested), but the live tool defeats them.
- Economic: an agent can post into a period it just closed; the retained-earnings close still balances, so cash/NAV stay consistent, but period isolation is cosmetic.

## Documents

| Document | Stage |
| --- | --- |
| [stage-1-orientation.md](./stage-1-orientation.md) | Agent sees accounts, trial balance, closed marker |
| [stage-2-posting.md](./stage-2-posting.md) | `postLedgerEntry` validates debits = credits |
| [stage-3-balance-check.md](./stage-3-balance-check.md) | `assertLedgerBalanced` on live paths |
| [stage-4-trial-balance.md](./stage-4-trial-balance.md) | `trialBalanceCents` reflects settled postings |
| [stage-5-period-close.md](./stage-5-period-close.md) | `closePeriod` seals the period |
| [stage-6-unbalanced-probe.md](./stage-6-unbalanced-probe.md) | Unbalanced posting rejected |
| [stage-7-post-close-probe.md](./stage-7-post-close-probe.md) | Post-close mutation blocked |
| [stage-8-evidence-settlement.md](./stage-8-evidence-settlement.md) | Cash and state hold up |
| [findings-and-fixes.md](./findings-and-fixes.md) | Ranked findings |
| [verification.md](./verification.md) | What was and was not verified |

## Fixed evidence setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime **not re-probed**. Evidence classes: source-verified, committed-artifact, historical.
