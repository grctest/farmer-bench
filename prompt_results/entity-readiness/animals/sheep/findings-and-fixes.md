# Findings and fixes — sheep flock (re-audit 2026-11-28)

Evidence: **source-verified** by direct reads; no runtime probe. Severity per prompt §6. Now-fixed items are listed at the end.

## SH-01 — Sheep-mineral is a substitute, not a required ration line (Medium)

`SPECIES_RATIONS.sheep.required = ['hay']`, `substitutes = ['silage','sheep-mineral']`, `forbidden = ['mineral-mix']` (`src/farmbench/engine/livestock-ration.ts:78-83`). Hay alone returns `complete:true`; the brief's "hay-plus-sheep-mineral is the adequate ration" is only half-true — the mineral is optional in the adequacy score even though the copper trap makes it the safe choice.
- **Fix:** decide authority — either add `sheep-mineral` to `required` (keep `mineral-mix` forbidden) in `livestock-ration.ts:78-83`, or correct the doc/`lat.md` claim to "hay is sufficient; sheep-mineral is the copper-safe substitute; cattle mineral-mix is forbidden."
- **Positive regression:** `evaluateRation('sheep',['hay','sheep-mineral'])` → `complete:true`, multiplier 1, no forbidden.
- **Negative regression:** `evaluateRation('sheep',['hay','mineral-mix'])` → `complete:false`, `code:'FORBIDDEN_COMPONENT'`, multiplier 0.5 (`:221-237`).

## SH-03 — Brief's "150-day gestation" is stale `doe` data (Low)

`BREEDING_WINDOWS.ewe.gestationDays = 147` and catalog `sheep.cycle` agree; `REPRODUCTION_CURVES.doe.gestationDays = 150` (`livestock-breeding.ts:37-40`, `livestock-growth.ts:379/:391`). No engine/catalog drift exists today.
- **Fix:** update prompt/brief text to 147 for sheep; keep 150 only for `doe`.
- **Positive:** `advanceHerdGestation` calves at `daysBred >= 147` for `species:'ewe'`. **Negative:** no calving at day 146.

## SH-04 — No pre-purchase worst-siting disclosure for sheep (Medium)

Buy-side siting is a plain `housing` argument (`registry-livestock-sales.ts:1444-1457`); welfare/heat consequences appear after acquisition (`livestock-welfare.ts:88-133`).
- **Fix:** extend the `buy_livestock` brief for `sheep` with overstocking, continuous-grazing and heat-without-relief risks plus enabling tools `manage_grazing`/`husbandry_task action=shear`.
- **Positive:** observation before purchase discloses `HERD_HOUSING_CAPS.sheep=80` and density. **Negative:** a 0-head farm still gets a safe tool list.

## SH-05 — Strike/grade figures are prose-level (Low)

`shearReliefActive` (`livestock-husbandry.ts:1616`) and `woolGradeForHerd` health bands (`animal-enterprises.ts:34-42`) are the live seams; the literal `0.15`/`0.4` strike probabilities and "fleece-state grade" are not named constants.
- **Fix:** cite live symbols in docs; add named constants with tests if literal probabilities are required.
- **Positive:** shorn flock has lower strike exposure than unshorn. **Negative:** health<70 fleece grades below A.

## SH-06 — FAMACHA/scrapie terminology not exposed as literal ids (Low)

Live equivalents are `SPECIES_CHORES.parasite_check` and `CARE_TASK_SPECS.deworm`/`foot_trim` (`species-husbandry.ts:129-135`, `care.ts:54-135`).
- **Fix:** document the mapping or add explicit `famacha_score`/`scrapie_tag` chore ids.
- **Positive:** `parasite_check` stamps `lastParasiteCheckDay`. **Negative:** repeating the chore in one phase is refused.

## SH-07 — Lamb 180¢/lb and wool "grade A" wording drift (Low)

Wool 113¢/lb is live (`animal-enterprises.ts:24`); lamb price is catalog/market-derived (`CULL_PRODUCT_BY_SPECIES.sheep`), not a literal 180 constant; caller `grade` args are ignored (`markets.ts:1284-1287`).
- **Fix:** cite `CULL_PRODUCT_BY_SPECIES.sheep` and the market price authority instead of a stale literal.
- **Positive/negative:** graded lamb lot cash equals catalog price × grade multiplier; a forged caller grade has no effect.

## SH-08 — 2190-day sheep lifespan is advisory for culling (Medium)

`SPECIES_GROWTH_CURVES.sheep.lifespanDays = 2190` (`livestock-growth.ts:97`), but the sheep branch of `cullClassForHerd` (`livestock-cohorts.ts:1468-1479`) only checks `condition<=2 || health<75 || disease` for `lame_ewe`; no aged-ewe cull at 2190 days.
- **Fix:** add an aged-ewe condition to the sheep branch using the lifespan constant and `monthsLate`.
- **Positive:** ewe at ≥2190 d → `lame_ewe` with `monthsLate>0`. **Negative:** healthy 1000-day ewe → `prime`.

## Now-fixed / resolved (not current defects)

- **SH-02 (formerly High) — RESOLVED.** `src/farmbench/engine/observe-alerts.ts:1875-1895` now emits a pre-feed `domainAlert` whenever a sheep herd coexists with a positive `mineral-mix` lot, naming the safe product and the enabling tool; the alert flows into `buildObservation` (`observe.ts:2287`, `:2377-2383`). The underlying copper math remains live and source-verified (`livestock-nutrition.ts:63-79`, `:615`, tick/tool callers). Evidence class: **source-verified** (current direct read); the prior "read-tool-only" claim is **committed-artifact** dated evidence. No regression test was run (no runtime probe authorized).
- `HERD_MIN_CAPACITY_CAPS.sheep = 8` enforced (`registry-livestock-sales.ts:1332`): a 1-head purchase is rejected.
- Housing-cap bypass via `housingId` is closed: species cap is checked before the structure branch (`registry-livestock-sales.ts:1458-1485`).
