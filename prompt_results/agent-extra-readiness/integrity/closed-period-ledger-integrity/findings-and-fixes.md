# Findings and fixes - closed-period ledger integrity

Ranked Critical / High / Medium / Low. Counts: Critical 0, High 1, Medium 1, Low 1.

## FB12-H1 - `close_period` immediately unseals the ledger, so post-close mutations are accepted

- Severity: High
- Evidence class: source-verified
- File/symbol: `src/farmbench/tools/registry/finance-tax.ts#close_period` (lines 419-428); `src/farmbench/engine/ledger.ts#closePeriod` (lines 502-549), `#postLedgerEntry` (lines 160-164)
- Why: `closePeriod` correctly returns a ledger with `closed: true` and `closedAtTick`, and `postLedgerEntry` correctly refuses to post when `ledger.closed === true`. But the tool that is supposed to seal the period does `const postableLedger = { ...ledger, closed: false };` and stores `postableLedger` in state (`finance-tax.ts:424-428`). The only remaining protection is the `period_closed:${yearIndex}` string in `programsState.applications`, which prevents a second close but does not block any actual posting. Every subsequent cash, expense, loan or night-settlement posting therefore mutates the "closed" period. The unit test `tests/unit/engine/ledger.test.ts:57-66` passes because it exercises the helper directly and never the tool.
- Exact fix: store the ledger with `closed: true` (remove the `postableLedger` reset). Then decide the operating policy: either (a) open the next period explicitly (a `open_period`/year-rollover that clears `closed` and resets income/expense accounts), or (b) keep posting to a separate open period while the closed one stays immutable. Add a tool-level regression test: invoke `close_period`, then invoke a posting tool, and assert the posting is rejected (or routed to the new period).
- Positive regression scenario: close the period, then attempt `sell_crop`/`pay_expense`; expect a `PERIOD_CLOSED` rejection and an unchanged closed ledger.
- Negative regression scenario: before closing, a normal sale posts and balances; after an explicit year rollover, postings succeed again in the new period.

## FB12-M1 - No persistent closed-period status is surfaced to the agent

- Severity: Medium
- Evidence class: source-verified
- File/symbol: `src/farmbench/tools/registry/finance-tax.ts#get_balance_sheet` (459-473); `src/farmbench/tools/registry/finance.ts#get_credit_status` (1078+)
- Why: After a close, the only signal is a transient `PERIOD_CLOSED` notice (`finance-tax.ts:433-443`). `get_balance_sheet` returns the balance sheet and trial balance but not `ledger.closed` or `closedAtTick`, and `get_credit_status` reports credit data only. Combined with FB12-H1 (the flag is cleared), an agent can never observe whether a period is sealed, nor confirm that a post-close mutation was rejected. The prompt's "observable/recoverable" gate fails.
- Exact fix: add `periodStatus: { yearIndex, closed, closedAtTick, closedPeriods }` to `get_balance_sheet` (and the close response), and keep `closed: true` so the value is meaningful. If multiple periods are supported, persist a list of closed period watermarks.
- Positive regression scenario: after closing year 0, `get_balance_sheet` reports `closed: true, closedAtTick` and a post-close attempt returns an error code the report reflects.
- Negative regression scenario: before any close, the report shows `closed: false` and normal postings succeed.

## FB12-L1 - Closed-period idempotency is keyed in the program-applications namespace

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/tools/registry/finance-tax.ts` lines 410-417
- Why: The `period_closed:${yearIndex}` marker is pushed into `programsState.applications`, the same array used for real program participation and credit-rating inputs (e.g. `creditRatingFromApplications`, `commercialDenialOnRecord` in `finance.ts`). This couples ledger lifecycle to program bookkeeping and could confuse code that parses application strings.
- Exact fix: move the marker to a dedicated ledger field (e.g. `closedPeriods: number[]` on `LedgerState`) or a dedicated state seam, and read that instead of scanning applications.
- Positive regression scenario: a period closes once; a second close returns `ALREADY_CLOSED` based on the ledger field.
- Negative regression scenario: unrelated program applications are not interpreted as period closures.
