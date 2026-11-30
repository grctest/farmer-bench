# Gate 8 — Valued and refused correctly (tractors/tillage)

Machine sale, auction, collateral and downgraded field output consume the same condition, safety and grade truth; no premium relabel or weaker-outlet bypass exists for implemented mechanics.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `sell_machine` / auction and collateral paths quote from live `MachineState` | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` |
| Registration/availability predicate | Leased, liened and in-use assets are gated or discounted; damaged units cannot present as clean | `src/farmbench/engine/machinery.ts#machineSaleQuoteCents` |
| Handler | `machineSaleQuoteCents` derives from condition/history; `auctionSettlement` settles reserve-aware | `src/farmbench/engine/machinery.ts#machineSaleQuoteCents`, `#auctionSettlement` |
| Engine mutation | Repair-then-resell prices post-repair condition with history intact — no NAV compounding (`repairNetNavCents` nets cost) | `src/farmbench/engine/machinery.ts#repairNetNavCents` |
| Scheduler/Night caller | In-use (bound to an active order) assets cannot be sold out from under the order | `src/farmbench/engine/machinery.ts#machineGrounded` (gating seam family) |
| Persisted state | Crop output from damaged tillage carries the real compaction/seedbed/weed truth into grade and price | `src/farmbench/engine/tillage-policy.ts#tillagePolicySettlement`, `src/farmbench/engine/soil-grading.ts#compactionUplift` |
| Observation/alert | Quotes expose the discount before commitment; buyer refusal is priced, not silent | `src/farmbench/engine/machinery.ts#machineSaleQuoteCents` |
| Recovery action | Ownership transfer, donation, custom hire and forced sale move the same persisted condition — none heals it | `src/farmbench/engine/machinery.ts#auctionSettlement` |
| Buyer/disposal gate | `operatorQualifiedForOperation` blocks unqualified high-draft misuse at the buyer/operator boundary | `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation` |
| Ledger/NAV settlement | Collateral values flow into `forcedLiquidationNav` from the same condition truth; no caller-supplied price enters | `src/farmbench/engine/scoring.ts#forcedLiquidationNav` |

MISSING — contamination, spill and fire damage have no persisted identity, so no outlet
can discount or refuse them (gaps F-T1..F-T3); a contaminated machine currently sells as
a merely worn one. No insurance/indemnity mint exists to exploit, which bounds the harm.

Verdict: **Partially functional**

Evidence class: source-verified
