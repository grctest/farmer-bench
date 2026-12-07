# Gate 9 — Settled and durable

Run identity: seed 1, standard, 730-day horizon. Runtime not re-probed.

| Posting | Authority | Evidence |
|---|---|---|
| Establishment | Cash/labour debit once | `establishBlock` |
| Prune / thin | `labor` debit / `cash` credit | `applyBlockWork:536` |
| Harvest lot | Inventory addition | `:947` |
| Sale / receivable | `postLedgerEntry` cash / crop_sales | `:1074` |
| Removal salvage | cash debit / equipment credit at resale basis | `:1236` |
| NAV | `computeNav` includes structure resale + lots | `scoring.ts#computeNav` |
| Invariants | `assertStateInvariants` | `state/invariants.ts` |

Duplicate guards: `ALREADY_HARVESTED` (`:881`), `DUPLICATE_LOT` (`:885`),
once-per-year care stamps. **Verdict: pass (source-verified; replay not re-probed).**
