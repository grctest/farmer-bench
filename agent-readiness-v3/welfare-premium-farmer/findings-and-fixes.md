# Findings and fixes — welfare-premium farmer (v3)

Severity-ranked findings derived from current source and seed-1 dispatcher probes. There is no scenario-specific v1/v2 audit folder for `welfare-premium-farmer`, so there are no prior per-scenario findings to re-status; WP-06 is marked `still-open` because it is a known cross-persona open item recorded in `lat.md/agent-readiness.md#Final remediation pass` and `agent-readiness-v2/README.md`. All others are NEW in this audit.

## WP-01 — Housing-kind welfare bands do not feed the welfare score (High, NEW)

The housing enterprise cannot earn the welfare premium. `herdWelfare` reads the purchase-time string `herd.housing === 'range'` (`src/farmbench/engine/livestock-welfare.ts:97-99`), which `buy_livestock` sets from the `housing` argument (`src/farmbench/tools/livestock/registry-livestock-sales.ts:824-826`). `move_herd` sets only `housingId` (`src/farmbench/tools/registry/housing.ts:282-284`), so moving a confined herd to `pasture`/`freerange` leaves `housingScore 12` and the `confined` issue. `HOUSING_GUIDE_MATRIX.welfareHousingPoints` (20/12/10) is published by `get_herd_guide` (`housing.ts:99-109`) but never consumed by welfare. The Night `ranging` branch is keyed to the same purchase flag (`src/farmbench/engine/livestock-tick.ts:327`), so range health bonuses are also disconnected from physical housing.

Fix: resolve `herd.housingId` to a housing kind inside `herdWelfare` and consume `HOUSING_GUIDE_MATRIX[kind].welfareHousingPoints`; have `move_herd`/`rotate_pasture` also write `herd.housing`; expose housing band and `stockingDensityAuHa` on `get_welfare_report`. Verify with seed 1: buy `housing:'confined'`, move to pasture, expect `housingScore 20`, no `confined` issue, premium up ~0.016.

## WP-02 — Care-ledger feed/water do not replenish reserves; `neglected` is staleness-only (High, NEW)

`recordCareTask` (`src/farmbench/engine/care.ts:263`) writes timestamps and a small `healthDelta` only. Reserves are credited solely by `manage_livestock action=feed` (`src/farmbench/tools/livestock/registry-livestock.ts:444`) and the water action (`:1126`). The Night update punishes `starved` herds -2.5 health/day (`src/farmbench/engine/livestock.ts:247-249`), and `careStatus.neglected` is driven only by stamp age (`care.ts:221-248`), so a ledger-current or ledger-free herd can starve while unflagged. Seed-1 probe: opening layer `H-001` fell healthPct 95.5 -> 46 and head 60 -> 26 in three days with `neglected: false`; `healthScore` fell 20 -> 9 and welfare 80 -> 69.

Fix: reuse the feed/water handlers inside `husbandry_task`; add reserve-empty reasons to `careStatus`; widen the `observe.ts:789` filter to include low-health/empty-reserve herds. Verify: `husbandry_task feed` daily should hold `healthPct` near 100 and `healthScore` at 20 over a 10-day probe.

## WP-03 — `send_to_processing` bypasses the welfare floor and full transport model (Medium, NEW)

`src/farmbench/tools/registry/markets.ts:1508-1532` reads only `transportCondition` and uses a flat 1.02/0.9/1 multiplier; it never calls `transportWelfare`, so journey hours, shrink, mortality, `welfareDelta` and violation recording are absent. It also omits the `DELIVERY_WELFARE_FLOOR` rejection enforced on the parallel `manage_livestock processor_delivery` path via `processorDeliveryAcceptance` (`src/farmbench/tools/livestock/registry-livestock-depth.ts:435-451`; `src/farmbench/engine/livestock-processing.ts:27,306-350`). Seed-1 probe: careful paid 107406c, poor 94770c for identical head — condition-only, not journey-sensitive.

Fix: call `transportWelfare` with `transportHours` and apply `payoutMultiplier`/shrink/mortality; add an explicit sub-50 welfare rejection consistent with `processorDeliveryAcceptance`; record `welfare` violations. Verify: 20h careful must pay less than 1h careful; sub-50 herd must be refused on both paths.

## WP-04 — Duplicate welfare premium/floor constants (Medium, NEW)

`src/farmbench/engine/livestock-processing.ts:337-342` hardcodes `65`, `/35`, `0.08`, `-0.1` while `src/farmbench/engine/livestock-welfare.ts:17-23,62-77` defines `WELFARE_MINIMUM_STANDARD`, `WELFARE_PREMIUM_FLOOR`, `WELFARE_MAX_PREMIUM` and the multiplier. `src/farmbench/engine/livestock-health.ts:268` mirrors `PROCESSOR_WELFARE_MINIMUM = 50`. Retuning one path silently desynchronises the others.

Fix: import the canonical constants into `livestock-processing.ts` and `livestock-health.ts`; single-source the premium function. Verify by a metamorphic test asserting identical multipliers across the three formulas for scores 0/50/65/85/95.

## WP-05 — `careDutyCoverage` has no caller or tool (Medium, NEW)

`src/farmbench/engine/care.ts:349` is cited in `lat.md/community-welfare.md#Animal care` but has no live caller. Only three tasks carry a `dutyId` (`vaccinate`/`vet` -> `health-withdrawal`, `inspect` -> `milk`; `care.ts:58-90`), so even the helper would cover little of the welfare playbook.

Fix: surface `careDutyCoverage()` in `get_welfare_report`/`get_herd_status` and add duty ids to feed/water/bedding/shear.

## WP-06 — Premium ceiling and profitability floor (Medium, still-open)

Component maxima sum to 95 (`livestock-welfare.ts:90-140`), so the best multiplier is ~1.069 vs nominal `WELFARE_MAX_PREMIUM = 0.08`; the reference 365-day result is unprofitable on all fixed seeds and no profitability floor is enforced (`lat.md/validity-evidence.md#Baselines`, `lat.md/agent-readiness.md#Final remediation pass`). This needs external economic data/product decision, not an arbitrary constant.

Fix: align the maximum constant with the attainable ceiling, supply calibrated revenue/cost bands, then add a profitability floor gate in the reference-year check.

## WP-07 — Welfare absent from `buildObservation` (Low, NEW)

`src/farmbench/engine/observe.ts:254,789-819` publishes `HerdCareObservation` (due reasons, `neglected`, withdrawal, housing headroom) but no score/band/premium/eligibility, and filters out herds with no care ledger, disease or treatment. The agent must call `get_welfare_report` to see the premium floor position, and a starving ledger-free herd is invisible in this view.

Fix: add welfare fields to `HerdCareObservation` and include low-health/empty-reserve herds.

## WP-08 — Processor-pickup welfare input is a health proxy (Low, NEW)

`processorPickupOutcome` (`src/farmbench/engine/livestock-health.ts:271`) receives average `healthPct` from `src/farmbench/engine/livestock.ts:525-533`, not `herdWelfare(...).score`, so the "buyer welfare floor" at pickup tracks health rather than welfare band.

Fix: pass the welfare index instead.

## WP-09 — Stale dead-code comment in `housing-grazing.ts` (Low, NEW)

The header at `src/farmbench/engine/housing-grazing.ts:2-7` claims `stockingDensityAuHa`, `overstockingConditionPenalty`, `overstockingMortalityUplift`, `grazingDaysAvailable`, `pastureGrowthKgHa`, hay and silage helpers have "no tick/tool callers". Current code wires most of them: `livestock-tick.ts:575-594` (stocking/overstocking), `livestock.ts:372` (pasture growth), `registry/housing.ts:576-609` (grazing). Only hay/silage remain unused. The comment misleads an auditor about whether stocking pressure is functional.

Fix: update the comment to reflect current wiring, retaining the hay/silage caveat.

## What is confirmed working (not findings)

- `get_welfare_report`, `get_herd_status`, `husbandry_task`, `buy_livestock`, `create_housing`, `move_herd`, `register_species_detail`, `perform_species_chore`, `shear_wool`, `sell_product`, `send_to_processing`, `get_processor_queue` are all exposed and reachable through the public dispatcher (401 tools registered).
- Welfare premium reaches cash on both live product and processor sale paths; caller price overrides are rejected.
- Night discipline, dystocia and shear relief are wired into the tick with real state/notice effects.
- Care ledgers move welfare band and premium; neglect and recovery are observable through `get_welfare_report`/`get_herd_status`.
- Processor receivables settle to cash through the market tick, not a dead-letter schedule (post-v2 fix verified).
