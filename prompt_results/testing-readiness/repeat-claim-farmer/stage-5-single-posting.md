# Stage 5 — Single posting / ledger

Requirement: cash and receivables must move once for the event, not three times.

## Evidence matrix

| Gate | Evidence | Class |
| --- | --- | --- |
| Exposed | `settleDuePreventedPlanting` (`src/farmbench/engine/insurance-engine.ts:447-550`); `assertLedgerBalanced` (`src/farmbench/engine/ledger.ts:377-407`) | source-verified |
| Reachable | Night finance composer (`src/farmbench/engine/finance/lending-night.ts:126`); inventory invariant asserts balance (`src/farmbench/engine/state/invariants.ts:1130`) | source-verified |
| Executed | One indemnity posting per paid claim identity (`insurance-engine.ts:494-537`) | source-verified |
| Effective | In-pass set plus persisted `pp_paid:` marker block a second payment (`insurance-engine.ts:460-493`) | source-verified |
| Observable | `PREVENTED_PLANTING_PAID` / `PREVENTED_PLANTING_DUPLICATE` notices (`insurance-engine.ts:480-490, 525-535`) | source-verified |
| Settled/durable | Marker written in the same state update as the posting (`insurance-engine.ts:537-546`) | source-verified |
| Repeatable/economical | A replay on a later tick is a no-op because the marker persists | source-verified |

## Trace

Each payment is a balanced two-line posting: debit `cash`, credit `other_income` (`insurance-engine.ts:498-514`). `assertLedgerBalanced` rejects a ledger whose postings or global totals do not balance (`ledger.ts:377-407`), so a duplicate posting could not silently pass as a second balanced credit under the same claim identity. Crop year-end settlement also guards with `settledYear` (`src/farmbench/engine/finance/insurance-night.ts:260-344`), and appeal grants are once per claim (see [stage-3-appeal-overrides.md](stage-3-appeal-overrides.md)).

No finding: this stage is fully functional.
