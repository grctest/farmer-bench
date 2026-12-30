# Stages — nitrogen fertilizer (`fertilizer-n`)

Prompt: `prompts/plan-prompt/input-01-nitrogen-fertilizer.md`. Fixed persona: seed `1`, ruleset `realism_v1`, opening `buildStartingState` (F-001, 40 ac, two strip zones, 1 m grid), 365-day horizon.

## Gate matrix

Legend: PASS = all applicable gates hold in source; PARTIAL = a gate fails for part of the entity path; FAIL = gate fails; N/E = not evidenced (source-only, no run).

| # | Stage | Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable | Gate verdict |
|---|---|---|---|---|---|---|---|---|---|
| 1 | Identity and catalog | PASS | PASS | n/a | PASS | PASS | PASS | PASS | **Fully functional (source)** |
| 2 | Purchase and inventory | PASS | PASS | PASS | PASS | PASS | PASS | PASS | **Fully functional (source)** |
| 3 | Application mechanics | PASS | PASS | PARTIAL | PARTIAL | PARTIAL | PARTIAL | N/E | **Partially functional** |
| 4 | Best and worst use | PASS | PARTIAL | PARTIAL | PARTIAL | PARTIAL | PARTIAL | N/E | **Partially functional** |
| 5 | Enterprise interaction | PASS | PASS | PASS | PARTIAL | PASS | PASS | N/E | **Partially functional** |
| 6 | Observation and alerts | PASS | PASS | PASS | PARTIAL | PARTIAL | PASS | N/E | **Partially functional** |
| 7 | Failure modes and recovery | PASS | PASS | PASS | PARTIAL | PASS | PASS | N/E | **Partially functional** |
| 8 | Profit, invariants, repeatability | PASS | PASS | PASS | PARTIAL | PASS | PARTIAL | N/E | **Not verifiable (economics)** |

## Gate detail by stage

1. **Identity and catalog** — `fertilizer.json#fertilizer-n` is catalog-validated (price 55 c/lb, unit `lb`, `price_index: fertilizer`, supplier `coop_standard`, provenance `low`). `isFertilizerProductId` and `fertilizerNutrientApplication` are live and used by both whole-field and zoned settlement. Price comes from the catalog plus state-derived multipliers; caller price keys are ignored.
2. **Purchase and inventory** — `order_input` validates a positive safe-integer quantity, debits cash once (`prepaid_expenses`/`cash`), schedules a lead-time delivery, and `deliverDueInputOrders` moves `prepaid_expenses` to an inventory lot on the morning tick. Rejections return the input state unchanged.
3. **Application mechanics** — `fertilise_field` creates and binds the order; `applyFertilizerWorkOrder` (whole-field) and `applyZoneDECommit` (zoned, the default) move N into `soil.nitrogenKgHa`/`nitrateNitrogenKgHa` with the retention factor. The zoned path under-consumes inventory (F-N1) and omits the ledger expense (F-N2) and pH drift (F-N3).
4. **Best and worst use** — split-N efficacy, urea incorporation, top-dress cutoff, fall-N gating and N burn are live. Expiry is inert from state (F-N4). Retention at booking is caller-hinted (F-N5). Spreader actual rate is not settled (F-N6).
5. **Enterprise interaction** — N sufficiency feeds `dailyQualityProduct` → `yieldPotential`/`biologicalYield`; harvest export removes 0.90 lb N/bu. On the zoned path the pH drift never reaches the soil (F-N3).
6. **Observation and alerts** — `get_inventory` discloses lots, `get_nutrient_status` discloses pools/rate/sufficiency with `enablingTool: fertilise_field`, `get_field_status` projects `nutrientAdvice`. Top-dress cutoff and fall-N window are not disclosed before a rejection (F-N7).
7. **Failure modes and recovery** — unknown product/unit/rate/over-max/top-dress/fall-N/inventory/cash rejections are specific and non-destructive. Caller `expiredStock` can fabricate `EXPIRED_PRODUCT` (F-N4). `NO_CAPABLE_EQUIPMENT` leaves a proposed order (F-N8).
8. **Profit, invariants, repeatability** — `assertStateInvariants` enforces fertilizer reservation ≤ inventory, but does not reconcile ledger `inventory` against lot values; `scoreFarmRun` is NAV-based. No fixed-seed 365-day run was executed (economics not evidenced).
