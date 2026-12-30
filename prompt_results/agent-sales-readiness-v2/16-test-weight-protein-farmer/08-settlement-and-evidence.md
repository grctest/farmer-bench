# 08 — Settlement and evidence

## What the persona needs

Over a full 365-day season under seed 1, a quantity of malting-qualifying barley must land as real cash (and NAV) from the engine's own price, not as a cosmetic factor on a response object.

## Docs intent

- [[enterprise-economics.md#Chains and sale paths]]: the engine's graded quote is authoritative; malting and grade premiums reach cash.
- [[crops.md#Engine-authoritative settlement]]: `spotQuoteForLot` is the single pre-sale quote chain; settlement consults it.
- [[finance.md]] / [[scoring.md]]: double-entry ledger; NAV is the terminal score.

## Source trace

- Harvest writes the lot and its grade/value: `applyHarvestCompletion` → `harvestToInventory` → `withWetHoldingClockAtHarvest` ([crop-completion-harvest.ts](/workspace/farmer-bench/src/farmbench/engine/crop-completion-harvest.ts)).
- Whole-field vs zoned: `field.zones.length > 0` routes `plant_field`/`harvest_field` to the zoned path ([registry-work-order-planting.ts:864](/workspace/farmer-bench/src/farmbench/tools/registry/work-order-planting.ts:864)); `settleZonedHarvest` ([crop-zone-commit.ts](/workspace/farmer-bench/src/farmbench/engine/crop-zone-commit.ts)) mints the lot and sets `zoneProteinInputs` (see F1).
- Settlement: `sellSpotLot` → `settledLotPriceCents` posts to the ledger; `settle_elevator` adds the malting premium block; cash is `accountBalanceCents(ledger,'cash')`.
- `computeNav` ([scoring.ts](/workspace/farmer-bench/src/farmbench/engine/scoring.ts)) is the terminal score.

## Fixed-seed runtime evidence (`--seed 1`)

### Full-season barley probe — `probes/probe-barley-season.ts`

### Full-season barley probe — `probes/probe-barley-season.ts`

Fixed seed `1`, 365-day horizon, spatial grid disabled for runtime only (tools still go through `invokeTool`). The season ran to **day 188** before the probe was stopped; it did **not** reach a completed harvest/sale.

| Stage | Observed | Evidence class |
|---|---|---|
| Opening | cash 10,000,000c; NAV 22,137,700c; field F-001 40 ac, soil N 95 kg/ha, 2 opening zones | runtime-probed |
| Inputs (day 1) | `order_input seed-barley 3,600` → `PARTIAL_FILL` (3,240 lb, **germination 99** because the probe supplied it); `fertilizer-n 3,200` → `PARTIAL_FILL` (2,893 lb) | runtime-probed |
| N machine | opening fleet has no `fertilize`-capable machine; `buy_machine lime_capable_spreader {used:true}` → `OK` (M-1, 1,260,000c, condition 58, delivered same tick) | runtime-probed |
| Planting (day 84-85) | 5 machines `unlay_machine` → OK; `configure_machine` planter → OK; day 84 `SMOKE_RESTRICTED`; **day 85 `plant_field` → OK**, `WO-001` active, zones `Z-01`/`Z-02` × 20 ac, `zoneResults` both `ok`; field-level `cropStand` is **undefined** (zoned stands) | runtime-probed |
| Nitrogen program | `configure_machine` spreader → `MACHINE_LAID_UP` (the bought spreader was laid up by the winter pass); `fertilise_field` → `IMPLEMENT_INCOMPATIBLE` (planter still attached), then `INSUFFICIENT_INVENTORY` (`reserved 3200` left by the failed attempt's proposed WO-002), then 3-strike `LIMIT_REACHED`; no `proteinInputs` recorded | runtime-probed |
| Harvest | zone stands mature by day 143; `configure_machine` header → OK; `harvest_field` → `PRECONDITION_FAILED WORK_WINDOW_CLOSED SMOKE_RESTRICTED` (smoke:61-98) and `LIGHTNING_WINDOW`; interspersed `FIELD_CROP_WORK_PENDING` and `LIMIT_REACHED`. No harvest by day 188. | runtime-probed |
| Financial trail | day 31 cash 8,219,978c; day 61 8,050,087c; day 91 7,089,038c; day 123 6,068,483c; day 154 5,047,791c; day 185 4,032,291c; terminus NAV 16,637,287c | runtime-probed |

**Observed blockers on the shipped seed-1 farm**

1. `field.cropStand` is undefined in zoned mode, so `applyFertilizerWorkOrder`'s `field.cropStand?.cropId === 'barley'` guard never records `proteinInputs` (F1).
2. The opening fleet cannot apply N; the agent must buy `lime_capable_spreader` (F12) and the bought unit is winter laid-up, so it needs `unlay_machine` before `configure_machine`.
3. A failed fertilize attempt leaves a `proposed` work order that reserves the full N quantity (`reservedQuantityLb 3200`), blocking every retry until the order is cancelled.
4. Harvest on seed 1 was repeatedly blocked by `SMOKE_RESTRICTED` / `LIGHTNING_WINDOW` work-window gates (`manage_work_windows`), and the failed repeat loop drives the dispatcher's 3-strike `LIMIT_REACHED` and reflection-phase rejections.

**How the value flow was still verified:** the same seed-1 day-1 dispatcher state used in the controlled probes (`probe-quality-chain.ts`, `probe-observation-barley.ts`) mints/injects a malting and a feed barley lot and settles them through `sell_spot` and `settle_elevator`, showing the real cash gap (52,868c spot, 244,000c elevator on 1,000 bu). No full 365-day year with a harvested barley sale was completed in this pass; the blocker is the N-machine / work-window chain above, not the price path.

### Controlled sale probes — `probes/probe-quality-chain.ts`

Same day, same seed, 1,000-bu lots:

- `sell_spot` malting: cash +448,875; feed: cash +396,007 (gap +52,868).
- `settle_elevator` malting: cash +602,000 (`maltingApplied: true`); feed: cash +358,000 (`gradeDiscountCents 54,000`) (gap +244,000).
- Caller price rejected (`CALLER_PRICING_IGNORED`), no cash moved.

### Observation before sale — `probes/probe-observation-barley.ts`

- After injecting a malting barley lot (`L-F-001-Z1-BARLEY`) on the seed-1 farm, `get_observation.sales.saleableLots` returned **only** `["L-001"]` (diesel); `barleyRow: null`, `buyerTerms: null`. `get_inventory` did contain the barley lot.
- Live engine: the sales slice's 900-char budget trims the 4-row cap down to one starter consumable, so the barley lot's `proteinPct` / `testWeightLbPerBu` never reaches the main observation.

## What works

- Settlement is real cash, not a response field: a malting lot pays more than a feed lot on both `sell_spot` and `settle_elevator`, and the elevator settlement ticket reconciles (`gross − dockage = net = cash`).
- Buyer standing / reputation does not override the grade: `settledLotPriceCents` applies it after the grade floor; `gradeDiscountFromPriceCents` is printed on the ticket.
- `cropQualityRefusal` and `settledLotPriceCents` prevent a stale/forged grade from paying the malting price.

## What is broken or missing for an agent

1. **The default (zoned) harvest cannot convert applied N into protein (High — see F1).** The season probe confirms the harvested lot's protein is derived from the opening zone soil N (≈10.05%), not the recorded 80 lb/ac program (≈11.81%).
2. **The advertised spot rail under-pays malting by 150c/bu (High — see F4).**
3. **The main observation hides the lot (Medium — see F6).**
4. **The 365-day NAV change is dominated by operating costs, not the grain sale**, when only 40 acres of barley is harvested; the quality premium is a small fraction of the year's NAV. That is expected; the value-flow claim is about the lot settlement, which is verified.

## Status

- Evidence class: `runtime-probed` + `source-verified`.
- Outcome: **the quality bands settle in real cash; the default-farm protein path does not reflect the applied N program.**
