# Stage 4 - Record-completion guard

Confirm the `note: 'credits settled'` completion marker blocks a second payment.

## What works

- The marker is the shared guard: `ecosystemCreditsSettled` (`ecosystem-markets.ts:360-367`) is true when either the typed settlement fields or the note are present, and it is read by Path B (`:685`), by the explicit tool (`advanced-systems.ts:2151`) and by the scored NAV fold (`ecosystem-markets.ts:591-596` via `ecosystemCreditsNavCents`).
- Path A checks the note directly (`financial-lifecycle.ts:249`).
- The marker is written in the same returned state as the posting in all three paths (`advanced-systems.ts:2189`, `financial-lifecycle.ts:292`, `ecosystem-markets.ts:725-727`), so there is no early return between payment and marker.
- All writers use the exact literal `'credits settled'`, so the string comparison cannot miss.
- Re-verification preserves the record's note: `verifyEcosystemCredits` spreads `input.record` (`ecosystem-markets.ts:370-400`), so a settled record cannot be re-opened into a payable state by verifying again.

## What is missing

- `E-01` (Low): the guard reads two shapes but the explicit tool writes only one of them; see [02-explicit-settlement.md](02-explicit-settlement.md).

## Exact fix

Write both shapes everywhere, or reduce the guard to the note alone and document it as the single marker.

## Verdict

Functional: the marker blocks a second payment on every path.
