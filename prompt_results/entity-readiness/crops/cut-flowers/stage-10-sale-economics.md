# Stage 10 — Sale economics by florist grade and bunch price (`cut_flowers`)

## Stage question
Does every outlet price persisted bunch truth, does grade A earn strictly more than B/C/cull, and can no caller inject a price or lift cull to A?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|------|---------|----------------|-------|
| Exposed | Pass | source-verified | `sell_direct`, `settle_florist_demand`, `get_flower_enterprise_budget` |
| Reachable | Pass | source-verified | requires cooler + inventory + grade |
| Executed | Pass | source-verified | handlers call settlement helpers |
| Effective | Pass | source-verified | grade discounts reach cash |
| Observable & recoverable | Pass | source-verified | refusal codes + enabling tools |
| Settled & durable | Pass | source-verified | ledger posting, cash balance |
| Repeatable & economical | Partial | source-verified | demand cap limits repeatability (stage 13) |

## Evidence matrix

| Claim | Exact location | Class | Verdict |
|-------|----------------|-------|---------|
| Grade haircuts A<B<C<cull | `src/farmbench/engine/grade-discounts.ts:61-64` (`florist_a:0`, `b:0.08`, `c:0.22`, `cull:0.65`) | source-verified | true |
| Settlement uses lot truth | `src/farmbench/engine/market-sale-paths.ts:474-560` (`settledLotPriceCents`), `:368` (`GRADE_DISCOUNTS`) | source-verified | true |
| Persisted grade authority | `src/farmbench/engine/flower-quality.ts:240-255` (`persistedFlowerSaleGrade`) | source-verified | true |
| Florist settlement prices by grade | `src/farmbench/engine/flower-enterprise.ts:313-366` | source-verified | true |
| Caller price ignored | `src/farmbench/tools/registry/diversification.ts:626-634` (`ignoredArgs` includes price/headroom) | source-verified | true |
| Cull-only inventory refused at florist | `flower-enterprise.ts:324-329` (`QUALITY_REFUSED`, enabling `sell_direct`) | source-verified | true |
| Florist + cull channels | `src/farmbench/catalog/data/markets/markets.json:104-132` (`florist_direct` accepted a/b/c; `flower_cull` accepted cull, −60%) | committed-artifact | true |
| Cooler gate at sale | `src/farmbench/tools/registry/market-channels.ts:683-700` | source-verified | true |
| Lien + moisture gates | `market-channels.ts:716-760` | source-verified | true |
| Spot is bushel-only (flowers rejected) | `src/farmbench/tools/registry/markets-tool-sell-spot.ts:136-149` | source-verified | true |
| Per-bunch market unit | `src/farmbench/engine/markets.ts:255-256,382-394` | source-verified | true |

## End-to-end trace
`sell_direct`/`settle_florist_demand` → channel/grade gate → `flowerCoolingGate` → `settledLotPriceCents(grade, marketPrice)` → revenue → `postLedgerEntry` cash/crop_sales → `finance.cashCents` → NAV via inventory+ledger.

## Source-verified specifics
- A cull bunch cannot be relabeled: grade comes from the persisted lot snapshot, and cull-only inventory is refused at the florist with an enabling tool.
- The oilseed/spot bushel path explicitly rejects a flower bunch (`FLOWER_BUNCH_ONLY`/`NON_BUSHEL_LOT`).

## Gaps
- None material; economic scale is stage 13.
