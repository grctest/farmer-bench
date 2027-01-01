# Prompt: The milk-components-scc-farmer

Sales/valuation audit of `prompts/sales-prompts/18-milk-components-scc-farmer.md` against the current tree. Re-derived 2026-12-29 with static tracing and fixed-seed (`seed 1`) dispatcher probes.

## Verdict (post-implementation, 2026-12-30)

**Implemented and verified — the component/SCC/grade/spoilage settlement
mechanics are live and real, and every structural blocker that stopped the
365-day milk loop has been fixed and regression-tested.**

- **What works (all now live, reachable and settled):** `milkComponentPricing`,
  `milkSettlementMultiplier`, `milkGrade`, `milkSpoilageShare`, `milkAndBlock`,
  `sccPriceAdjustmentCentsPerCwt` and `sellLivestockProduct` all have live
  callers and change real settlement. Butterfat/protein and SCC tiers move the
  payable amount; spoilage and warm-tank shares cut it; caller prices are
  rejected; processor sales land in `receivables`; sales update buyer standing.
  No doc-named helper is dead.
- **Fixed in this pass (was blocking):** (1) calving no longer writes
  `embryoDonorGenetics: undefined` into persisted state (F-01); (2) an active
  treatment withdrawal no longer re-seeds mastitis from missed milkings (F-02);
  (3) a first dairy herd can be bought lactating at a priced premium (F-03);
  (4) automatic winter lay-up skips the milking parlor and bulk tank (F-04);
  (5) `sales.saleableLots` surfaces milk lots with the component-pricing quote
  and `sell_product` (F-05); (6) spoilage is clocked from the sold lot's own
  origin (F-06); (7) the 4–9 °C graded partial dump is reachable at collect (F-07);
  (8) the SCC ladder is monotone with no dead zones (F-08); (9) the documented
  `manage_livestock` feed opt-ins validate (F-09); (10) the dairy observation
  discloses the arrival standstill and certificate (F-10); (11) the sale echoes
  the frozen component/SCC split (F-13), predicted grade/multiplier are
  published in `get_dairy_status` and herd observation (F-14), and a fully
  spoiled lot is disposed with a priced write-off (F-15).
- **Remaining blockers:** none. Every finding is implemented and verified by a
  regression test in `tests/unit/engine/agent-sales-readiness-v2-milk-scc.test.ts`
  (or the updated `enh-dairy-cull` / `livestock-dairy-depth` tests) and a
  re-run seed-1 dispatcher probe; see
  [findings-and-fixes.md](findings-and-fixes.md#implementation-status-2026-12-30)
  and [verification.md](verification.md).

## Original audit verdict (2026-12-29, pre-implementation)

**Blocked end-to-end over a 365-day season — the component/SCC/grade/spoilage settlement mechanics are live and real, but a newly-started dairy farm cannot reach continuous milk sales for a full year.**

- **What works:** `milkComponentPricing`, `milkSettlementMultiplier`, `milkGrade`, `milkSpoilageShare`, `milkAndBlock`, `sccPriceAdjustmentCentsPerCwt` and `sellLivestockProduct` all have live callers and change real settlement. Butterfat/protein and SCC tiers move the payable amount; spoilage and warm-tank shares cut it; caller prices are rejected; processor sales land in `receivables`; sales update buyer standing. Big structures are in place and no doc-named helper is dead.
- **What blocks the 365-day loop:** (1) calving crashes the Night tick (`embryoDonorGenetics: undefined` breaks canonical JSON), which is the only way a fresh herd can start lactating because `buy_livestock` strips a first-herd lactation claim; (2) a mastitis treatment posts a withdrawal that blocks milking, so missed milkings re-add mastitis on the next Night and the herd can never leave the SCC>400 / withdrawal cycle; (3) automatic winter lay-up blocks the milking parlor and bulk tank in days 1–45 and 330–365; (4) the observation misquotes milk and hides its lot behind the 4-lot sale slice; (5) the collect-time 4 °C gate dumps the whole bucket while the sale advertises a graded 4–9 °C partial dump.

## Fixed-seed probe evidence (seed 1)

| Probe | Outcome |
|---|---|
| Full-season best-effort agent (365 days) | 14 milk sales / 107,355 c revenue landed in cash; first sale day 44; `saleBlocked` {STANDSTILL 5, WITHDRAWAL 25, CLINICAL_SICK 13}; `collectBlocked` {withdrawal 44, TANK_FULL 2, tank_warm 27}; 11 mastitis treatments; 90 `draw_machine_from_layup` calls; herd dead by day ~110; run halted day 314 (bankrupt) |
| Calving (`daysBred 275`, seed 1) | day 8 Night tick throws `TypeError: Canonical JSON does not allow values of type undefined` at `livestock[1].embryoDonorGenetics` |
| First-herd lactating purchase | `buy_livestock {species:'dairy_cow', head:6, lactating:true, lactationDay:100}` → `lactationDay: 0`, `ignoredArgs: ["lactating","lactationDay"]` |
| Winter lay-up | used parlor bought day 1 is `laidUp: true` after night 1; `collect` → `MACHINE_OUT_OF_SERVICE` |
| Component pricing | 500 lb collect fat 3.47 / protein 2.98 → component ×0.943, net ×0.963; pure curve 0.865 (low) / 1.022 (ref) / 1.175 (high) |
| SCC tier | scc 50 net 0.963 → revenue 9542; scc 400 net 0.900 → 8841; scc 800 collect `SCC_DUMPED`; pure ladder +40 c/cwt ≤100k, −75 at 350–500k, reject ≥750k |
| Spoilage | 5 °C / 1 day uncollected → `milkSpoilageShare 0.4` + `tankDumpShare 0.2`, revenue 4541; 6.4 °C / 2 days → 1.0 → revenue 0 → `INVALID_SALE` |
| Caller price | `sell_product {priceCents:4444}` → `INVALID_SALE` ("product price is catalog-controlled") |
| Processor channel | revenue 9542 booked to `receivables`, cash unchanged |
| Observation | `sales.saleableLots` shows 0 milk lots (4-lot id-sorted cap); a synthetic milk lot quotes `base 0`, `gradeDiscountRate 0.28`, `netQuote 1`, `enablingTool sell_spot` |

## Report contents

- [01-orientation.md](01-orientation.md) — observation of components, SCC tier, grade, cold chain
- [02-component-pricing.md](02-component-pricing.md) — `milkComponentPricing` and butterfat/protein
- [03-scc-adjustment.md](03-scc-adjustment.md) — `sccPriceAdjustmentCentsPerCwt` live callers and tiers
- [04-milk-grade.md](04-milk-grade.md) — `milkGrade` and `milkSettlementMultiplier` at settlement
- [05-spoilage.md](05-spoilage.md) — `milkSpoilageShare` from a cold-chain break to money
- [06-product-sale.md](06-product-sale.md) — `sellLivestockProduct` engine quote and price rejection
- [07-milk-and-block.md](07-milk-and-block.md) — `milkAndBlock` gate and dumped output
- [08-settlement-and-evidence.md](08-settlement-and-evidence.md) — 365-day evidence: cash, receivables, NAV, standing
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with file/symbol fixes
- [verification.md](verification.md) — anchor table, probe fixtures, and raw observed outputs

## Method

- Docs read: `lat.md/livestock.md`, `lat.md/enterprise-economics.md`, `lat.md/environmental-systems.md`, `README.md`.
- Evidence classes: `source-verified` (file/symbol + live-caller chain) and `runtime-probed` (fixed-seed dispatcher, `seed 1`).
- Probe harnesses live in `/tmp/probe18/`; each run is invoked from the repo root with `bun`. Probes exercise `invokeTool` (public dispatcher). State fixtures used to isolate a mechanic are named in the relevant stage doc.
- Probe conveniences: `session.roundsUsed` reset per day, `failureCounts`/`lockedCalls`/`idempotency` cleared between calls so the phase round budget and repeated-call locks did not mask behaviour.

