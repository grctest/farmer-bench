# Gate 2 — Immediate and stateful (strawberry planting)

## Trace tuple

| Element | Current source | Evidence | Verdict |
|---|---|---|---|
| Public action | `establish_perennial_block`; `prune_perennial_block`; `thin_perennial_fruit`; `harvest_perennial_block` | source-verified | Pass |
| Handler | `registry/perennial-blocks.ts:222-234,251-268,315-330,343-372` | source-verified | Pass |
| Engine mutation | `establishBlock` (`perennial-blocks.ts:367-415`); `applyBlockWork` (`524-557`); `harvestBlock` (`850-990`) | source-verified | Pass |
| Persisted before → after | No block → block with `cropId:'strawberry'`, `cropLoadPct:75`, `yieldHistory:[]` (`370-386`); harvest appends provisional lot (`947-963`) | source-verified | Pass |
| Ledger effect | Establishment `acres × 600,000¢` (`356,388-400`); prune `acres × 12,000¢` (`449-454`); thin `acres × 18,000¢` (`500-505`); sale at book value (`1074-1086`) | source-verified | Pass |
| NAV effect | Structure at establishment cost (`407`) in `scoring.ts:584-590`; lot in inventory (`564-573`) | source-verified | Pass |
| Failed-establishment rollback | Errors return before mutation (`perennial-blocks.ts:335-359`) | source-verified | Pass |
| Observation | `nextTool` prune → thin → harvest (`1360-1365`); provisional disclosure (`registry/perennial-blocks.ts:499-501`) | source-verified | Pass |

## Arithmetic (1 acre, open_center)
Establishment `600,000¢`; prune `12,000¢`; thin `18,000¢`.

## Gate verdict
**Pass.** Persisted block, structure, lot and ledger effects, not notices.
