# Findings and fixes — sheep flock (renewed analysis, 2026-11-30 current-source trace)

Every claim below is **source-verified** by direct reads of current `src/`; no runtime provider, dispatcher probe or full test suite was run. Severity per prompt §6; each remaining finding has an exact file/symbol fix and positive/negative regression scenarios.

## Still open in current source

## SH-01 — MEDIUM — Sheep-mineral is a substitute, not a required ration line

**Finding.** `livestock-ration.ts:78-83` sets `SPECIES_RATIONS.sheep.required = ['hay']` with `substitutes = ['silage','sheep-mineral']` and `forbidden = ['mineral-mix']`; hay alone is complete. The brief's "hay-plus-sheep-mineral is adequate" is only half-true.

**Fix.** Add `sheep-mineral` to `required`, or correct the doc to "hay is sufficient; sheep-mineral is the copper-safe substitute; cattle mineral-mix is forbidden."

**Positive regression.** `evaluateRation('sheep',['hay','sheep-mineral'])` is complete. **Negative regression.** `evaluateRation('sheep',['hay','mineral-mix'])` returns `FORBIDDEN_COMPONENT`.

## SH-04 — MEDIUM — No pre-purchase worst-siting disclosure for sheep

**Finding.** Buy-side siting is a plain `housing` argument; welfare/heat consequences appear after acquisition. No tool briefs overstocking, continuous grazing or heat-without-relief before purchase.

**Fix.** Extend the `buy_livestock` brief for `sheep` with those risks plus enabling tools `manage_grazing`/`husbandry_task action=shear`.

**Positive regression.** Observation before purchase discloses `HERD_HOUSING_CAPS.sheep = 80` and density. **Negative regression.** A 0-head farm still gets a safe tool list.

## SH-05 — LOW — Strike/grade figures are prose-level

**Finding.** `shearReliefActive` and `woolGradeForHerd` health bands are the live seams; the literal strike probabilities and "fleece-state grade" band are not named constants.

**Fix.** Cite live symbols in docs; add named constants with tests if literal probabilities are required.

**Positive regression.** A shorn flock has lower strike exposure than an unshorn one. **Negative regression.** Health < 70 fleece grades below A.

## SH-06 — LOW — FAMACHA/scrapie terminology not exposed as literal ids

**Finding.** Live equivalents are `SPECIES_CHORES.parasite_check` and `CARE_TASK_SPECS.deworm`/`foot_trim`; `ROUTINE_PROCEDURES.tag_id` allows sheep. No literal `famacha_score`/`scrapie_tag` chore ids exist in the species-chore table.

**Fix.** Document the mapping or add explicit chore ids.

**Positive regression.** `parasite_check` stamps `lastParasiteCheckDay`. **Negative regression.** Repeating the chore in one phase is refused.

## SH-07 — LOW — Lamb 180¢/lb and wool "grade A" wording drift

**Finding.** Wool 113¢/lb is live (`WOOL_CENTS_PER_LB`); lamb price is catalog/market-derived (`CULL_PRODUCT_BY_SPECIES.sheep`), not a literal 180 constant. Note `registry-livestock.ts` also admits the `scrapie_tag` alias via `tag_id`.

**Fix.** Cite `CULL_PRODUCT_BY_SPECIES.sheep` and the market price authority instead of a stale literal.

**Positive regression.** Graded lamb lot cash equals catalog price × grade multiplier. **Negative regression.** A forged caller grade has no effect.

## Resolved since the prior audit

- **SH-02 (formerly High, sheep/mineral-mix copper risk) — RESOLVED:** `observe-alerts.ts:1875-1895` emits a pre-feed `domainAlert` when a sheep herd coexists with a positive `mineral-mix` lot, naming sheep-mineral and `manage_livestock action=minerals`; the copper math is live in `livestock-nutrition.ts`.
- **SH-03 (150-day gestation drift) — RESOLVED:** `BREEDING_WINDOWS.ewe.gestationDays = 147` agrees with the catalog; 150 belongs to `doe`.
- **SH-08 (2190-day lifespan advisory for culling) — RESOLVED:** `livestock-cohorts.ts:1547-1564` now derives an aged-ewe cull at 2190 days with `monthsLate` from persisted age.
- **Welfare floor / movement cap — RESOLVED:** `WELFARE_MINIMUM_STANDARD` is live in `livestock-health.ts`; `MOVEMENT_RECORD_CAP` is a public alias.
- **Stale "1-head purchase succeeds"/"housing cap bypass" — RESOLVED:** Refuted by the live minimum of 8 and species cap checked before the structure branch.

## Verified as current (not findings)

8–80 cap at 25,000¢, forbidden mineral-mix, 28-day copper withdrawal, `recordTreatment`/`withdrawalTicksRemaining`, `advanceHerdDisease`, `herdWelfare`, genetics and the annual shear gate are live at source.
