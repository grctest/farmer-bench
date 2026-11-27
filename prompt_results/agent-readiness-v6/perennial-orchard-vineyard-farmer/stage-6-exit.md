# Stage 6 — Exit

Stage verdict: **Fully functional by source**.

## Scope

`remove_perennial_block`; field release, structure removal, salvage cash/ledger basis, repeat establishment without duplicate ids or residual NAV.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `remove_perennial_block`; field release, structure removal, salvage cash/ledger basis, repeat establishment without duplicate ids or residual NAV. | source-verified |
| Reachable | Registered once in perennial-blocks.ts registry. | source-verified |
| Executed | Requires an existing block and a valid profile crop id. | source-verified |
| Effective | `removeBlock` credits the structure's current resale value (not undepreciated establishment cost), removes the structure and clears the field block. | source-verified |
| Observable/recoverable | Status reports no block after removal. | source-verified |
| Settled/durable | Salvage cash debits cash and credits the relevant account once; no double recovery. | source-verified |
| Repeatable/economical | Remove a block and re-establish on the same field; assert salvage equals current resale basis and ids remain unique. / Remove a block twice; assert `NO_PERENNIAL_BLOCK` with no second cash posting. | source-verified |

## Complete trace

- **Public tool / action and schema:** `remove_perennial_block`; field release, structure removal, salvage cash/ledger basis, repeat establishment without duplicate ids or residual NAV.
- **Registration and availability predicate:** Registered once in perennial-blocks.ts registry.
- **Handler:** Requires an existing block and a valid profile crop id.
- **Engine mutation:** `removeBlock` credits the structure's current resale value (not undepreciated establishment cost), removes the structure and clears the field block.
- **Scheduler / Night caller:** No Night dependency; exit is synchronous.
- **Persisted state and invariants:** Ids are deduplicated; field occupancy is released for a new block.
- **Observation / alert:** Status reports no block after removal.
- **Ledger / NAV / settlement:** Salvage cash debits cash and credits the relevant account once; no double recovery.

Exact source symbols: src/farmbench/engine/perennial-blocks.ts#removeBlock; src/farmbench/engine/ledger.ts#postLedgerEntry.

## Positive path

Remove a block and re-establish on the same field; assert salvage equals current resale basis and ids remain unique.

## Negative / guard path

Remove a block twice; assert `NO_PERENNIAL_BLOCK` with no second cash posting.

## Findings raised in this stage

none. See `findings-and-fixes.md` for the ranked fix and proposed regression scenarios.

## Evidence caveat

Source-only audit. No dispatcher call, `bun test`, CLI run or live provider was executed; runtime behavior is **not re-probed**. Persona parameters: --seed 1 (persona parameter recorded; dispatcher run NOT executed); ruleset standard; livestock detail herd; opening scenario default/base opening state; horizon 365 days (1460 ticks).
