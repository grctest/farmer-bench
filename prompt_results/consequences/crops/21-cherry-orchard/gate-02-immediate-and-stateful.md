# Gate 2 — Immediate and stateful (cherry orchard)

## Trace tuple

| Element | Current source | Evidence | Verdict |
|---|---|---|---|
| Public action | `establish_perennial_block`; `prune_perennial_block`; `thin_perennial_fruit` | source-verified | Pass |
| Handler | `registry/perennial-blocks.ts:222-234,251-268,315-330` | source-verified | Pass |
| Engine mutation | `establishBlock` (`perennial-blocks.ts:367-415`); `applyBlockWork` (`524-557`) | source-verified | Pass |
| Persisted before → after | No block → block with `cropId:'cherry'`, `cropLoadPct:68`, `yieldHistory:[]` (`370-386`); prune/thin stamps (`466-467,515-517`) | source-verified | Pass |
| Ledger effect | Establishment `acres × 2,000,000¢` (`356,388-400`); prune `acres × 26,000¢` (`449-454`); thin `acres × 28,000¢` (`500-505`) | source-verified | Pass |
| NAV effect | Structure resale at establishment cost (`407`) in `scoring.ts:584-590` | source-verified | Pass |
| Failed-establishment rollback | Errors return before mutation (`perennial-blocks.ts:335-359`) | source-verified | Pass |
| Observation | `nextTool` prune → thin → harvest (`1360-1365`); alerts (`1425-1453`) | source-verified | Pass |

## Arithmetic (1 acre, open_center)
Establishment `2,000,000¢`; prune `26,000¢`; thin `28,000¢`.

## Gate verdict
**Pass.** Persisted block, structure and ledger effect, not a notice.
