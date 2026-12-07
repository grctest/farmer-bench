# Gate 2 — Immediate and stateful (peach orchard)

## Trace tuple

| Element | Current source | Evidence | Verdict |
|---|---|---|---|
| Public action | `establish_perennial_block`; `prune_perennial_block`; `thin_perennial_fruit` | source-verified | Pass |
| Handler | `registry/perennial-blocks.ts:222-234,251-268,315-330` | source-verified | Pass |
| Engine mutation | `establishBlock` (`perennial-blocks.ts:367-415`); `applyBlockWork` (`524-557`) | source-verified | Pass |
| Persisted before → after | No block → block with `cropId:'peach'`, `cropLoadPct:60`, `yieldHistory:[]` (`370-386`); prune stamps (`466-467`); thin stamps + load (`515-517`) | source-verified | Pass |
| Ledger effect | Establishment `acres × 1,500,000¢` (`356,388-400`); prune `acres × 22,000¢` (`449-454`); thin `acres × 30,000¢` (`500-505`) | source-verified | Pass |
| NAV effect | Structure at `resaleValueCents = establishment cost` (`407`) summed in `scoring.ts:584-590` | source-verified | Pass |
| Failed-establishment rollback | Errors return before mutation (`perennial-blocks.ts:335-359`) | source-verified | Pass |
| Observation | `nextTool` prune → thin → harvest (`1360-1365`); alerts (`1425-1453`) | source-verified | Pass |

## Arithmetic (1 acre, open_center)
Establishment `1,500,000¢`; prune `22,000¢`; thin `30,000¢`.

## Gate verdict
**Pass.** The first effect is persisted block + structure + ledger, not a notice.
