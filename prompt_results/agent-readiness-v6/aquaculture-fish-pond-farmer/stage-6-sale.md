# Stage 6 - Sale

Verdict: **Partially functional**.

Goal: `sell_fish` honours the requested lot, enforces the lien guard, consumes integer pounds exactly, prices from health-derived grade, and posts cash once.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Tool | `sell_fish` (`src/farmbench/tools/registry/crop-animal-expansion.ts:660`), phase `M/A/E` | source-verified |
| Engine | `sellFish(state, quantityLb, clock)` (`src/farmbench/engine/animal-enterprises.ts:1550`) - **no lotId parameter** | source-verified |
| Lot selection | FIFO across every `fish` lot in `lb` (`:1558-1624`); the tool comment states the caller lot id is ignored (`crop-animal-expansion.ts:669-671`) | source-verified |
| Quantity | positive safe integer pounds (`:1555`), exact per-lot consumption | source-verified |
| Lien guard | `fishLienSaleGuard` called in the **tool wrapper** (`crop-animal-expansion.ts:672`), not in `sellFish` | source-verified |
| Price | `fishProvisionalPrice()` catalog provisional row, `FISH_GRADE_MULTIPLIER`, `settledLotPriceCents` - no caller price | source-verified |
| Grade | lot grade (default US No. 1), health-derived at harvest via `fishGrade` | source-verified |
| Cash | one balanced `cash`/`livestock_sales` posting, then `finance.cashCents` from the ledger (`:1625-1645`) | source-verified |
| Dead-lot block | if any fish lot has zero quantity or grade `dead`, the **whole** sale is refused `DEAD_FISH_NOT_SALEABLE` with `enablingTool: 'harvest_fish_pond'` (`:1562-1575`); no disposal path exists | source-verified |

## Gate results

- Exposed/reachable: pass.
- Executed: pass - one posting, integer pounds.
- Effective: **partial** - requested lot identity is not honoured (F14-04), and one dead lot blocks all healthy lots with an enabling tool that cannot remediate (F14-05).
- Observable: pass - codes returned.
- Lien: pass on the tool path; the engine export itself can bypass it (F14-06).
- Settled/durable: pass - one ledger posting.

Findings: F14-04 (Medium, retained), F14-05 (Medium), F14-06 (Low).
