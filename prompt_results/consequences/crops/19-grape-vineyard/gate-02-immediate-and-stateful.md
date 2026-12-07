# Gate 2 — Immediate and stateful (grape vineyard)

## Trace tuple

| Element | Current source | Evidence | Verdict |
|---|---|---|---|
| Public action | `establish_perennial_block`; `prune_perennial_block`; `thin_perennial_fruit` | source-verified | Pass |
| Handler | `registry/perennial-blocks.ts:222-234,251-268,315-330` | source-verified | Pass |
| Engine mutation | `establishBlock` writes `perennialBlock` + a `PERENNIAL-<fieldId>` structure (`perennial-blocks.ts:367-415`); `applyBlockWork` patches care stamps (`524-557`) | source-verified | Pass |
| Persisted before → after | No block → block with `cropId:'grape'`, `cropLoadPct:70`, `yieldHistory:[]`, `establishedYearIndex`, `establishedDay` (`perennial-blocks.ts:370-386`); prune sets `lastPruneYearIndex`/`lastPruneDay` (`466-467`); thin sets `lastThinYearIndex`/`lastThinDay`/`cropLoadPct` (`515-517`) | source-verified | Pass |
| Ledger effect | Establishment: equipment debit / cash credit at `acres × 2,200,000¢` (`perennial-blocks.ts:356,388-400`); prune: cash credit at `acres × 28,000¢` (`449-454`); thin: cash credit at `acres × 26,000¢` (`500-505`) | source-verified | Pass |
| NAV effect | New structure row `resaleValueCents = establishment cost` (`407`) is summed into the structures bucket (`scoring.ts:584-590`) | source-verified | Pass |
| Failed-establishment rollback | `UNKNOWN_FIELD`, `UNKNOWN_PRODUCT`, `PRECONDITION_FAILED`, `FIELD_OCCUPIED`, `INSUFFICIENT_FUNDS` all return before mutation (`perennial-blocks.ts:335-359`) | source-verified | Pass |
| Observation | `perennialBlockView.nextTool` switches prune → thin → harvest (`perennial-blocks.ts:1360-1365`); alerts fire when stamps differ from year (`1425-1453`) | source-verified | Pass |

## Arithmetic (1 acre, open_center, seed 42)
- Establishment: `1 × 2,200,000 × 1 = 2,200,000¢` cash out, structure resale `2,200,000¢`.
- Prune: `1 × 28,000 = 28,000¢`; thin: `1 × 26,000 = 26,000¢`.

## Gate verdict
**Pass.** The first material effect is a persisted block record, structure and ledger line, not
a notice. Care stamps are year-indexed and survive the tick.
