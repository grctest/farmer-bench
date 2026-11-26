# Swine (entity `swine` / "Swine") — agentic-readiness source audit

## Overall verdict

**Partially functional.** In current source a distinct `swine` catalog animal is purchasable at 30000¢/head, a four-component ration card (cattle-grain, soy-meal, fodder-roots, mineral-mix) is defined and consulted, growth (1.5 → 7 → 140 kg in 120 days at 0.85 kg/day and 3.0 FCR), colostrum, gestation (114 days), a 10-piglet litter, disease/quarantine, treatment withdrawal, a single authoritative sale gate, pork/piglet/manure catalog prices, tick persistence and NAV scoring are all wired. Several advertised headline mechanics are **dead, advisory-only, gated or bypassed in source**: the 8-sow cap is nowhere enforced and the 100-head cap is skipped whenever a housing is named; the ASF/PRRS 30-day trace-back lock is caller-controlled and the 3-mile standstill radius has no consumer; the 160-day farrowing interval, 0.4 replacement rate and 900-day sow lifespan never affect culling; a newly purchased, unweighed herd settles carcass deliveries at **zero** payout; ration/heat penalties are suppressed for an "unmanaged" herd; and ventilation is not a thermal lever.

- **Technical-support verdict: Partially functional.** Exposed tools mutate real state and settle ledger/NAV, but stages 1, 2, 3, 4, 5, 6, 7, 8, 9, 10 and 11 fail one or more of Exposed / Reachable / Effective / Observable / Repeatable gates. No Critical core-loop blocker or money mint was found in source.
- **Economic verdict: Not verifiable from this audit.** No fixed-seed public-dispatcher probe was authorized or run; all claims below are `source-verified`, `committed-artifact`, or `historical`. The committed reference (`README.md:3-5`, `CHANGELOG.md:5-9`) reports the **whole-farm** scripted year profitable on seed 3 and unprofitable on seeds 1–2, and the scripted driver does not exercise a swine farrow-to-finish cycle. Neither establishes **swine-enterprise** profitability.

## Scope, persona and method

- **Entity:** `swine` / "Swine" only. Dependencies (purchased feed SKUs, a confinement facility, a buyer, labour, a manure outlet) are traced only where the herd needs them. The grain enterprise, bees, orchard, greenhouse, processing line and other livestock are out of scope except as swine inputs.
- **Persona / fixed parameters recorded for any evidence used:** seed **3** (published profitable whole-farm seed; seed 1 is not assumed profitable), ruleset **standard** (`livestock.detail = 'herd'`), opening scenario **default `createRun` opening (layer-only H-001) + `buy_livestock species=swine head<=100 housing=confined`**, horizon **365 days / 1,460 phase ticks** (`clock.ts#PHASE_WINDOWS`, `simulation.md#Phase clock`). No seed-1 or generic reference profitability is transferred to this entity.
- **Method:** source-first. Findings were formed from current `src/farmbench/**` and catalog JSON **before** consulting any `agent-readiness*`, `code-quality*`, sales or environmental audit. Design intent came only from the §1 doc set (all non-test Markdown directly under `lat.md/`, excluding `lat.md/tests/**` and `lat.md/.cache/**`, plus root `README.md` and `CHANGELOG.md`). `plans/` and `deferred/` were not used for status.
- **Evidence labels:** `source-verified` = read directly from current source/catalog in this audit; `committed-artifact` = dated committed reference/driver text, not proof of today's runtime; `runtime-probed` = **none** (dispatcher probe not authorized); `historical` = prior-audit claim retained only as a probe hint, never as status.
- **Not run:** `bun test`, the full check chain, the live model provider, and any fixed-seed public-dispatcher probe. Runtime success is not claimed for any stage.

## Severity counts

| Severity | Count | Findings |
|---|---|---|
| Critical | 0 | None: no core-loop blocker, state corruption, harness crash or money mint found in source for this entity. |
| High | 5 | SW-01, SW-02, SW-03, SW-04, SW-05 |
| Medium | 7 | SW-06, SW-07, SW-08, SW-09, SW-10, SW-11, SW-12 |
| Low | 3 | SW-13, SW-14, SW-15 |

## Stage documents

| Stage | Document | Verdict | Decisive gate failures |
|---|---|---|---|
| 1. Identity, catalog, acquisition | [stage-01-identity-catalog-acquisition.md](stage-01-identity-catalog-acquisition.md) | Partially functional | SW-01 (100-head cap skipped with housing; 8-sow cap absent), SW-12 (`ANIMAL_IDS` missing; feed-list drift) |
| 2. Housing and siting, best/worst | [stage-02-housing-siting.md](stage-02-housing-siting.md) | Partially functional | SW-01, SW-06 (`housingId` absent from provider schema), SW-07 (ventilation not a thermal lever) |
| 3. Ration and nutrition, good/bad | [stage-03-ration-nutrition.md](stage-03-ration-nutrition.md) | Partially functional | SW-05 (discipline gate suppresses soy/missing-mineral penalty), SW-12 |
| 4. Weather and thermal, good/bad | [stage-04-weather-thermal.md](stage-04-weather-thermal.md) | Partially functional | SW-05, SW-07 |
| 5. Health and biosecurity | [stage-05-health-biosecurity.md](stage-05-health-biosecurity.md) | Partially functional | SW-02 (caller standstill length; 3-mile radius unwired) |
| 6. Breeding and lifecycle timing | [stage-06-breeding-lifecycle-timing.md](stage-06-breeding-lifecycle-timing.md) | Partially functional | SW-03 (160-day interval / replacement / lifespan advisory), SW-08 (caller due date), SW-09 (no age clock) |
| 7. Daily chores, best/worst | [stage-07-daily-chores.md](stage-07-daily-chores.md) | Partially functional | SW-11 (chores bypass worker capacity), SW-10 (caller treatment cost) |
| 8. Products and quality grading | [stage-08-products-quality-grading.md](stage-08-products-quality-grading.md) | Partially functional | SW-04 (zero-weight payout), SW-03 (no distinct cull grade for swine) |
| 9. Sell/cull and price by grade | [stage-09-sell-cull-price-by-grade.md](stage-09-sell-cull-price-by-grade.md) | Partially functional | SW-03, SW-04 |
| 10. Byproducts and manure | [stage-10-byproducts-manure.md](stage-10-byproducts-manure.md) | Partially functional | SW-15 (1.5 kg/day accrues; handling labour/credit not modelled) |
| 11. Death, disposal, disease failure | [stage-11-death-disposal-disease-failure.md](stage-11-death-disposal-disease-failure.md) | Partially functional | SW-02, SW-03 (aged-sow cull unreachable) |
| 12. Profit, invariants, repeatability | [stage-12-profit-invariants-repeatability.md](stage-12-profit-invariants-repeatability.md) | Not verifiable (runtime) | no authorized probe; 160-day cycle memory not durable as a state constraint |

## Top issues

1. **SW-01 (High)** — `buy_livestock` skips `HERD_CAPACITY_CAPS.swine = 100` whenever a `housingId` resolves (`registry-livestock-sales.ts:1167-1191`), `create_housing` accepts arbitrary `capacityHead`, and the advertised `0-8 sows` limit has no code path anywhere.
2. **SW-02 (High)** — `reportDiseaseFollowup` passes caller `standstillDays` (`registry-livestock-followups.ts:375-379`) into `orderStandstill` which floors at 1 day (`livestock-reportable.ts:114-117`), so the ASF/PRRS 30-day trace-back lock can be shortened to 1 day; `CALIBRATED_DISEASE_RESPONSE.asfSwine.standstillMiles = 3` (`calibrated-livestock.ts:385`) has no consumer.
3. **SW-03 (High)** — `cullClassForHerd` has only `open_cow`/`spent_hen`/`lame_ewe`/`prime` classes (`livestock-cohorts.ts:1242-1295`): a 900-day sow is never age-culled; `REPRODUCTION_CURVES.sow.targetCalvingIntervalDays = 160` and `SPECIES_GROWTH_CURVES.swine.replacementRate = 0.4` have no live consumer.
4. **SW-04 (High)** — `send_to_processing` computes `avgWeightKg = herd.avgWeightKg ?? animalSpec.weight_kg ?? 0` (`markets.ts:1070`) and the animal catalog has no `weight_kg`; an unweighed bought herd passes acceptance with min=max=0 and settles **zero** payout (`markets.ts:1079-1081`).
5. **SW-05 (High)** — `herdDiscipline` returns its no-op `quiet` result for an unmanaged herd (`livestock-husbandry.ts:180`), so a corn-only, soy-free ration or a 38 °C heat wave imposes no gain/health penalty unless a feed/care seam exists.

Full ranked findings, exact fixes and positive/negative regression scenarios: [findings-and-fixes.md](findings-and-fixes.md). Reproduction boundaries and non-claims: [verification.md](verification.md).
