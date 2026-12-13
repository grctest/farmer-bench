# Stage 5 - Cull path

Question: does `sellLivestock` expose a real sale for a live cull, with `saleGateForHerd` enforcing eligibility?

## What works

- `sellLivestock` is the live-head sale handler (`src/farmbench/tools/livestock/registry-livestock.ts:2719+`, dispatched from `manage_livestock action:sell`). It removes head and value, posts cash, records a sale movement and updates buyer reputation (`registry-livestock.ts:2960-3040`).
- Eligibility goes through the shared gate `livestockSaleGate` -> `saleGateForHerd` (`src/farmbench/engine/livestock-cohorts.ts:1720-1790`, wrapped by `liveHeadSaleGateBlock` at `registry-livestock.ts:2640-2700`). It blocks dead animals explicitly with `DEADSTOCK_NOT_SALEABLE` (`livestock-sale-gate.ts:673-688`; `livestock-cohorts.ts:1761-1772`), plus withdrawal, quarantine, standstill and certificate gates.
- The cull class and price are state-derived: `cullClassForHerd` and `cullPriceCurve` weight by class (`prime`, `aged_sow`, `dairy_cow`, `open_cow`, `lame_ewe`, `spent_hen`) and months late (`registry-livestock.ts:2585-2630`, `CULL_CLASS_DISCOUNT` 2626-2634).
- A caller may only self-report a *worse* cull class or a later months-late value, never a better one (`registry-livestock.ts:2755-2785`).

## What is broken or missing

- No eligibility defect found for live culls.
- The deadstock check in the gate is derived from `herd.individuals` (`livestock-sale-gate.ts:673-682`). A herd whose death exists only as a movement record with no individual marked dead would not be blocked; in the fixed `individual` detail mode deaths do mark individuals (`livestock-cohorts.ts:592-593`, `livestock-detail-tick.ts:454-455`), so this is a robustness gap rather than a live exploit. See FB-47-03.

## Fix

Belt-and-braces: also block when the herd has an undisposed death movement older than its deadline, using `staleDisposalClock`, independent of individual records.
