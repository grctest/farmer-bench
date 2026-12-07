# Stage 6 — Exit

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365-day horizon, runtime **not re-probed**.

Tool: `remove_perennial_block`.

## Evidence matrix

| Gate | Source symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Remove handler | `src/farmbench/engine/perennial-blocks.ts#removeBlock` (lines 1193-1272) | source-verified | Releases field, removes structure, posts salvage. |
| Salvage basis | same (lines 1210-1213) | source-verified | Uses structure `resaleValueCents` (depreciated), not establishment cost. |
| Ledger posting | `src/farmbench/engine/ledger.ts#postLedgerEntry` (line 1236) | source-verified | cash debit / equipment credit. |
| No double recovery | single salvage posting; structure removed | source-verified | No residual NAV after removal. |
| Replant history | lines 1225-1234 | source-verified | Bounded history row with disease pressure. |
| Repeat establishment | `blockStructureId` deterministic; structure removed first | source-verified | No duplicate structure id after exit. |

## Trace

- Exposed: one entry.
- Reachable: block must exist.
- Executed: mutates fields, structures, ledger, cash.
- Effective: cash equals the written-down NAV, preventing money mint.
- Observable: `UNKNOWN_FIELD`, `NO_PERENNIAL_BLOCK`, `UNKNOWN_PRODUCT`.
- Settled/durable: structure gone; only history row remains.

## Verdict

**Fully functional (source-supported).** Exit recovers the carried basis exactly once. Runtime not re-probed.
