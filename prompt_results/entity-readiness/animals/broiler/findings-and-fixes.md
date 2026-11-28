# Findings and fixes — broiler

Severity per prompt; every finding has an exact file/symbol fix plus positive and negative regression scenarios. All claims source-verified against current code.

## B-F1 — MEDIUM — `live_sale_only` is an observation concept, not a seed-proven accrual gate
**Finding.** Catalog `broiler.daily_product_units_per_head = 0` and `enterpriseDailyOutput('broiler',head)` (`livestock-depth.ts:428-463`) returns zero units; it is consumed only by `observe-alerts.ts:2166`. Sale cash comes from `livestockSaleGate` (`livestock-sale-gate.ts:274-411`) and `processorDeliveryAcceptance` (`livestock-processing.ts:738`) through market outlets. No seeded assertion or observation field states that a growing batch posts no cash.
**Fix.** Add a fixed-seed regression asserting cash/NAV unchanged across 63 days of growth and a `liveSaleOnly: true` field in the herd observation with the enabling sale tool.
**Regressions.** + cash changes only at sale. − a growth tick posting revenue fails the invariant.

## B-F2 — MEDIUM — HPAI is operator-ordered, not natural
**Finding.** `livestock-disease.ts#pathogensForHerd:34-39` adds HPAI only to dairy; `livestock-reportable.ts:134-137` deliberately omits a natural poultry draw. The 6.2-mile zone and indemnity arise only from `report_disease high_path_ai` → `orderStandstill:201` → `depopulateFollowup:501` (documented at `lat.md/livestock-systems.md:63`).
**Fix.** Add a seeded low-probability poultry HPAI draw behind a ruleset flag, or mark the operator-only contract as accepted.
**Regressions.** + order → zone + once indemnity. − zoned batch cannot sell.

## B-F3 — MEDIUM — Phase-boundary drift between planning prose and engine
**Finding.** `livestock-ration.ts#BROILER_PHASES:112-127` consumes starter ≤21 d, grower ≤42 d, finisher thereafter; its comment (`:104-110`) explicitly calls 0–14/14–28/28–63 planning prose stale. `evaluateRation:194` and `rationSwitchPenalty:380` use these boundaries at `livestock-husbandry.ts:290,372`. The prompt requires flagging this drift rather than weakening the engine.
**Fix.** Correct the planning document to 21/42; add `currentPhase` and `daysToNextPhase` to `get_herd_status`; do not change the engine boundary.
**Regressions.** + day 22 requires broiler-grower. − starter fed on day 22 → incomplete ration and switch penalty.

## B-F4 — MEDIUM — No dedicated broiler care/routine ids for mortality pickup or brooder work
**Finding.** `CARE_TASK_SPECS:54-135` and `ROUTINE_PROCEDURES:35-89` have generic feed/water/bedding/clean/tag tasks; only `species-husbandry.ts#SPECIES_CHORES.check_brooder/manage_litter:100-145` are broiler-specific, and there is no `mortality_pickup` id. `ROUTINE_PROCEDURES` carries no broiler procedure (comment `:28-33` says only add one when a real paid intervention exists).
**Fix.** Add a priced `mortality_pickup` species chore and expose due chores in `buildObservation` with a claim-once guard.
**Regressions.** + daily pickup clears the death-disposal clock. − duplicate claim rejected.

## B-F5 — LOW — Broiler cull class reuses the layer spent-hen rule
**Finding.** `livestock-cohorts.ts#cullClassForHerd:1387-1399` applies `age >= 400 || condition <= 2 || health < 70` to both layer and broiler; a 63-day broiler is always `prime`, so no `market_ready` class signals the ~3.5 kg sale point. Feedlot by contrast has a dedicated `ready/not_ready` branch (`:1400-1423`).
**Fix.** Add a broiler `market_ready` class derived from `weightAtAgeKg`/`avgWeightKg` and health, consumed by `get_herd_status` and sale gates.
**Regressions.** + day 63 at 3.5 kg → market_ready. − underweight bird not market_ready.

## B-F6 — LOW — Water restriction is a factor, not a hard rejection
**Finding.** `heatIntakeFactor({waterAvailable:false})` subtracts 0.1 (`livestock-ration.ts:842`) and care status penalizes missed water (`care.ts:62-68`), but no `WATER_EMPTY` rejection code or enabling `manage_water_ops` gate was found in the feed/water handlers.
**Fix.** Add an explicit water-outage code and enabling tool to the feed/water action, while keeping the intake factor.
**Regressions.** + restoring water clears the penalty. − outage lowers intake with a specific, non-destructive code.

## Now-fixed (stale findings removed)
- **Stale F1 "phase boundary drift" — recorded as B-F3 with corrected engine values** (21/42, not 0–14/28/63); engine is authoritative and live.
- **Stale F4 "no dedicated broiler routines" — PARTIALLY FIXED:** `tag_id` allows broilers (`routine-husbandry.ts:61-69`) and `check_brooder`/`manage_litter` are live species chores; mortality pickup remains B-F4.
- **Stale F7 "second-batch reuse not probed" — source-resolved:** `setIncubatorEggs`/`placeChicks` are reusable via `manage_poultry` and Night drivers (`labor-system.ts:694-695`); no runtime claim made.
- Hatchery 21-day seam, 3.5 kg/63 d growth curve, and 7-day switch penalty were verified live and are not findings.
