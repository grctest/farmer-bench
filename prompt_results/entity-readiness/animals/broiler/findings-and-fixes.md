# Findings and fixes — broiler (source-verified re-audit, 2026-11-28)

All claims **source-verified** by direct reads of current `src/`; no dispatcher probe, no `runtime-probed` claims. Severity per prompt §6, each with an exact file/symbol fix and positive/negative regression scenarios.

## B-F1 — MEDIUM — `live_sale_only` is an observation concept, not a seed-proven accrual gate

**Finding.** Catalog `broiler.daily_product_units_per_head = 0` (`catalog/data/animals/animals.json:33`); `src/farmbench/engine/livestock-depth.ts#enterpriseDailyOutput:428-463` returns zero units, consumed only by `observe-alerts.ts:2166`. Sale cash comes from `livestockSaleGate` (`livestock-sale-gate.ts:274-411`) and `processorDeliveryAcceptance` (`livestock-processing.ts:738`). No seeded assertion or observation field states that a growing batch posts no daily revenue. The mechanism is source-live; the *proof* is absent.

**Fix.** Add a `--seed 1` regression asserting cash/NAV unchanged across a 63-day grow-out and a `liveSaleOnly: true` field in the herd observation naming the enabling sale tool.
**Positive regression.** Cash changes only at sale. **Negative regression.** Any growth tick posting revenue fails the invariant.

## B-F2 — MEDIUM — HPAI operator-ordered, not natural

**Finding.** `livestock-disease.ts#pathogensForHerd:35-38` adds HPAI only for dairy (`DAIRY_ADDED_PATHOGENS:27`); `livestock-reportable.ts:134-137` deliberately omits a natural poultry draw. The 6.2-mile zone and once-only indemnity arise only from `report_disease high_path_ai` → `orderStandstill:229-240` → `depopulateFollowup`.

**Fix.** Add a seeded low-probability poultry HPAI draw behind a ruleset flag (leaving `standard` baselines unchanged), or mark the operator-only contract as accepted.
**Positive regression.** An order applies the zone and one indemnity. **Negative regression.** A zoned batch cannot sell; a depopulated batch gains no weight.

## B-F3 — MEDIUM — Phase-boundary drift between planning prose and engine

**Finding.** `src/farmbench/engine/livestock-ration.ts#BROILER_PHASES:112-127` consumes starter ≤21 d, grower ≤42 d, finisher thereafter; `:104-110` explicitly marks 0–14/14–28/28–63 planning prose stale. `evaluateRation:194` and `rationSwitchPenalty:380` use these boundaries at `livestock-husbandry.ts:290,372`. The engine is authoritative; the prompt requires flagging the drift, not weakening the engine.

**Fix.** Correct the planning document to 21/42; add `currentPhase`/`daysToNextPhase` to `get_herd_status`; do not change the engine boundary.
**Positive regression.** Day 22 requires broiler-grower. **Negative regression.** Starter on day 22 scores incomplete ration + switch penalty.

## B-F4 — MEDIUM — No dedicated broiler mortality-pickup care id

**Finding.** `care.ts#CARE_TASK_SPECS:54-135` and `routine-husbandry.ts#ROUTINE_PROCEDURES:35-89` have generic feed/water/bedding/clean/tag tasks; only `species-husbandry.ts#SPECIES_CHORES.check_brooder/manage_litter:101-115` are broiler-specific, and there is no `mortality_pickup` id. `tag_id` now allows broilers (`routine-husbandry.ts:61-69`); `ROUTINE_PROCEDURES` carries no broiler procedure by design (`:28-33`).

**Fix.** Add a priced `mortality_pickup` species chore and expose due chores in `buildObservation` with a claim-once guard.
**Positive regression.** Daily pickup clears the death-disposal clock. **Negative regression.** Duplicate claim rejected.

## B-F5 — LOW — Broiler cull class reuses the layer spent-hen rule

**Finding.** `src/farmbench/engine/livestock-cohorts.ts#cullClassForHerd:1387-1399` applies `age >= 400 || condition <= 2 || health < 70` to both layer and broiler; a 63-day broiler is always `prime`. No `market_ready` class signals the ~3.5 kg sale point; feedlot by contrast has a dedicated `ready/not_ready` branch (`:1400-1423`).

**Fix.** Add a broiler `market_ready` class derived from `weightAtAgeKg`/`avgWeightKg` and health, consumed by `get_herd_status` and sale gates.
**Positive regression.** Day 63 at 3.5 kg → market_ready. **Negative regression.** Underweight bird not market_ready.

## B-F6 — LOW — Water restriction is an intake factor, not a hard rejection

**Finding.** `heatIntakeFactor({waterAvailable:false})` subtracts 0.1 (`livestock-ration.ts:842`), and care status penalises missed water (`care.ts:62-68`), but no `WATER_EMPTY` rejection code or enabling water tool gate was found in the feed/water handlers.

**Fix.** Add a specific water-outage code and enabling `manage_water_ops` gate in the feed/water action while keeping the intake factor.
**Positive regression.** Restoring water clears the penalty. **Negative regression.** Outage lowers intake with a specific, non-destructive code.

## Now-fixed / resolved (not current defects)

- **Stale "phase boundary drift" — engine authoritative:** 21/42 in `BROILER_PHASES`; only the planning prose is stale (B-F3).
- **Stale "no broiler routine" — PARTIALLY FIXED:** `tag_id` allows broilers and `check_brooder`/`manage_litter` are live species chores (`species-husbandry.ts:101-115`); `mortality_pickup` remains B-F4.
- **Stale "second batch reuse not probed" — source-resolved:** `setIncubatorEggs`/`placeChicks` are reusable via `manage_poultry` and Night drivers; no runtime claim made.
- Live and **not** findings: 21-day hatchery seam, 3.5 kg/63 d curve (`livestock-growth.ts:51-62`), 7-day switch penalty (`livestock-ration.ts:374,380`), 300–2,500 batch caps (`registry-livestock-sales.ts:1316,1333`), withdrawal gate.
