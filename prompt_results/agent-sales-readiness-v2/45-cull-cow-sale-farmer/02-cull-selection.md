# Stage 2 - Cull selection

Question: can the agent identify a cullable animal and read back the attributes the price depends on?

Docs read: `lat.md/livestock.md` (Herds; Detail levels; Dairy and processing), `lat.md/livestock-systems.md` (Genetics and breeding; Movement, processing, and reportables), `lat.md/community-welfare.md#Animal care`.

## What the docs promise

`lat.md/livestock.md#Dairy and processing` says `cullClassForHerd` converts herd SCC from thousands of cells/mL, considers yield only during active lactation, and that `cullQuoteForHerd` is the state-derived quote for `manage_livestock action:sell`. `lat.md/livestock.md#Detail levels` says per-head truth is authoritative at `individual` detail.

## What works (source-verified)

- `src/farmbench/engine/livestock-cohorts.ts#cullClassForHerd` (line 1511) derives `cullClass`/`monthsLate`/`reason` from persisted state only: condition, health, age, `daysOpen`, breeding status, SCC, mastitis cases, lactation day, broiler/finishing weight, and an optional bounded lameness score. It never upgrades on a caller assertion.
- Selection by individual id is validated twice: `saleGateForHerd` rejects missing, duplicate, dead or inactive ids (`ANIMAL_NOT_FOUND` / `DEADSTOCK_NOT_SALEABLE`, `src/farmbench/engine/livestock-cohorts.ts`, lines 1763-1811), and `sellLivestock` re-checks `rawIds.length === head` and unknown ids before settlement (`src/farmbench/tools/livestock/registry-livestock.ts`, lines 2826-2847).
- `get_herd_status` with `detail: individual` pages real animals so `animalIds` can be chosen.
- SCC and mastitis cases reach the observation (`src/farmbench/engine/observe-views.ts`, lines 5365-5366).

## What is broken or missing for an AI agent

1. **Some price inputs are unreadable.** `cullClassForHerd` reads `herd.daysOpen` and an optional `lamenessScore`; neither is published by `observe*.ts` or any tool (`grep daysOpen|lamenessScore src/farmbench/engine/observe*.ts` returns nothing). The agent sees the derived `reason` string in the `culls` slice, not the number.
2. **The quote cannot confirm the selection.** Probe P1 patched `H-001` to a spent hen (`daysSinceBirth 500, conditionScore 2, healthPct 60`): observation said `spent_hen`, but `get_cull_quote` returned `cullClass: 'prime', multiplier: 1, priceCentsPerHead: 120` because it only reads `herdId` for `speciesId` and otherwise uses defaults + caller args (`src/farmbench/tools/registry/quotes.ts#getCullQuote`, lines 437-468). An agent that checks its pick with the quote is told the animal is prime.
3. **The opening has no cullable animal.** The opening herd `H-001` is a 60-head layer flock at age 126 with 100% health (`src/farmbench/engine/scenario.ts`, `LIVESTOCK`), so `cullClassForHerd` is `prime`. To select a cull, the agent must either age/neglect the flock or buy stock - and bought stock is 6-day standstill-locked (Stage 4).
4. **Per-animal attributes are only half exposed.** `HerdObservation` carries herd means (`avgWeightKg`, `conditionScore`), not per-animal weight/health; `sellLivestock` prices an explicit id selection from that animal's recorded weight (`liveSaleListedPriceCentsPerHead`, lines 2531-2580), so the price the agent will get per chosen animal is not readable beforehand except through the herd mean.

## How to fix

- Publish `daysOpen`, `lamenessScore` (0-3) and mastitis cases per herd in `herdDecisionProjection`; they already exist on `HerdState`.
- Make `get_cull_quote` derive `cullClass`/`monthsLate`/weight/condition from the named herd through `cullClassForHerd` and the herd's persisted fields, rejecting caller overrides (F6).
- Add a per-animal row (`id, weightKg, healthStatus, condition, withdrawal`) to the individual-detail herd projection so an `animalIds` sale is plannable from one read.

## Evidence

- source-verified: `livestock-cohorts.ts#cullClassForHerd`, `saleGateForHerd`; `registry-livestock.ts#sellLivestock`, `liveSaleListedPriceCentsPerHead`; `quotes.ts#getCullQuote`; `foundation.ts#foundationToolEntries`; `scenario.ts` (`LIVESTOCK`).
- runtime-probed (P1, seed 1): patched spent hen -> observation `{cullClass: 'spent_hen', monthsLate: 1}` vs `get_cull_quote` `{cullClass: 'prime', multiplier: 1, priceCentsPerHead: 120}` vs settled `sellLivestock` `priceCentsPerHead: 152`.
