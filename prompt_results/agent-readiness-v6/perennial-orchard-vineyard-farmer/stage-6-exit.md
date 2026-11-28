# Stage 6 — Exit

Stage verdict: **Fully functional by source**. Evidence: **source-verified**.

## Scope

`remove_perennial_block`; field release, structure removal, salvage cash/ledger basis and repeat establishment without duplicate ids or residual NAV.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `remove_perennial_block` registered once. | source-verified |
| Reachable | Block presence; field occupancy. | source-verified |
| Executed | `removeBlock` clears block, structure and field occupancy. | source-verified |
| Effective | Salvage posted to cash/ledger; NAV basis removed. | source-verified |
| Observable/recoverable | `get_field_status` shows released field. | source-verified |
| Settled/durable | `postLedgerEntry` posts salvage once; unique ids. | source-verified |
| Repeatable/economical | Re-establish on released field with new ids; no residual NAV. | source-verified |

## Complete trace

- **Public tool / action and schema:** `remove_perennial_block`.
- **Registration and availability predicate:** `perennialBlockToolEntries`; block presence.
- **Handler:** `removeBlock` clears block record and structure.
- **Engine mutation:** Field released; salvage cash posted via `postLedgerEntry`.
- **Scheduler / Night caller:** None at removal.
- **Persisted state and invariants:** `PerennialBlockState`, `assertExpansionState`.
- **Observation / alert:** Field status observable as released.
- **Ledger / NAV / settlement:** Salvage and disposal basis post once; no double recovery.

Exact source symbols: src/farmbench/engine/perennial-blocks.ts#removeBlock; src/farmbench/engine/ledger.ts#postLedgerEntry; src/farmbench/engine/state/invariants-extra.ts#assertExpansionState.

## Positive path

Remove a block; assert field release, structure removal, salvage cash and no residual NAV.

## Negative / guard path

Remove a non-existent block; assert `NOT_FOUND` with unchanged state and ledger.

## Findings raised in this stage

None. See `findings-and-fixes.md`.

## Evidence caveat

Source-only audit at commit `b22a8a34` (re-verified after `d65e9624`). No dispatcher, `bun test`, CLI or live provider run; runtime **not re-probed**. Persona: `--seed 1` (recorded, not executed); `standard` ruleset; `herd` detail; default opening; 365 days (1460 ticks).
