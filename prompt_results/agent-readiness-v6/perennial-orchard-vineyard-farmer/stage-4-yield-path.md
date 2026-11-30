# Stage 4 — Yield path

Audit frame: `--seed 1` (recorded, not executed) · `standard` · default opening · 365 days. Evidence **source-verified** unless labelled; runtime not re-probed.

Stage verdict: **Fully functional by source** (F17-02 re-verified fixed).

## Scope

Compare `record_block_yield` with `harvest_perennial_block`; bounded annual history, duplicate-year rejection, juvenile gate, quality factors, and whether caller-entered yield creates economic value without a live producer.

## Evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | Both tools registered once; `record_block_yield` passes `advisory=true`. | `src/farmbench/tools/registry/perennial-blocks.ts:337-396` / `:397-436`; `yieldScore` validation at 406-415 | source-verified | Pass |
| Reachable | Block present; `yieldScore` finite [0,1]; duplicate-year guard. | `perennial-blocks.ts#recordBlockYield:425-454` | source-verified | Pass |
| Executed | Advisory observations appended to bounded history; never consume the real harvest record. | `perennial-blocks.ts:432-454`; `perennialBlockFactor:729` | source-verified | Pass |
| Effective | `perennialBlockFactor` filters `entry.advisory !== true`, so caller yield cannot create value (F17-02 fixed). | `perennial-blocks.ts:720-729` | source-verified | Pass |
| Observable / recoverable | Advisory status returned in result data; invalid score → `PRECONDITION_FAILED`. | `registry/perennial-blocks.ts:415` | source-verified | Pass |
| Settled / durable | History bounded; no cash/ledger effect from advisory record. | `state/invariants-extra.ts#assertExpansionState` | source-verified | Pass |
| Repeatable / economical | Annual history repeatable; economic value requires real harvest (F17-01 for named crops). | README.md | committed-artifact | Not verifiable |

## Complete trace

- **Public tool / action and schema:** `record_block_yield` (`yieldScore`, advisory), `harvest_perennial_block`.
- **Registration / availability predicate:** block present; score validated.
- **Handler:** advisory observation written; real harvest separate.
- **Engine mutation:** history record appended; no inventory/cash mutation.
- **Scheduler / Night caller:** none for advisory record.
- **Persisted state / invariants:** bounded annual history; duplicate year rejected.
- **Observation / alert:** advisory flag in result data.
- **Ledger / NAV / settlement:** none from advisory yield.

## Positive path

Record an advisory yield with a valid score; assert it appears in history but does not change value or cash.

## Negative / guard path

Submit a non-finite/out-of-range score; assert `PRECONDITION_FAILED` with unchanged state.

## Findings raised in this stage

None (F17-02 re-verified fixed). See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence caveat

Source-only at `b170effb`; runtime **not re-probed**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/lender.ts#recordWarehouseReceipt`, `src/farmbench/engine/lender.ts#hasWarehouseReceipt`, `src/farmbench/engine/lender.ts#warehouseReceiptKey`. Historical stage analysis above is retained; no runtime probe was run.
