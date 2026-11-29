# Findings and fixes — sheep flock (source-verified re-audit, 2026-11-28)

Evidence **source-verified** by direct reads of current `src/`; no runtime probe. Severity per prompt §6. Now-fixed items at the end.

## SH-01 — Sheep-mineral is a substitute, not a required ration line (Medium)

**Finding.** `src/farmbench/engine/livestock-ration.ts:78-83` sets `SPECIES_RATIONS.sheep.required = ['hay']`, `substitutes = ['silage','sheep-mineral']`, `forbidden = ['mineral-mix']`. Hay alone returns `complete:true`; the brief's "hay-plus-sheep-mineral is the adequate ration" is only half-true — the mineral is optional in adequacy even though copper makes it the safe choice.
**Fix.** Add `sheep-mineral` to `required` (keep `mineral-mix` forbidden), or correct the doc claim to "hay is sufficient; sheep-mineral is the copper-safe substitute; cattle mineral-mix is forbidden."
**Positive:** `evaluateRation('sheep',['hay','sheep-mineral'])` → complete, multiplier 1, no forbidden. **Negative:** `evaluateRation('sheep',['hay','mineral-mix'])` → `FORBIDDEN_COMPONENT`, multiplier 0.5 (`:221-237`).

## SH-03 — Brief's "150-day gestation" is stale `doe` data (Low)

**Finding.** `src/farmbench/engine/livestock-breeding.ts#BREEDING_WINDOWS.ewe.gestationDays = 147` and catalog sheep cycle agree; `REPRODUCTION_CURVES.doe.gestationDays = 150` (`livestock-growth.ts:390-394`). No engine/catalog drift exists today — the brief conflates species.
**Fix.** Update the brief to 147 for sheep; keep 150 for `doe`.
**Positive:** `advanceHerdGestation` calves at `daysBred >= 147` for `species:'ewe'`. **Negative:** no calving at day 146.

## SH-04 — No pre-purchase worst-siting disclosure for sheep (Medium)

**Finding.** Buy-side siting is a plain `housing` argument (`registry-livestock-sales.ts:1444-1457`); welfare/heat consequences appear after acquisition (`livestock-welfare.ts:88-133`). No tool briefs overstocking, continuous grazing or heat-without-relief before purchase.
**Fix.** Extend `buy_livestock` brief for `sheep` with those risks plus enabling tools `manage_grazing`/`husbandry_task action=shear`.
**Positive:** Observation before purchase discloses `HERD_HOUSING_CAPS.sheep = 80` (`livestock-constants.ts:55`) and density. **Negative:** A 0-head farm still gets a safe tool list.

## SH-05 — Strike/grade figures are prose-level (Low)

**Finding.** `shearReliefActive` (`livestock-husbandry.ts:1616`) and `woolGradeForHerd` health bands (`animal-enterprises.ts:34-42`) are the live seams; the literal `0.15`/`0.4` strike probabilities and "fleece-state grade" band are not named constants.
**Fix.** Cite live symbols in docs; add named constants with tests if literal probabilities are required.
**Positive:** Shorn flock has lower strike exposure than unshorn. **Negative:** health < 70 fleece grades below A.

## SH-06 — FAMACHA/scrapie terminology not exposed as literal ids (Low)

**Finding.** Live equivalents are `SPECIES_CHORES.parasite_check` (`species-husbandry.ts:129`) and `CARE_TASK_SPECS.deworm`/`foot_trim` (`care.ts:54-135`); `ROUTINE_PROCEDURES.tag_id` allows sheep (`routine-husbandry.ts:61-69`). No literal `famacha_score`/`scrapie_tag` ids exist.
**Fix.** Document the mapping or add explicit chore ids.
**Positive:** `parasite_check` stamps `lastParasiteCheckDay`. **Negative:** repeating the chore in one phase is refused.

## SH-07 — Lamb 180¢/lb and wool "grade A" wording drift (Low)

**Finding.** Wool 113¢/lb is live (`animal-enterprises.ts#WOOL_CENTS_PER_LB:24`); lamb price is catalog/market-derived (`CULL_PRODUCT_BY_SPECIES.sheep`), not a literal 180 constant; caller `grade` args are ignored (`markets.ts:1284-1287`).
**Fix.** Cite `CULL_PRODUCT_BY_SPECIES.sheep` and the market price authority instead of a stale literal.
**Positive:** Graded lamb lot cash equals catalog price × grade multiplier. **Negative:** forged caller grade has no effect.

## SH-08 — 2190-day sheep lifespan is advisory for culling (Medium)

**Finding.** `SPECIES_GROWTH_CURVES.sheep.lifespanDays = 2190` (`livestock-growth.ts:97`), but the sheep branch of `cullClassForHerd` (`livestock-cohorts.ts:1468-1479`) only checks `condition<=2 || health<75 || disease` for `lame_ewe`; no aged-ewe cull at 2190 days (unlike swine's `aged_sow`).
**Fix.** Add an aged-ewe condition to the sheep branch using the lifespan constant and `monthsLate`.
**Positive:** Ewe ≥2190 d → `lame_ewe` with `monthsLate>0`. **Negative:** healthy 1000-day ewe → `prime`.

## Now-fixed / resolved (not current defects)

- **SH-02 (formerly High) — RESOLVED.** `src/farmbench/engine/observe-alerts.ts:1875-1895` now emits a pre-feed `domainAlert` whenever a sheep herd coexists with a positive `mineral-mix` lot, naming sheep-mineral and `manage_livestock action=minerals`; it flows into `buildObservation` (`observe.ts:2287,2377-2383`). The copper math is live (`livestock-nutrition.ts:63-79`, constants 160/50/0.2/28/5000/750, tick/tool callers). Evidence class: **source-verified** (current read); the prior "read-tool-only" claim is **committed-artifact** only. No regression run (no runtime probe authorized).
- **Stale "1-head purchase succeeds" / "housing cap bypass" — REFUTED:** `registry-livestock-sales.ts:1332` (min 8), `:1458-1485` (species cap before structure branch).
- Live and **not** findings: 8–80 cap @ 25,000¢, `forbidden mineral-mix`, 28-day copper withdrawal, `recordTreatment`/`withdrawalTicksRemaining`, `advanceHerdDisease`, `herdWelfare`, 147-day gestation, genetics, wool annual shear gate (`woolLastShearYearIndex`), 1 kg/head/day manure.
