# Stage: Establishment and block creation

Verdict: **Fully functional**

Priced establishment of one block on an empty field, with a NAV-bearing structure.

| Claim | Source symbol | Gate | Evidence |
|---|---|---|---|
| `establishBlock` validates field/occupancy/cash | `perennial-blocks.ts#establishBlock` (328-359) | Executed | source-verified |
| block init (establishedYearIndex/Day, cropLoadPct=target, empty history) | 370-387 | Executed | source-verified |
| structure `PERENNIAL-<fieldId>` condition 100, resale = value | 401-408; `#blockStructureId` (246-248) | Settled | source-verified |
| equipment debit / cash credit once | 388-400; `postLedgerEntry`, `accountBalanceCents` | Settled | source-verified |
| tool schema admits fieldId/field_id, cropId/crop/crop_id, trainingSystem/training_system | `registry/perennial-blocks.ts` (141-235) | Exposed | source-verified |
| owner-hour capacity gate | `#PERENNIAL_OWNER_HOURS` (31-33), `#perennialCapacityGate` (42-64) | Executed | source-verified |

Trace: public action `establish_perennial_block` (order 147, domain field_work, phase M/A/E). Reachability needs an empty field (no block, stand, enterprise, energy use, fish pond) and cash >= `perennialBlockValueCents`. Mutation writes the block record and appends one structure; the ledger posts a single balanced equipment/cash pair. Every failure returns `ok:false` with `UNKNOWN_FIELD`, `UNKNOWN_PRODUCT`, `PRECONDITION_FAILED`, `FIELD_OCCUPIED` or `INSUFFICIENT_FUNDS` before any new state is returned, so a failed establishment cannot partially mutate (the engine is a pure function; the caller keeps the old state). No scheduler/Night caller is involved. Minor defensive gap: there is no check for an already-existing `PERENNIAL-<fieldId>` structure, so a stale structure plus a missing block record would double-count NAV on re-establishment (finding L-04).
