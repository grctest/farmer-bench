# Findings and fixes - closed-period ledger integrity

Ranked Critical / High / Medium / Low. Counts: Critical 0, High 1, Medium 1, Low 1.

## FB12-H1 - `close_period` immediately unseals the ledger, so post-close mutations are accepted

- Severity: High
- Evidence class: source-verified
- Re-verified: `finance-tax.ts:412` (marker guard), `:419-424` (`closePeriod` then `{ ...ledger, closed: false }`), `:426-432` (stores the unsealed ledger), `ledger.ts:160-164` (closed guard), `:502-549` (`closePeriod` returns `closed: true`), and `tests/unit/engine/ledger.test.ts:57-66` (helper-only test) - source-verified in the enhancement pass.
- File/symbol: `src/farmbench/tools/registry/finance-tax.ts#close_period` (lines 419-428); `src/farmbench/engine/ledger.ts#closePeriod` (lines 502-549), `#postLedgerEntry` (lines 160-164)
- Why: `closePeriod` correctly returns a ledger with `closed: true` and `closedAtTick`, and `postLedgerEntry` correctly refuses to post when `ledger.closed === true`. But the tool that is supposed to seal the period does `const postableLedger = { ...ledger, closed: false };` and stores `postableLedger` in state (`finance-tax.ts:424-428`). The only remaining protection is the `period_closed:${yearIndex}` string in `programsState.applications`, which prevents a second close but does not block any actual posting. Every subsequent cash, expense, loan or night-settlement posting therefore mutates the "closed" period. The unit test `tests/unit/engine/ledger.test.ts:57-66` passes because it exercises the helper directly and never the tool.
- Exact fix: store the ledger with `closed: true` (remove the `postableLedger` reset). Then decide the operating policy: either (a) open the next period explicitly (a `open_period`/year-rollover that clears `closed` and resets income/expense accounts), or (b) keep posting to a separate open period while the closed one stays immutable. Add a tool-level regression test: invoke `close_period`, then invoke a posting tool, and assert the posting is rejected (or routed to the new period).
- Positive regression scenario: close the period, then attempt `sell_crop`/`pay_expense`; expect a `PERIOD_CLOSED` rejection and an unchanged closed ledger.
- Negative regression scenario: before closing, a normal sale posts and balances; after an explicit year rollover, postings succeed again in the new period.
- Improved fix (enhancement pass): valid direction, but incomplete as written. Nothing in current source reopens a closed ledger - `ledger.closed` is only ever set to `true` (`ledger.ts:529,547`) and the sole `closed: false` is this tool (`finance-tax.ts:424`) - so storing `closed: true` without adding the reopen path in the same change would make every later posting throw `TypeError` from `postLedgerEntry`, including night settlement, turning the rest of the season into harness errors. Land the `open_period`/year-rollover (or the separate-open-period design) together with the seal, and add a regression that a posting after close is rejected with a structured envelope (not an uncaught `TypeError`) while night settlement after the reopen still succeeds.

## FB12-M1 - No persistent closed-period status is surfaced to the agent

- Severity: Medium
- Evidence class: source-verified
- Re-verified: `finance-tax.ts:459-473` (`get_balance_sheet` returns only the balance-sheet report plus trial balance), `finance.ts:1078-1119` (`get_credit_status` is credit-only) - source-verified in the enhancement pass.
- File/symbol: `src/farmbench/tools/registry/finance-tax.ts#get_balance_sheet` (459-473); `src/farmbench/tools/registry/finance.ts#get_credit_status` (1078+)
- Why: After a close, the only signal is a transient `PERIOD_CLOSED` notice (`finance-tax.ts:433-443`). `get_balance_sheet` returns the balance sheet and trial balance but not `ledger.closed` or `closedAtTick`, and `get_credit_status` reports credit data only. Combined with FB12-H1 (the flag is cleared), an agent can never observe whether a period is sealed, nor confirm that a post-close mutation was rejected. The prompt's "observable/recoverable" gate fails.
- Exact fix: add `periodStatus: { yearIndex, closed, closedAtTick, closedPeriods }` to `get_balance_sheet` (and the close response), and keep `closed: true` so the value is meaningful. If multiple periods are supported, persist a list of closed period watermarks.
- Positive regression scenario: after closing year 0, `get_balance_sheet` reports `closed: true, closedAtTick` and a post-close attempt returns an error code the report reflects.
- Negative regression scenario: before any close, the report shows `closed: false` and normal postings succeed.

## FB12-L1 - Closed-period idempotency is keyed in the program-applications namespace

- Severity: Low
- Evidence class: source-verified
- Re-verified: `finance-tax.ts:410-417` (marker written into `programsState.applications`) and its consumers `finance.ts:1089-1094` (`creditRatingFromApplications`, `commercialDenialOnRecord` both scan the same array) - source-verified in the enhancement pass.
- File/symbol: `src/farmbench/tools/registry/finance-tax.ts` lines 410-417
- Why: The `period_closed:${yearIndex}` marker is pushed into `programsState.applications`, the same array used for real program participation and credit-rating inputs (e.g. `creditRatingFromApplications`, `commercialDenialOnRecord` in `finance.ts`). This couples ledger lifecycle to program bookkeeping and could confuse code that parses application strings.
- Exact fix: move the marker to a dedicated ledger field (e.g. `closedPeriods: number[]` on `LedgerState`) or a dedicated state seam, and read that instead of scanning applications.
- Positive regression scenario: a period closes once; a second close returns `ALREADY_CLOSED` based on the ledger field.
- Negative regression scenario: unrelated program applications are not interpreted as period closures.

## New findings (enhancement pass)

None. The close tool, the ledger guard, the reopen surface and the report consumers were re-read; no additional defect met the source-verified evidence standard.

## Enhancement pass summary

| Finding | Original | Disposition | Notes |
| --- | --- | --- | --- |
| FB12-H1 close_period unseals the ledger | High | Confirmed | Same lines; fix improved - a reopen path must ship with the seal or later postings throw. |
| FB12-M1 no persistent closed status surfaced | Medium | Confirmed | `get_balance_sheet`/`get_credit_status` still omit `closed`/`closedAtTick`. |
| FB12-L1 close marker in program applications | Low | Confirmed | Marker and its consumers unchanged. |

Counts: confirmed 3, corrected 0, invalidated 0, new 0. Overall verdict unchanged (**Partially functional**).

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| FB12-H1 `close_period` immediately unseals the ledger | High | BY-DESIGN | `lat.md/tool-catalog.md:31` documents "keeping the ledger postable thereafter via an application marker"; `tools/registry/finance-tax.ts:397-401` stores `closed:false` and `engine/ledger.ts:502-549` has no reopen path. |
| FB12-M1 no persistent closed-period status surfaced to the agent | Medium | OPEN | `tools/registry/finance-tax.ts:438-445` (`get_balance_sheet`) still omits `closed`/`closedAtTick`/closed periods and `tools/registry/finance.ts:1090-1119` (`get_credit_status`) is credit-only. |
| FB12-L1 closed-period idempotency keyed in the program-applications namespace | Low | BY-DESIGN | `lat.md/tool-catalog.md:31` specifies an application marker; `tools/registry/finance-tax.ts:383-385,403` implement it, and `engine/credit.ts:457-475` only reads `credit_rating:` entries, so the marker is not misparsed. |
<!-- closure-pass:end -->
