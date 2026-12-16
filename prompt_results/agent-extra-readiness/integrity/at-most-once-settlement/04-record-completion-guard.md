# Stage 4 — Record-completion guard

Question: confirm the `ecosystemSettlementMarker` completion marker (typed fields plus note) blocks a second payment.

## What works

- `ecosystemSettlementMarker` writes `note: 'credits settled'`, `settledYearIndex` and `settledDay` (source-verified, lines 394–410).
- `ecosystemCreditsSettled` returns true if either the typed pair or the note is present, so legacy records with only the note are still recognised (lines 359–373).
- Both payment paths check `ecosystemCreditsSettled` before posting, and both use the ledger once-key as an independent second guard.
- The marker is written only after a successful posting decision (the tool posts then maps the record; the Night pass posts then returns the marked record), so a failed posting cannot mark a record settled.

## What is broken or missing

- The note is treated as authority on its own; any persisted record with that note is considered settled even without the typed fields (documented as legacy compatibility). Low risk because only the marker writer sets it.

## Evidence

- Source-verified: `ecosystem-markets.ts` lines 359–410; both settlement paths.
