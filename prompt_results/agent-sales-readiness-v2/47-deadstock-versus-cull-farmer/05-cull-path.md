# 05 — Cull path: does `sellLivestock` expose a real cull sale, and does `saleGateForHerd` distinguish it from deadstock?

## What the docs promise

`lat.md/livestock.md#Dairy and processing` describes the cull outlets: "the `manage_livestock action:sell` ... state-derived quote in `cullQuoteForHerd` ... the separate `cull_livestock` economic-cull outlet settles at the engine cull value with its transport adjustment." `lat.md/livestock.md#Herds#Herd detail and withdrawal chain` names `saleGateForHerd` as the sale gate.

## Source trace

- **Eligibility and class.** `cullClassForHerd` (`src/farmbench/engine/livestock-cohorts.ts`, imported by `observe-views.ts`) derives `cullClass`/`monthsLate` from persisted state: open cows, high SCC (converted from thousands per mL), low condition, aged layers, lame ewes, broiler weight. `cullQuoteForHerd` (`src/farmbench/tools/livestock/registry-livestock.ts:2625`) turns that into a price.
- **Sale gate.** `liveHeadSaleGateBlock` (`registry-livestock.ts:2690`) calls `livestockSaleGate` (`src/farmbench/engine/livestock-sale-gate.ts`), which calls `saleGateForHerd` (`src/farmbench/engine/livestock-cohorts.ts:1743`). `saleGateForHerd` checks, in order: scoped `animalIds` existence (`ANIMAL_NOT_FOUND`), scoped dead ids via `isDeadAnimal` (`DEADSTOCK_NOT_SALEABLE`), quarantine, optional arrival standstill (via `gateContext`, which no caller passes), then withdrawal (`WITHDRAWAL_BLOCKED` / `COHORT_MIXED_WITHDRAWAL`).
- **Deadstock gate.** After `saleGateForHerd`, `livestockSaleGate` independently filters `herd.individuals` for `status === 'dead' || healthStatus === 'dead'` and returns `DEADSTOCK_NOT_SALEABLE` when found — unscoped sales include all dead rows, scoped sales include matching dead ids.
- **`isDeadAnimal`** (`livestock-cohorts.ts:1491`) returns true for `status === 'dead'`, `healthStatus === 'dead'`, or `status === 'culled'`. The sale path's own removals use `status: 'sold'`, so the `'culled'` branch only matches externally produced records.

## Seed-1 evidence

- **Live cull candidate (high-SCC dairy cow):** unbounded observation `culls` slice reports `cullClass: dairy_cow`, `monthsLate: 0`, `readQuoteCentsPerHead: 63609`, `priceMultiplier: 0.6`. Bounded observation drops it (see 01).
- **`get_cull_quote` disagrees:** returns `price: 111840`, `cullClass: 'prime'`, `enablingTool: 'cull_livestock'` — it never calls `cullClassForHerd`/`cullQuoteForHerd`.
- **Layer cull sale via `manage_livestock action:sell`:** `priceCentsPerHead: 124`, `netRevenueCents: 118`, `cullClass: 'prime'`, `cullClassSource: 'state'`, `commissionBps: 200`, `priceSource: 'cull-value-default'`.
- **Sibling outlet `cull_livestock`:** `priceCentsPerHead: 120`, `payoutCents: 116` on the same herd. It calls `defaultCullPriceCentsPerHead` directly (`animal-care.ts:1085`) with no `cullPriceCurve`, no `welfarePremiumMultiplier`, no commission and no `recordSaleReputation`.
- **Dead individual in table:** both scoped and unscoped `manage_livestock action:sell` returned `DEADSTOCK_NOT_SALEABLE` with cash 0 (`blockedIds: ['H-001-A0001']`).

## Problems

1. **`saleGateForHerd` only detects deadstock through per-head rows** — and the live SEIR detail tick removes dead rows at tick end. It never checks death movements or `uncollectedCarcassCount`, so a carcass with no dead row does not gate a cull sale.
2. **Two cull outlets disagree on value.** `cull_livestock` bypasses the engine cull curve / welfare / commission / reputation; seed-1 layer 120c vs 124c; a prior audit of the same tree found a ~63% mint on a dairy cull.
3. **`get_cull_quote` reads caller state, not herd state** — quotes prime for a `dairy_cow` cull and names the wrong enabling tool.
4. **`culls` is pruned from `get_observation`** — the cull candidate is not discoverable from the main observation.
5. **Scoped deadstock rejection reason is mislabelled** "sale blocked by withdrawal gate" (`livestock-sale-gate.ts` withdrawal branch) even though the code is `DEADSTOCK_NOT_SALEABLE`.

## Fixes

- Make `saleGateForHerd` (or `livestockSaleGate`) consult `uncollectedCarcassCount(herd) > 0` / `deadStockDisposalGate(herd, clock).overdue` so a live carcass blocks sale, not just a residual per-head row.
- Route `cull_livestock` through `sellLivestock` / `cullQuoteForHerd` (or delete the duplicate from `animalCareToolEntries`).
- Replace `get_cull_quote` with `cullQuoteForHerd(state, herd)` and set `enablingTool: 'manage_livestock action:sell'`.
- Add `culls` to `SALES_SLICE_FLOOR`.
- Map the rejection reason by code in `livestock-sale-gate.ts` (`saleGateForHerd` result) so `DEADSTOCK_NOT_SALEABLE` reports the deadstock message.
