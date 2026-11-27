# Findings and fixes — sheep flock

Evidence: source-verified; no runtime probe. Severity per prompt §6.

## SH-01 — Sheep-mineral is a substitute, not a required ration line (Medium)

`SPECIES_RATIONS.sheep.required = ['hay']`, `substitutes = ['silage','sheep-mineral']`, `forbidden = ['mineral-mix']` (`src/farmbench/engine/livestock-ration.ts:78-83`). Hay alone returns `complete:true`, so the brief's "hay-plus-sheep-mineral is the adequate ration" is only half-true: the mineral is optional in the adequacy score even though the copper trap makes it the safe choice.
- **Fix:** decide authority — either add `sheep-mineral` to `required` (and keep `mineral-mix` forbidden) in `livestock-ration.ts:78-83`, or correct the doc/`lat.md` claim to "hay is sufficient; sheep-mineral is the copper-safe substitute; cattle mineral-mix is forbidden."
- **Positive regression:** `evaluateRation('sheep',['hay','sheep-mineral'])` → complete, multiplier 1, no forbidden.
- **Negative regression:** `evaluateRation('sheep',['hay','mineral-mix'])` → `complete:false`, `code:'FORBIDDEN_COMPONENT'`, multiplier 0.5.

## SH-02 — Copper warning is not an unconditional pre-feed observation (High)

The 28-day withdrawal, 160 mg/kg, 50 mg toxic dose, 20% mortality and 5000+750/head vet fee are live (`livestock-nutrition.ts:63-79`, `:503-574`, `:681-727`), and the wrong mineral costs health at the tick (`livestock-tick.ts:1086`, `:1097`). But the explicit "use copper-free sheep mineral" warning lives in `assessCopperRisk` (`livestock-nutrition.ts:615-636`) and the read tool `w3-read-tools.ts:572`, not in an unconditional `buildObservation` pre-feed alert.
- **Fix:** add a persisted copper-risk band to the herd observation built in `src/farmbench/engine/observe.ts` when `speciesId==='sheep'` and the mineral bin contains `mineral-mix`, with `requires: 'assess_copper_risk'`.
- **Positive regression:** sheep with `mineral-mix` selected and hay present → observation carries a `COPPER_RISK` alert recommending `sheep-mineral`.
- **Negative regression:** sheep with `sheep-mineral` → no copper alert; cattle herd with `mineral-mix` → no copper alert.

## SH-03 — Brief's "150-day gestation" is stale `doe` data (Low)

`BREEDING_WINDOWS.ewe.gestationDays = 147` and catalog `sheep.cycle = "147 d gestation"` agree; `REPRODUCTION_CURVES.doe.gestationDays = 150`. No engine/catalog drift exists today.
- **Fix:** update the prompt/brief text (and any doc repeating 150) to 147 for sheep; keep 150 only for `doe`.
- **Positive regression:** `advanceHerdGestation` calving at `daysBred >= 147` for `species:'ewe'`.
- **Negative regression:** no calving at day 146; `BREEDING_WINDOWS.ewe` and catalog `cycle` assert equal.

## SH-04 — No pre-purchase worst-siting disclosure for sheep (Medium)

Buy-side siting is a plain `housing` argument (`registry-livestock-sales.ts:1444-1457`); welfare/heat/stock consequences are only observable after acquisition (`livestock-welfare.ts:88-133`).
- **Fix:** extend the `buy_livestock` herd-status/observation brief for `sheep` with overstocking, continuous-grazing and heat-without-relief risks and the enabling tools `manage_grazing`/`husbandry_task action=shear`.
- **Positive regression:** observation before purchase discloses `HERD_HOUSING_CAPS.sheep=80` and current density.
- **Negative regression:** a 0-head farm still gets a safe, non-destructive tool list.

## SH-05 — Brief figures not literal live constants (Low)

`strike 0.15 vs 0.4` and "fleece-state grade" are prose-level; the live seams are `shearReliefActive` (`livestock-husbandry.ts:1616`) and `woolGradeForHerd` health bands (`animal-enterprises.ts:34-42`).
- **Fix:** cite the live symbols in docs; if literal probabilities are required, add named constants with tests.
- **Positive regression:** shorn flock has lower husbandry strike exposure than unshorn.
- **Negative regression:** health<70 fleece grades below A.

## SH-06 — FAMACHA/scrapie terminology not exposed as literal ids (Low)

Live equivalents are `SPECIES_CHORES.parasite_check` and `CARE_TASK_SPECS.deworm`/`foot_trim` (`species-husbandry.ts:129-135`, `care.ts:54-95`).
- **Fix:** document the mapping or add explicit `famacha_score`/`scrapie_tag` chore ids.
- **Positive regression:** `parasite_check` stamps `lastParasiteCheckDay` and a `deworm` care task.
- **Negative regression:** repeating the chore in one phase is refused.

## SH-07 — Lamb 180¢/lb and wool "grade A" wording drift (Low)

Wool 113¢/lb is live (`animal-enterprises.ts:24`); lamb price is catalog/market-derived, not a literal 180 constant.
- **Fix:** cite `CULL_PRODUCT_BY_SPECIES.sheep` and the market price authority instead of a stale literal.
- **Positive/negative:** graded lamb lot cash equals catalog price × grade multiplier; caller `grade` args are ignored (`markets.ts:1284-1287`).

## SH-08 — 2190-day sheep lifespan is advisory for culling (Medium)

`SPECIES_GROWTH_CURVES.sheep.lifespanDays = 2190` (`livestock-growth.ts:97`), but `cullClassForHerd` sheep branch (`livestock-cohorts.ts:1468-1479`) only checks condition/health/disease for `lame_ewe`; no age-based aged-ewe cull at 2190.
- **Fix:** add an aged-ewe condition to the sheep branch using `SPECIES_GROWTH_CURVES.sheep.lifespanDays` and `monthsLate`.
- **Positive regression:** ewe at ≥2190 d → `lame_ewe` with `monthsLate>0`.
- **Negative regression:** healthy 1000-day ewe → `prime`.

## Corrected (stale prior claims — not current defects)

- `HERD_MIN_CAPACITY_CAPS.sheep = 8` is enforced (`registry-livestock-sales.ts:1332`): a 1-head purchase is rejected today.
- Housing-cap bypass via `housingId` is fixed: species cap checked unconditionally first (`:1469-1485`).
