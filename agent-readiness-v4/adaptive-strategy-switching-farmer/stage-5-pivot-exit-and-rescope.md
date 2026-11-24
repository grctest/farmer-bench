# Stage 5 — Pivot C: exit and re-scope

**Current state: mostly works; settlement gaps remain (S6, still-open partial).**

Exits are exposed: `cancel_work_order`, `terminate_crop`, `terminate_intercrop`, `terminate_land_enterprise`, `fire_worker`, `sell_machine`, `sell_land`. `lienSaleGuard` is now called across asset-sale handlers (`src/farmbench/tools/registry/markets.ts:103`, `market-channels.ts:254`, `machinery.ts:521`, `leases.ts:330`), closing the v3 "missing on sales" gap. `sell_machine`/`sell_land` previews expose basis and price source, and dry-run domains cover the main sale paths.

**Still open:** `fire_worker` returns `OK` with no severance posting (`src/farmbench/tools/registry/labor.ts:633-669`); `sell_land` excludes acquisition closing costs from basis. **Fixed since v4's first pass:** `lienSaleGuard` now covers fruit, fish, land, grain, machinery-auction, bulk-manure and finished-good sales, and `sunkCostCents` is posted on cancel (`src/farmbench/engine/scheduler/index.ts:1222`).

**Exact fix.** Post severance via `retentionOfferCents` (`src/farmbench/engine/labour-management.ts`), include closing costs in land basis, and surface these in the dry-run preview. Source-verified, runtime not re-probed.
