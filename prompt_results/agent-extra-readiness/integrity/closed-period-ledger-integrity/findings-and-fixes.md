# Findings and fixes

Severity-ranked, all source-verified (no runtime probe; the Bun runtime is not installed here).

## F1 — MEDIUM: "closed" is ambiguous between the year marker and the tick watermark

- Where: `src/farmbench/tools/registry/finance-tax.ts#close_period` (lines 383–440) writes `period_closed:<yearIndex>` and `closePeriod` sets `closedAtTick` (`src/farmbench/engine/ledger.ts` lines 609–657); `postLedgerEntry` rejects only `clock.ticks <= closedAtTick` (lines 157–168).
- Why it matters: after a day-300 close, sales on day 310 are accepted and reopen income/expense in the same crop year, yet the year marker blocks a second close - so that P&L is not closed until next year's close. `get_balance_sheet` shows `closed: true` together with `postable: true`, which is contradictory to an agent reading "the period is closed".
- Fix: either (a) key the close to `(yearIndex, tick watermark)` and allow one close per *open segment* rather than per year, or (b) if the year marker is the authority, refuse postings into a closed year (except explicitly reclassified ones) - and rename `closed` to `closedThroughTick` in the readout.

## F2 — LOW: no Night-path period close
- Where: `closePeriod` is called only by the `close_period` tool (`finance-tax.ts` line 403); no Night pass closes a period (grep).
- Why it matters: the prompt's persona "let the night path post and close periods" is not achievable; closing is manual.
- Fix: if an automatic close is intended, add it to the Night finance composer (ordered, idempotent by marker); otherwise document that close is agent-driven.

## F3 — LOW: no committed post-close probe
- Where: the ledger unit/property suites exist, but no artifact records a post-close mutation attempt.
- Fix: add a probe that closes, attempts a same-tick posting (expects throw), a later-tick posting (expects accept), and records the trial balance before/after.

## F4 — LOW: `closePeriod` with nothing to close still seals
- Where: `closePeriod` returns `{...ledger, closed:true, closedAtTick}` when there are no income/expense balances (lines 636–638).
- Why it matters: an agent that closes early seals the tick without any accounting effect and then cannot close again that year (F1).
- Fix: require a non-empty close or let the marker be removed on a no-op; at minimum disclose "no balances were closed".

## Verdict

Double-entry balance is enforced at the writer and re-checked by the hub; closed-period immutability holds for the ticks covered by the watermark but not for the rest of the crop year.
