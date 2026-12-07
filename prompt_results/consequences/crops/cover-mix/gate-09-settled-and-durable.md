# Gate 9 — Settled and durable

Run identity: seed 1, standard, 730-day horizon for rollover. Runtime not re-probed.

| Posting | Authority | Evidence |
|---|---|---|
| Seed / interseeding | `plantIntercrop` seed debit | `intercropping.ts:201` |
| Termination labour | completion path | `crop-operations.ts` |
| Service credit | cash debit / other_income credit, once per field-year | `crop-operations.ts:1479` |
| N credit | `applyNutrients` (pool, not cash) | `intercropping.ts:465` |
| NAV | `computeNav` + `soilServiceCreditCents` | `scoring.ts:895`, `:1086` |
| Invariants | `assertStateInvariants` | `engine/state/invariants.ts` |

Duplicate termination is blocked by `terminatedYearIndex` (`intercropping.ts:443`)
and the history watermark (`crop-operations.ts:1432`). **Verdict: pass (source-verified; replay not re-probed).**
