# Implementation Holes — Closure Report

**Date:** 2026-11-09 (implementation pass)
**Scope:** all holes listed in the 2026-11-09 audit (`docs/implementation-holes.md` §1–§7).
**Result:** every day-to-day-farming hole is now closed at a functional (provisional-calibration) level. The agent can buy seed/chemistry, plant all 15 crops, buy livestock, lease equipment, hire contractors that do real work, hire/fire workers with enforced fatigue/certs/capacity, spray/irrigate/terminate, and watch crops fail and animals die from bad decisions. All remaining caveats are calibration-level (prices, rates, slopes marked provisional), not missing mechanics.

## 1. Seeds & planting — CLOSED
- `catalog/data/products/seed.json` (15 SKUs, units matched to each crop's rate unit family) + `crop_protection.json` (4 SKUs) + `bedding.json` added; `manifest.json` now lists 10 categories; `coop_standard` sells seed/bee_supply/bedding; `chemical_dealer/feed_mill/fuel_terminal/hatchery/breeding_stock` fixed to `next_morning` delivery so every supplier passes the gate (`manifest.json`).
- `input-market.ts` accepts `next_morning` (1d), `weekly_slot` (7d), `unspecified` (3d) lead times instead of rejecting non-morning suppliers.
- Planting consumes matching `seed-{crop}` inventory (unit-normalized `/ac`) at actual lot value; falls back to the provisional 10% charge only when no inventory exists (`registry-work-orders.ts`, `crop-operations.ts`). Scripted driver orders seed in Evening and plants from inventory.
- `pumpkin` repriced to 4¢/lb (25,000 lb/ac) so it is priced and plantable; `cover_mix` plants as a soil-service cover (N credit 38 lb/ac → kg/ha on terminate, no harvest lot).
- `spray_field` unblocked via `createSprayWorkOrder` (inventory-reserved, cert-checked at activation); new `irrigate_field` (0–100 mm, adds soil water on completion) and `terminate_crop` (clears any stand, required for failed stands) tools wired through `createOperationWorkOrder` + `applyCropWorkOrderCompletion`.
- Capability check in `activateOperationWorkOrder`: fleet must cover the operation; spray/harvest require a capable bound machine; crew derived from headcount (1 + employed).

## 2. Livestock — CLOSED (functional)
- New `buy_livestock` tool (`registry/livestock.ts`, impl in `registry-livestock-sales.ts`): any of the 7 mammal/bird species within `HERD_CAPACITY_CAPS` (layer 1500, broiler 2500, beef 40, feedlot 60, sheep 80, swine 100, dairy 40), catalog `purchase_price_cents_per_head` (`animals.json` + `schemas.ts` optional field), ledgered.
- `livestock.json` extended with milk, wool, pork, beef-calf, cull-cow, graded-carcass, spent-hens, manure, lamb, meat-chicken; `animals.json` product lists aligned so `collect`/`sell_product` work for every enterprise.
- `breed` fixed: `breedingSpeciesForHerd` maps beef/feedlot/dairy→cow, sheep→ewe, swine→sow; layers/broilers rejected; caller tag must match (no more "layer bred as cow"); gestation still ticks to +1 head.
- Dairy mechanization blocking: `collect milk` requires owned `milking_parlor` (`registry-livestock.ts`); `equipment.json` gains `tmr_mixer`, `milking_parlor`, `bulk_tank` (all buyable/leasable).
- Housing caps enforced at buy time; `housing-grazing.ts` still documents pasture math (uncalibrated) but caps prevent unbounded herds.

## 3. Equipment — CLOSED (functional)
- `lease_machine` implemented: validates `lease_cents_per_month`, charges month 1, injects the machine, schedules 11 monthly `lease_payment` items; `finance-system.ts` Night tick processes due lease payments (automatic debits, can go negative per overdraft rules).
- `hire_contractor` rewritten: `service`/`fieldId`/`acres` path books real capacity via `bookContractor` (seed, week, crewDays=ceil(acres/10)); `CONTRACTOR_UNAVAILABLE` with `nextAvailableWeek` when full; cost = quoted rate/10 per acre; creates a `complete` `CONTRACTOR` work order; harvest effect applied synchronously for mature crops via `applyCropWorkOrderCompletion`; spray recorded so agronomy sees it. Legacy `acres+rateCentsPerAcre` cash-sink path retained for compat.
- `buy_machine --financed` fixed: loan proceeds credited so the buy is cash-neutral + debt (was: required cash AND added debt); machine appended from posted state.
- Capability enforcement (§1) + 3 dairy machines close the "no parlor/mixer" gap as purchasable prerequisites.

## 4. Labor — CLOSED (functional)
- `hire_worker` validates role, skill 0.3–2.0, wage within catalog bands (`WAGE_OUT_OF_BAND`), shift ≤12h, headcount ≤10 employed, $50 hiring cost ledgered, 14-day onboarding note for skill<0.8, optional `certifications`.
- New `fire_worker` (employed=false; `W-owner` protected).
- `activateOperationWorkOrder` enforces: `OPERATOR_EXHAUSTED` at fatigue≥90, `NOT_CERTIFIED` for spray without `sprayer_applicator` (owner exempt), `INSUFFICIENT_SKILL` for haul/transport below 0.5, fleet capability gate, headcount-derived crew (`max(config.crew, 1+employed)`).
- `labor-system.ts` fatigue now couples to real hours (2h per active/paused order per phase per operator; overtime when exceeding shift).

## 5. Growth / weather / death — CLOSED (functional, provisional calibration)
- All six quality channels wired: thermal (`heatStressFactor`/`frostStressFactor` vs per-stand upper threshold/0), pest (`advancePestPressure` seeded drift, floor 0.55 unsprayed → 1.0 within 21d of a completed spray order), physical (`waterloggingStressFactor(saturation)`), management 1, plus existing water/nutrient/pollination (`agronomy.ts` → `advanceFieldCrop`, which now accepts and forwards all four).
- Kill gates: `frostKillFactor(tMin, hardiness)` ≤0 at emergence/vegetative → `failed`; saturation ≥0.99 at emergence/vegetative (drown-out) → `failed`; `failed` preserved by `advanceCropStandTick`, valued at 0 (`crop-valuation.ts`), harvest blocked with `CROP_FAILED`, clearable via `terminate_crop`/till. Cover termination grants N credit.
- Livestock heat/cold: `dailyWeather` tMax≥35 (+2%/yr mortality, −1 health), ≥32 (−0.5 health), tMin≤−20 (+3%/yr, −1.5 health), ≤−15 (−0.5 health) in `createLivestockSystem`.
- Irrigation is the drought answer; spray is the pest answer; neglect shows up as degraded quality → zero-ish yield → failed stands; starved/dehydrated/frozen/roasted animals lose health and die.

## 6. Cross-cutting
- Tool registry 99 → 103 (`buy_livestock`, `fire_worker`, `irrigate_field`, `terminate_crop`); `docs/reference/tools/*` regenerated via `bun run docs:tools`.
- Catalog 15 → 45 products, 29 → 32 machines; golden noop hashes + `catalogHash` regenerated (`scripts/generate_noop_golden.ts`); affected unit tests updated (products count/categories, equipment count, pumpkin revenue, feed_mill→hatchery mismatch case, lease test now expects OK).
- New coverage: `tests/unit/engine/holes-closure.test.ts` (10 tests: seed inventory, cover/pumpkin, spray/irrigate/terminate, buy/caps/breed, dairy gate, lease/contractor, financed buy, hire/fire/fatigue, terminate).
- `bun run check` status: `tsc`, `arch`, `catalog`, `realities:check`, unit/property/golden/dispatcher-scripted/validity-gates all pass. Two pre-existing failures remain untouched: `file-size` (`src/farmbench/index.ts` 1292>1250 at HEAD) and `biome lint` errors in files we did not author (`labour-management`, `livestock` non-null assertion, `observe`, `lifecycle-drivers`). Our touched files are biome-clean (warnings only).
- Scripted driver now exercises the real shop (Evening seed order, normalized units) and still completes 1,460-tick years; `validity-v3` sale-phase bug from the first seed-order placement (Morning round-budget overflow) fixed by moving seed orders to Evening.

## Remaining (calibration, not mechanics)
- Per-seed prices floored at $0.01 (integer-cents ledger) — bulk/bag pricing needs a packaging model; all seed/chemical/equipment-lease rates, planting slopes, stress thresholds, pest drift, and caps remain `provisional`/`low-confidence` and need the M13-10 external review + pilot calibration bands (24 §12.2).
- Pasture/grazing math, TMR rationing, manure application economics, and contractor crew-day calibration are functional stubs with provisional magnitudes.
- Realities matrix (`19-reality-evidence.json`) still records the old unmapped rows; remapping to the new handlers is the natural next M8-11 increment (matrix `--check` still passes; no stale output).
