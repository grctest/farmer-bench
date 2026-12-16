# Stage 5 — Dual-path probe

Question: hit both paths on one verified record and count the cash credits and ledger postings.

## What works (reasoned probe, source-verified)

- Order A (tool first): the tool posts one cash/other_income pair with once-key `ecosystem:<id>` and writes the marker. On the next Night after expiry, `financial-lifecycle` sees `ecosystemCreditsSettled` true and only flips the status to `expired`; no second posting, no settlement notice.
- Order B (Night first): the Night pass posts with the same once-key and marks the record `expired` plus settled. A later tool call fails `record.status !== 'verified'` (`NOT_VERIFIED`); even if the status were still verified, `ecosystemCreditsSettled` and `hasLedgerOnceKey` both return `ALREADY_SETTLED`.
- In both orders exactly one cash credit and one `other_income` credit exist for the record.

## What is broken or missing

- The dual-path probe was not executed: the Bun runtime is not installed in this environment, and no committed harness exists for it.

## Evidence

- Source-verified reasoning over `advanced-systems.ts` lines 2206–2290 and `financial-lifecycle.ts` lines 244–300.
