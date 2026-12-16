# Stage 4 - Sale gate

Verdict: **Partially functional**.

Goal: `contractReviewBlock` blocks a sale until a fresh review exists, with a specific enabling tool.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Engine | `contractReviewBlock` (`src/farmbench/engine/consultation.ts:1355`) | source-verified |
| Consumers | `src/farmbench/tools/registry/markets.ts:181` (finished-good sale helper), `:765` (sell_forage region), `:1002` (sell_product); `src/farmbench/tools/registry/market-channels.ts:502` | source-verified |
| Refusal shape | returns `{ code, enablingTool, reason }`; call sites forward all three | source-verified |
| Missing outlets | `contractReviewBlock` has **no** call in `src/farmbench/tools/registry/markets-tool-sell-spot.ts` (`sell_spot`) nor `src/farmbench/tools/registry/logistics.ts` (`settle_elevator`) | source-verified (grep) |
| Freshness | block derives from persisted consultation state with `STALE_ADVICE_DAYS` expiry | source-verified |

## Gate results

- Exposed: pass - the gate is engine-side, reached through sale tools.
- Reachable: pass - a stale/missing review produces a block only on covered outlets.
- Executed: pass on covered outlets.
- Effective: **partial** - the two highest-volume grain outlets (`sell_spot`, `settle_elevator`) bypass the review gate, so an agent can route around it (F111-04).
- Observable: pass - the block names its enabling tool.
- Settled/durable: pass.
- Repeatable: pass.

Finding: F111-04 (Medium).
