# Stage 4 — Pollination

## Intent

Offers, acceptance, inspection, hive reservation, crop pollination benefit, and Night settlement must form a real service loop. Design references: [[livestock#Livestock and apiary#Apiary]], [[events-markets#Markets and risks#Markets and prices]], [[crops#Crops and soil#Crop development]], and [[compliance-trade#Compliance and trade integrity#Application label checks]].

## Readiness matrix

| Dimension | Status | Evidence |
|---|---|---|
| Exposed | Works | `offers`, `accept_contract`, and `inspect_contracts` route to `manageApiaryContracts`; `plan_move` supports contract briefing. |
| Reachable | Works | All three actions returned valid seed-1 results. Runtime-probed. |
| Functional mutation | Partial | Acceptance writes contracts and field seams; Night writes settlement/cash. Real delivery is unreliable because projected windows can miss bloom. |
| Discovery | Partial | Contract terms are returned, but `requiredHivesPerAcre`, acreage, buyer/counterparty, and delivery obligations are not exposed as offer terms. |
| Prerequisites | Partial | Live unreserved hives are required, but field acreage and hive strength are not enforced. |
| Capacity | Partial | `maxHives` is the count of live unreserved colonies, not the number required for the field. |
| State mutation | Works | Contract, colony reservations, seam linkage, overlap, settlement, ledger, and buyer standing mutate. |
| Night settlement | Works, with semantic defects | Booking/delivery settlement runs at `endDay` Night and passes invariants. Booking-only counts as delivered standing; overlap counts ticks. |
| Economics | Partial | Calibrated fee midpoint is live; no-customer fallback bookings pay without a crop and can improve standing. |
| 365-day feasibility | Not reliable | A real canola contract settled booking-only despite a mature crop; fallback booking income was too small to rescue the year. |

## Offers and acceptance

`pollinationOffers` at `src/farmbench/tools/livestock/registry-apiary-contracts.ts:43`:

- prices offers from `calibratedPollinationFeeCentsPerHive()` (7,750¢ midpoint before seeded bid factor);
- projects crop bloom from current GDD and one day's weather;
- falls back to a catalog nectar-season offer with no `fieldId`/`cropId` when no crop stand qualifies;
- limits `maxHives` to live, unreserved colonies.

`accept_contract` at `:178` validates the current offer, positive integer `hiveCount`, and available colonies. Since W1, it accepts `fieldId`/`cropId` filters and writes each contracted colony's seam to the offered field at `:292`. This closes the old “accept has no field” wiring gap.

`inspect_contracts` returns current contract state at `:185`.

### HF-6 — projected bloom windows can miss actual bloom

The projection uses `gddForDay` for the current day only (`registry-apiary-contracts.ts:92`) and assumes that rate continues. It does not use the seasonal weather path, field-local weather, or the same `quarterlyCropGdd` used by agronomy.

Runtime-probed canola case:

- planted day 50; stand existed before offers;
- offer `POLL-0-F-001-128-159`, accepted day 51;
- by day 160 the field was `mature` with 1,656 GDD;
- Night settled `settlementKind:'booking'`, `fulfilledColonies:0`, 1,814¢, `deliveryBasis:'no flowering overlap during the rental window'`.

The service path can therefore fail on an ordinary planted crop. **Exact fix:** project bloom by advancing a copy of the stand through `weatherForRunDay`/`quarterlyCropGdd` over the remaining year, or derive the window from `predictedFloweringDayFor` plus the same stage thresholds used by `stageForGdd`. Validate the projected window against actual stage at acceptance and again at settlement.

### HF-6 — no-customer fallback bookings pay automatically

When no field offer exists, the tool creates `POLL-<year>-60-240` with no counterparty or field. A strict apiary-only agent can accept it and receive 25% of the fee at Night without delivering any service. The W1 invariant crash is fixed, and a booking fee can be legitimate, but this offer has no customer, crop, cancellation term, or evidence of a reservation. **Exact fix:** remove the no-field fallback from normal offers, or require a named grower/field and a reservation record before any booking fee is eligible.

## Crop pollination benefit

`pollinationFactor` (`bees.ts:478`) and `requiredHivesPerAcre` (`:456`) are live in `agronomy.ts:600`–`:675`. Canola requires 0.5 hive/acre with 0.7 sensitivity; pumpkin requires 1 hive/acre with 0.9 sensitivity. Coverage is capped at one and the yield adjustment is bounded to ±15% of sensitivity.

### HF-28 — contracted hives are excluded from their own crop benefit

Agronomy computes `rentedColonyIds` and calls `effectiveHives(state.apiary, rentedColonyIds)` once for every field (`agronomy.ts:600`). That excludes all actively contracted colonies from `pollinationFactor`, including the field they are supposed to pollinate. The canola runtime history showed pollination factors around 0.90 while its contracted hive was active, rather than a coverage benefit.

`effectiveHives` (`bees.ts:571`) also weights only health and placement; a colony with one bee and 100% health counts as one effective hive. Settlement likewise checks only `population > 0` and `healthPct > 0` (`bees.ts:1306`). **Exact fix:** compute effective hives per field, include colonies contracted to that field, weight by population/starting population, and enforce `requiredHivesPerAcre × acres` in offer capacity and delivery settlement.

## Reservations and capacity

`activePollinationContractColonyIds` (`bees.ts:539`) reserves colonies during the contract window for nectar/harvest. `isColonyReservedForPollination` (`:558`) blocks split and moves for the entire accepted contract, including before start and after end until settlement.

The offer generator allows only one accepted contract per crop year: if any contract exists for the selected year, it advances to the next year (`registry-apiary-contracts.ts:55`). Non-overlapping fields and spare hives therefore cannot be contracted in the same year. The tool does not expose this limitation in the offer terms.

## Night settlement and economics

Settlement at `bees.ts:1279`:

- requires a seam-linked pollination-sensitive crop;
- requires flowering overlap and a live colony;
- pays delivered colonies × fee × forage/coordination factor;
- otherwise pays 25% booking fee;
- records `settlementKind`, `fulfilledColonies`, `pollinationDelivered`, `deliveryBasis`, and calibrated fee band;
- posts cash/livestock-sales;
- refreshes buyer standing.

Prior HF-16 is FIXED: runtime no-field settlement reached `settled`, 1,814¢, and passed state invariants, matching `invariants-livestock.ts:471`.

### HF-6 — booking-only improves buyer standing

`derivedApiaryBuyerStanding` counts every settled contract as `deliveredContracts` (`specialty-contracts.ts:103`) without checking `pollinationDelivered`. The runtime fallback booking raised standing to score 74 / `reliable`. **Exact fix:** count only `status:'settled' && pollinationDelivered === true`; count expired non-delivery as missed or neutral.

### HF-35 — overlap “days” are ticks

`contractsWithOverlap` increments `bloomOverlapDays` once per apiary system run (`bees.ts:1176`). The system runs four times per day, so the field is a tick count but messages and settlement report call it days. **Exact fix:** increment only on Night or track a set of flowering `(year, day)` keys.

## 365-day feasibility

The fallback-booking full-year run earned only 1,814¢ while reserving one of six colonies for the whole nectar season. That reduced honey harvests from 15 to 9 and increased foreign-matter fines; NAV profit fell to −3,519,166¢. The real canola focused run demonstrated that a crop contract can also degrade to booking-only. Pollination is not yet a dependable revenue line for the persona.

## Verdict

Pollination is **exposed and settled, but not reliably functional as a service**. Booking invariants and field seams are fixed. Projected bloom, target-field hive exclusion, weak hive-strength/acreage gates, and booking-only standing prevent a trustworthy pollination season.
