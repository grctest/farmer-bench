# Gate 9 — Settled and durable

Run identity: seed 1, standard, 730-day horizon for rollover. Runtime not re-probed.

| Posting | Authority | Evidence |
|---|---|---|
| Seed / N / fuel | Field operation completion | `engine/crop-operations.ts#applyFieldOperationCompletion` |
| Clamp protection | `storage` debit / `cash` credit once | `storage.ts:188` |
| Storage loss / frost | Lot quantity & value reduction in place (no double count; cumulative cap 0.95) | `crop-quality.ts:529` |
| Sale / receivable | `postLedgerEntry` + `crop_sales` credit | `engine/ledger.ts`, `perennial-blocks.ts:1074` (fruit analogue) |
| NAV | `computeNav` includes inventory value and liabilities | `engine/scoring.ts#computeNav` |
| Invariants | `assertStateInvariants` | `engine/state/invariants.ts` |

Duplicate completion hooks: harvest guards on existing lot id
(`perennial-blocks.ts:884` shows the pattern; sugar-beet harvest uses
`ALREADY_HARVESTED`/existing-lot guards in `crop-completion-harvest.ts`).
**Verdict: pass (source-verified for the cited paths; replay not re-probed).**
