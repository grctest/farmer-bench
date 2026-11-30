# Stage 6 — Exit

Audit frame: `--seed 1` (recorded, not executed) · `standard` · default opening · 365 days. Evidence **source-verified** unless labelled; runtime not re-probed.

Stage verdict: **Fully functional by source**.

## Scope

`remove_perennial_block`; field release, structure removal, salvage cash/ledger basis, repeat establishment without duplicate ids or residual NAV.

## Evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | One registration with field/block args. | `src/farmbench/tools/registry/perennial-blocks.ts:437-460` | source-verified | Pass |
| Reachable | Block must exist; field state must carry the block record. | `perennial-blocks.ts#removeBlock`; `state/field-state.ts#PerennialBlockState` | source-verified | Pass |
| Executed | Handler removes block and structure, posts salvage through ledger. | `perennial-blocks.ts#removeBlock`; `ledger.ts#postLedgerEntry` | source-verified | Pass |
| Effective | Field becomes plantable again; no residual block value in NAV. | `crop-valuation.ts#perennialStandValueCents`; `scoring.ts#computeDetailedNav` | source-verified | Pass |
| Observable / recoverable | Removal result reports salvage basis; no orphaned structure. | `registry/perennial-blocks.ts:437-460` | source-verified | Pass |
| Settled / durable | Salvage posted once; ids released; invariants hold. | `state/invariants-extra.ts#assertExpansionState` | source-verified | Pass |
| Repeatable / economical | Re-establish structurally available; profitability not probed. | README.md | committed-artifact | Not verifiable |

## Complete trace

- **Public tool / action and schema:** `remove_perennial_block` (`fieldId`).
- **Registration / availability predicate:** block present.
- **Handler:** `removeBlock` clears field block state and structure.
- **Engine mutation:** field/structure/ledger persisted.
- **Scheduler / Night caller:** none.
- **Persisted state / invariants:** no duplicate ids or residual NAV.
- **Observation / alert:** field status shows no block after removal.
- **Ledger / NAV / settlement:** salvage basis from structure/lien state; cash posted once.

## Positive path

Remove an established block; assert field released, structure removed, salvage posted once and NAV reduced.

## Negative / guard path

Remove a nonexistent block; assert typed rejection with unchanged field/ledger.

## Findings raised in this stage

None. See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence caveat

Source-only at `b170effb`; runtime **not re-probed**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/lender.ts#recordWarehouseReceipt`, `src/farmbench/engine/lender.ts#hasWarehouseReceipt`, `src/farmbench/engine/lender.ts#warehouseReceiptKey`. Historical stage analysis above is retained; no runtime probe was run.
