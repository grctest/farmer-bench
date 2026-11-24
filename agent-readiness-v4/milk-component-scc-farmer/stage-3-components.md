# Stage 3 — Components (v4)

**Intended behavior (lat.md).** Fat/protein are derived from udder health and lactation stage, priced against Class III bases with premium/penalty gates, and visible before sale (`lat.md/livestock.md#Dairy and processing`).

**Works now.** `deriveMilkComponents` (`src/farmbench/engine/dairy-operations.ts:450-478`) produces fat/protein from lactation day, SCC and mastitis. `milkComponentPricing` → `milkSettlementMultiplier` (`:487-530,557-583`) applies one component multiplier against the Class III base (`:480-484`) plus the calibrated SCC adjustment (`src/farmbench/engine/calibrated-livestock.ts:159-224`); `collect` computes it at `src/farmbench/tools/livestock/registry-livestock.ts:784-792`, and settlement applies it once through `milkSettlementValueCents` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:687-695`). Components are now persisted (`livestock-tick.ts:1160-1161`) and returned by `milk_test`/`get_herd_status`; the v3 M3 crash/invisibility is closed. Per-cow components were added to `PerCowMilk` (`src/farmbench/engine/livestock-cohorts.ts:998-999,1064-1065`).

**Broken / missing.** Components remain a deterministic *output*, not an agent decision (M11): no tool accepts fat/protein targets, so the "component specialist" can only avoid degradation. `milk_test` still omits the real tank from `dairyPerCow` (M4, `observability.ts:592`), so per-cow dumped-lb figures can be optimistic when the tank is warm. The premium fat gate (≥3.5%) is reached automatically late in lactation rather than by a management choice.

**Exact fixes.** Pass the real tank at `observability.ts:592`; either document the persona as a component protector in `lat.md/livestock.md` or add a bounded priced component-management lever (M11).
