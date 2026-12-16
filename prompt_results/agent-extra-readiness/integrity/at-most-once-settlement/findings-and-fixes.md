# Findings and fixes

Severity-ranked, all source-verified (no runtime probe; the Bun runtime is not installed here).

## F1 — LOW: the settled record keeps `status: 'verified'`

- Where: `src/farmbench/tools/registry/advanced-systems.ts` settle handler maps the record to `ecosystemSettlementMarker(record, clock)` without changing `status` (line ~2266); only the Night sweep sets `status: 'expired'` (`financial-lifecycle.ts` line ~292).
- Why it matters: eligibility between the two paths rests entirely on the marker and the once-key; a lost marker plus a lost once-key would reopen settlement. The once-key is in the ledger (durable), so risk is low.
- Fix: set `status: 'settled'` (or keep verified plus an explicit `settledAt`) in the tool path as well, and add it to the record invariant.

## F2 — LOW: a Night notice can claim a settlement that was already posted earlier
- Where: `financial-lifecycle.ts` pushes `ECOSYSTEM_CREDITS_SETTLED` after `postLedgerEntry` even when the once-key short-circuited (marker absent but ledger key present).
- Fix: check `hasLedgerOnceKey` before pushing the notice, or phrase the notice as "credits already settled; record closed".

## F3 — LOW: no committed dual-path probe
- Where: no test or artifact drives the tool then Night (and vice versa) on one record.
- Fix: add a scripted probe asserting exactly one `ecosystem:<id>` posting in both orders, and a duplicate-attempt assertion (`ALREADY_SETTLED`).

## F4 — LOW: observability asymmetry
- Where: the explicit tool returns `ALREADY_SETTLED`, while the Night path silently expires a settled record.
- Fix: emit one stable `ECOSYSTEM_ALREADY_SETTLED` notice (or none) consistently and document the asymmetry.

## Verdict

At-most-once holds through two independent guards (typed marker + ledger once-key) across both paths; no double-credit path was found.
