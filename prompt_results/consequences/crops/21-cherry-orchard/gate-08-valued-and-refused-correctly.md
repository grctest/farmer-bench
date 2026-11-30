# Gate 08 — Valued and refused correctly (Cherry orchard (`cherry`))

Gate 8 passes only when fruit lots and block salvage consume the same quality, grade, and lien truth with no caller label upgrade and no weak-outlet laundering.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Fruit lots tested at every outlet against the same truth | src/farmbench/engine/perennial-blocks.ts#sellPerennialFruitLot |
| Registration/availability predicate | Sale gated by lien and invalid-sale guards only | src/farmbench/engine/perennial-blocks.ts#lienSaleGuard |
| Handler | MISSING — only lien and invalid-sale guards exist; no quality refusal, cold-chain, or disposal path | MISSING — buyer refusal, cold-chain, and disposal gate for low-grade fruit lots in src/farmbench/engine/perennial-blocks.ts |
| Engine mutation | Book value from the quality-adjusted grade; no cooler or decay seam | src/farmbench/engine/perennial-blocks.ts#perennialQualityFactorForField |
| Scheduler/Night caller | No Night repricing or spoilage | src/farmbench/engine/perennial-blocks.ts#sellPerennialFruitLot |
| Persisted state | Lot `FRUIT-<fieldId>-<year>`; structure `PERENNIAL-<fieldId>` | src/farmbench/engine/perennial-blocks.ts#blockStructureId |
| Observation/alert | MISSING — no cold-chain or disposal observation for fruit lots | MISSING — fruit cold-chain and disposal observation |
| Recovery action | No relabel recovery; grade follows the lot | src/farmbench/engine/perennial-blocks.ts#sellPerennialFruitLot |
| Buyer/disposal gate | Lien blocks encumbered sale; quality refusal unverified at every outlet | src/farmbench/engine/perennial-blocks.ts#lienSaleGuard |
| Ledger/NAV settlement | One cash posting per sale; removal at resale basis only | src/farmbench/engine/ledger.ts#postLedgerEntry; src/farmbench/engine/scoring.ts#computeNav |

Verdict: Not functional

Evidence class: source-verified
