# Closed-period ledger integrity farmer — agent-readiness audit

Lens: **every posting keeps double-entry balance, and a closed period cannot be mutated later.** Persona: an AI agent playing one fixed-seed 365-day season through the public tool surface, letting Night settlement post, then closing a period and trying to mutate it afterwards.

**Verdict: PARTIALLY ENFORCED.** Double-entry balance is structurally enforced: `postLedgerEntry` is the only ledger writer, it validates the entries and requires debits to equal credits before it builds the next state, and the resulting journal is re-checked against the account rows on every posting. Closed-period immutability is not enforced beyond the closing tick: the close is a one-posting-deep watermark, the per-year `period_closed:<year>` marker is never consulted by any posting path, and a post-close posting at the next tick silently reopens the ledger. The same close also zeroes the income measure used by tax filing and by the year-to-date P&L reports, and a same-phase post-close tool call is classified as a harness fault that can invalidate the whole attempt.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Accounts and trial balance exist, but only behind `get_balance_sheet`; the default observation and `get_credit_status` show no ledger or close status. |
| 2 | Posting | [02-posting.md](02-posting.md) | One writer, validated before mutation; imbalance is rejected. Closed/imbalanced rejections are bare `TypeError`s. |
| 3 | Balance check | [03-balance-check.md](03-balance-check.md) | `assertLedgerBalanced` is live on every posting, at close, in the Night hub, on tool commits and on snapshot reads. |
| 4 | Trial balance | [04-trial-balance.md](04-trial-balance.md) | Derived from the same journal; consumed by `close_period` and `get_balance_sheet` only. |
| 5 | Period close | [05-period-close.md](05-period-close.md) | One live caller, one balanced closing entry, a tick watermark and a separate advisory marker. |
| 6 | Unbalanced probe | [06-unbalanced-probe.md](06-unbalanced-probe.md) | Rejected before state mutation at the helper; not reachable as a raw entry through any public tool. |
| 7 | Post-close probe | [07-post-close-probe.md](07-post-close-probe.md) | Same/earlier tick rejected; next tick accepted and the seal is dropped; marker stays. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Balance has unit and property evidence; immutability is explicitly contradicted by the committed watermark test. |

See [findings-and-fixes.md](findings-and-fixes.md) for the severity-ranked findings and exact fixes.

## Findings at a glance

- **High (3):** the seal is discarded by the next posting (F1); a post-close posting surfaces as `HARNESS_ERROR` and can invalidate the attempt (F2); closing entries zero tax-measured income and year-to-date P&L (F3).
- **Medium (3):** marker, watermark and trial balance have three disagreeing "closed" authorities (F4); the agent's default view has no trial balance or close status (F5); an early close is irreversible for the year and the UI advertises a reopen that does not exist (F6).
- **Low (3):** persisted close fields are not shape-validated (F7); `closePeriod` can move the watermark without a posting (F8); two published ledger helpers have no caller (F9).

## Method and evidence labels

- **source-verified** = read in this checkout.
- **static-chain** = traced from a public tool or tick entry point through live callers to the settlement or assertion.
- **committed-artifact** = a checked-in test or reference document read as evidence.
- **runtime-probed** = executed here. **None.** Per the operator brief, no tests, benchmarks or season simulations were run and no `--seed 1` probe was executed; every conclusion below rests on source evidence, a static caller chain, or a committed test artifact.

Reading scope: root `README.md` plus the non-test `lat.md` documents (`lat.md/tests`, `plans/`, `deferred/` and `.cache/` were not read). Source and test files were read to verify the docs.

## Limits

- The 365-day behaviour is argued structurally, not measured: a completed season would have crossed the Night-close invariant 365 times, but no run was executed for this audit.
- The post-close findings are about semantics and observability. The ledger arithmetic itself (debits = credits, account rows = journal projection) holds on every accepted posting.
