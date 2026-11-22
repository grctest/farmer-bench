# Stage 2 — Balancing: mineral doses with measurable recovery

## Intended behavior (from lat.md)

"mineralBalancingDose corrects deficiencies" and "sheep on sheep-mineral clear deficiency with zero copper risk" (`lat.md/livestock-systems.md#Nutrition and growth`). The intended loop is: a covered herd eats one extra daily need overnight to clear its oldest real deficiency flag; supplementation consumes a priced inventory lot and refills the reserve (`src/farmbench/engine/livestock-nutrition.ts:94-132,218-242`).

## What works now (seed-1 probe)

- Both SKUs are catalog `feed` products (`src/farmbench/catalog/data/products/feed.json`) and are orderable through the public `order_input` tool (`product` arg): seed-1 probe landed `sheep-mineral` at 240 c/kg and `mineral-mix` at 200 c/kg into inventory lots `L-PO-…` on the next morning delivery (`src/farmbench/tools/registry/inputs.ts:30-50`).
- `manage_livestock` action `minerals` (aliases `mineral`, `mineral_supplement`, `supplement_minerals`) is exposed (`livestock:M/A/E`, gated on herd existence) and settles fully: lot quantity/value reduced, `herd.minerals.inventoryKg` raised, `lastSupplementedDay` stamped, flags cleared (+0.5 health), chain-audit row written (`src/farmbench/tools/livestock/registry-livestock-followups.ts:471-536,628-651`, action table 1038-1041).
- **Measurable recovery is real for the readout.** Probe: set `['copper','selenium']`, dose 4 kg `sheep-mineral` → flags `[]`, inventory 4 kg, `daysOfCover: 25`. Then set `['selenium']` *after* dosing → before Night `[selenium]`, after Night `[]` with a `MINERAL_BALANCED` notice. This is `applyMineralTick` → `mineralBalancingDose` firing at Night when reserve ≥ 2× daily need (`src/farmbench/engine/livestock-tick.ts:190-212`, `src/farmbench/engine/livestock-nutrition.ts:100-132,225-242`).

## What is broken or missing now

- **"Recovery" is flag deletion, not biological recovery.** Cleared flags are not consumed by any health, mortality, condition, or production function (grep of `deficiencyFlags` shows only `livestock-nutrition.ts`, the tick, and state/invariants). The +0.5 health bonus is the only real effect and is capped at 100. (MC-01)
- **Deficiency flags must be supplied by the caller.** There is no diagnostic that derives them; see Stage 1 / MC-04. The agent effectively grades its own homework.
- **Night balancing silently depends on reserve size.** `mineralBalancingDose` requires `inventoryKg ≥ dailyNeed × 2`; a herd dosed exactly to cover ~1 day never clears flags at Night and only sees the `minerals low` warning. This is documented but not surfaced as a pre-dose hint in observation. (MC-04)

## Exact fixes

1. Make deficiency flags economically real: consume them in `dailyMortality` / `conditionDrift` / growth or production multipliers (e.g. a selenium/copper deficiency reduces gain or raises mortality), so clearing them changes head/NAV. Reference the existing `mineralDeficiency` helper (`src/farmbench/engine/livestock-depth.ts:153`) as the severity source.
2. Replace the blanket `cleared=['all']` default in `mineralsFollowup` (`src/farmbench/tools/livestock/registry-livestock-followups.ts:526-530`) with a real per-flag reconciliation against the dosed SKU's mineral profile; a `sheep-mineral` dose should clear copper/selenium appropriately rather than every label.
3. Add `daysOfCover` and a "covers ≥2 days?" hint to the observation mineral slice (Stage 1 fix 1) so agents know whether the Night balancing dose will fire.
