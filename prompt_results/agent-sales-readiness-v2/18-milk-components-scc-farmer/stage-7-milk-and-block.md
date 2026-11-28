# Stage 7 — Milk and block

Design intent: milk and block products must be real saleable outputs with settled value.

Current source: `milkAndBlock` (`engine/dairy-operations.ts:461`) is a single gate owning block reasons; live callers are `livestock-cohorts.ts:995`, `tools/livestock/registry-livestock.ts:1285` and `registry-livestock-sales.ts:763`. The sale path settles `milk_extracted` and block products through `sell_product` (`markets.ts:654`) with component/SCC pricing (`registry-livestock-sales.ts:947-990`).

Verdict: **works** — both products are gated and settled, not cosmetic labels. [source-verified]
