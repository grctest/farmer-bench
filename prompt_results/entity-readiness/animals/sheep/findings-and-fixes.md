# Findings and fixes — Sheep flock

Re-derived 2026-12-28 from the current tree for `prompts/plan-prompt/animals-05-sheep.md`. Evidence class: `source-verified` only (no runtime probe).

Severity scale: Critical / High / Medium / Low. Each finding names an exact source symbol, a fix, and a positive and negative regression scenario.

---

## SH-01 — Medium — `get_livestock_guide` returns dairy-cow prerequisites for `sheep`

- **Where:** `src/farmbench/tools/livestock/livestock.ts#livestockGuide` (the `prerequisites` ternary only special-cases `swine`, and the `else` branch hard-codes the dairy path).
- **Reality:** `get_livestock_guide({ species: 'sheep' })` returns `prerequisites: ['buy_livestock with 6-40 dairy_cow head', 'milking_parlor machine or serviced robotic milker before collect', 'working water_system structure', 'sized bulk-tank cooler (manage_dairy action=service_cooler)']`, while `catalogUnits` and `ration` are correct for sheep. The agent is told to buy a milking parlor and a bulk-tank cooler to run sheep — materially misleading pre-purchase guidance.
- **Impact:** violates "the exposed tool misleads the agent about the next enabling step"; it also breaks the guide's purpose as the pre-purchase disclosure path (SH-04).
- **Fix:** in `livestockGuide`, branch on `animalId` (or a species→prerequisites table) so `sheep` returns: `buy_livestock with 8-80 sheep head`, `assign_pasture` + `establish_paddock`/`rotate_pasture` (21-day rest, `RESIDUAL_MIN_CM`), `hay` + `sheep-mineral` (never `mineral-mix`), `shear_wool` before heat, working `water_system`.
- **Positive regression:** a dispatcher call to `get_livestock_guide` with `species='sheep'` returns sheep-specific prerequisites and no `dairy_cow`/`milking_parlor` text.
- **Negative regression:** `species='dairy_cow'` still returns the dairy prerequisites; `species='swine'` still returns the swine prerequisites (no regression on other species).

---

## SH-02 — High — **RESOLVED** — cattle mineral-mix pre-feed alert is live

- **Where:** `src/farmbench/engine/observe-alerts.ts#domainObservationAlerts` (the sheep/mineral-mix pre-feed branch), surfaced through `buildObservation` → `domainObservationAlerts` and `src/farmbench/engine/observe.ts#copperRiskAlerts`.
- **Reality:** when a `mineral-mix` lot is in inventory and a sheep herd exists, observation emits `mineral:copper-inventory:<herdId>` severity `high` with enabling tool `manage_livestock`; `copperRiskAlerts` emits `copper-risk:<herdId>` naming `assess_copper_risk`.
- **Status:** closed per the current tree; do not re-open. (Keep as a documented resolution.)

---

## SH-03 — Medium — no forward heat-window advisory for sheep in observation

- **Where:** `src/farmbench/engine/observe-alerts.ts#domainObservationAlerts` — the `for (const herd of state.livestock)` heat-window loop branches only on `herd.speciesId === 'layer'` and `'feedlot'`; `src/farmbench/engine/observe-alerts.ts` broiler branch is in a separate loop; no branch exists for `'sheep'`.
- **Reality:** heat intake (`heatFactorForHerd` → `heatIntakeFactor`), shear relief (`shearReliefActive`) and flystrike season (`isFlySeason`) are all live, but the agent is never warned ahead of a hot spell that an unshorn fleece is costly or that a clip before heat lowers strike risk. The prompt requires: "`buildObservation` tells the agent a heat window is coming so it can shear or provide relief."
- **Impact:** the thermal-relief capability is reachable but not discoverable in advance; an agent must poll the weather tool itself.
- **Fix:** add a `herd.speciesId === 'sheep'` branch to the heat-window loop in `observe-alerts.ts` using the same seeded forecast (`forecastWeatherWithConfidence`) with threshold 32 °C, emitting e.g. `herd:heat_window:<id>:<day>` with `enablingTool: 'shear_wool'` when `!shearReliefActive(herd, ordinal)` and `'manage_livestock action=shelter'` otherwise; include `fleece` state (`wool.daysSinceShear`) in the message.
- **Positive regression:** with a seeded forecast ≥32 °C on the next day and an unshorn sheep flock, `buildObservation` emits the sheep heat-window alert naming `shear_wool`.
- **Negative regression:** forecast stays below 32 °C → no alert; a flock shorn inside `SHEAR_RELIEF_DAYS` still gets the advisory but names `manage_livestock action=shelter` (not shear).

---

## SH-04 — Medium — no worst-siting disclosure before the agent commits stock

- **Where:** `src/farmbench/tools/livestock/livestock.ts#buy_livestock` description/schema; `src/farmbench/tools/livestock/livestock.ts#livestockGuide`; `availableToolsForState` exposes `get_livestock_guide` (phase `*`) but it returns no pasture/paddock/rest or overstocking guidance.
- **Reality:** `HERD_HOUSING_CAPS.sheep = 80`, `PADDOCK_REST_DAYS_REQUIRED = 21`, `RESIDUAL_MIN_CM = 8`, `overstockingConditionPenalty`/`overstockingMortalityUplift` and `shearReliefActive` are all enforced at tick, but nothing warns the agent before purchase that the default confinement/pasture assignment will overgraze or expose the flock to summer strike.
- **Impact:** the agent can buy 80 head with no pasture and no rest plan and only learn after the first tick; SH-04 remains open per the current implementation notes.
- **Fix:** add a `siting` / `worstCase` block to the `get_livestock_guide` payload (or `buy_livestock` description) naming `HERD_HOUSING_CAPS.sheep`, the 21-day rest requirement, and the flystrike/heat exposure of an unshorn flock.
- **Positive regression:** `get_livestock_guide({species:'sheep'})` returns a `siting` block with the species cap and rest requirement.
- **Negative regression:** an out-of-range `buy_livestock` (7 or 81 head) is still rejected (`BATCH_BELOW_MINIMUM` / `HOUSING_CAP_EXCEEDED`) without mutating cash or livestock.

---

## SH-05 — Low — `WOOL_KG_PER_HEAD` 3.5 kg has no caller; the live clip is 8 lb/head

- **Where:** `src/farmbench/engine/animal-enterprises.ts#WOOL_KG_PER_HEAD` (exported, no caller outside its own module); live clip uses `src/farmbench/engine/livestock-husbandry.ts#WOOL_LB_PER_SHEEP_SHEARING` (`8`) via `shearingYield` / `applyWoolClip`.
- **Reality:** the prompt and catalog narrative say "WOOL_KG_PER_HEAD 3.5"; 3.5 kg ≈ 7.716 lb, not 8 lb. `shearWool` and the `wool` observation both use `shearingYield` (8 lb/head), so the exported kg constant is dead and misleading.
- **Impact:** an agent reading only the kg constant predicts ~10% less clip than the engine returns; harmless economically but a documentation/symbol drift.
- **Fix:** either derive `WOOL_LB_PER_SHEEP_SHEARING` from `WOOL_KG_PER_HEAD / KG_PER_LB` (`3.5 / 0.45359237 ≈ 7.72`) or delete the unused kg constant and publish lb as the single authority.
- **Positive regression:** `shearingYield(10).woolLb` equals `round(10 * WOOL_KG_PER_HEAD / KG_PER_LB)` after the fix.
- **Negative regression:** a second `shear_wool` in the same crop year still returns `ALREADY_SHEARED` and mints no second lot.

---

## SH-06 — Low — `manage_livestock` advertises neither `shear` nor `drench`; `famacha_score` maps to FEC

- **Where:** `src/farmbench/tools/livestock/registry-livestock.ts#MANAGE_LIVESTOCK_ACTIONS` and the `manage_livestock` description in `src/farmbench/tools/livestock/livestock.ts`.
- **Reality:** the dispatcher accepts `shear` (scope branch at `registry-livestock.ts` line ~391) and `drench` (`handleParasiteActions` in `registry-livestock-parasites.ts`), and `husbandry_task action:shear` / `shear_wool` / `manage_herd_work` also work — but the advertised action list/description omits both, and the sheep alias `famacha_score` delegates to `fec_test` (a faecal egg count, not an eyelid-colour FAMACHA score).
- **Impact:** agent friction: the doc string leads the agent to the lab `fec_test` path while the actual sheep drench action (`drench`) is undocumented; the name "FAMACHA" does not match what the handler computes.
- **Fix:** add `shear` and `drench` to `MANAGE_LIVESTOCK_ACTIONS` and the description, or remove the unused `shear` scope branch; document `famacha_score` as "FEC test (parasite burden)" or add the eyelid-score computation if FAMACHA is intended.
- **Positive regression:** the exported action enum is the union of actions the dispatcher accepts.
- **Negative regression:** a non-sheep herd still gets `VALIDATION_ERROR` for `famacha_score`/`scrapie_tag`.

---

## SH-07 — Low — sheep FEC/tag actions bypass the direct-chore phase allowance

- **Where:** `src/farmbench/tools/livestock/registry-livestock.ts#DIRECT_LIVESTOCK_CHORE_ACTIONS` and `chargeDirectChore`.
- **Reality:** `DIRECT_LIVESTOCK_CHORE_ACTIONS` lists the main husbandry mutations but not `fec_test`/`famacha_score` or `tag_id`/`scrapie_tag`; `chargeDirectChore` compares the raw `action` against the set, so these sheep compliance chores never increment `HERD_CHORE_PHASE_CAP` or invoice overtime, unlike feed/treat/breed.
- **Impact:** a phase allowance can be exceeded with paid-compliance FEC/tag work; small economic/accounting inconsistency, not a crash.
- **Fix:** include `fec_test`, `famacha_score`, `tag_id`, `scrapie_tag` (and `drench`, `shear`) in `DIRECT_LIVESTOCK_CHORE_ACTIONS`, or centralise the set on the canonical action names after alias resolution (`canonicalAction`).
- **Positive regression:** performing the (n+1)th FEC test in one phase reports `directCharge: true` and `overtimeCents > 0`.
- **Negative regression:** repeating the same `scrapie_tag` in the same phase is still rejected/charged once, not twice.

---

## SH-08 — Low — sheep cull uses literal `2190` instead of the growth-curve lifespan

- **Where:** `src/farmbench/engine/livestock-cohorts.ts#cullClassForHerd` (the `herd.speciesId === 'sheep'` branch: `const aged = age >= 2190;` and the `monthsLate`/reason literals).
- **Reality:** `SPECIES_GROWTH_CURVES.sheep.lifespanDays = 2_190` is the same number today, but the branch does not read it, so the two can drift silently. The lifespan is advisory for culling guidance, matching the still-open SH-08 caveat.
- **Impact:** dead-constant drift today; a future curve change would silently desynchronise the cull class.
- **Fix:** read `SPECIES_GROWTH_CURVES['sheep']?.lifespanDays ?? 2190` in the sheep branch.
- **Positive regression:** mutating the curve lifespan (test-only) changes the sheep `cullClass` threshold.
- **Negative regression:** a ewe with health 50 is still `lame_ewe` independent of age.

---

## Notes

- Prior report contents were replaced; every row above was re-derived from the current tree.
- No runtime probe was executed, so these findings are source-verified, not runtime-confirmed.

---

## Implementation status (2026-12-30)

All open findings were implemented and verified with targeted tests in
`tests/unit/entity-readiness/animals-sheep.test.ts` (35 tests, all passing).

| Id | Severity | Status | Files and symbols changed | Evidence |
|---|---|---|---|---|
| SH-01 | Medium | Implemented and verified | `src/farmbench/tools/livestock/livestock.ts#livestockGuide` (new sheep prerequisites branch), description of `get_livestock_guide` | `bun test tests/unit/entity-readiness/animals-sheep.test.ts` — `SH-01/SH-04 pre-purchase guide > positive` asserts sheep prerequisites and no `dairy_cow`/`milking_parlor`; `negative` asserts dairy/swine keep their own text |
| SH-02 | High | Verified still resolved (no code change) | `src/farmbench/engine/observe-alerts.ts` pre-feed alert path unchanged | Existing sheep tests `SH-06 pre-feed copper observation` positive/negative pass |
| SH-03 | Medium | Implemented and verified | `src/farmbench/engine/observe-alerts.ts` `environmentalReadinessAlerts` and `domainObservationAlerts` sheep branch; `shearReliefActive` import | `SH-03 forward heat-window advisory > positive` asserts unshorn flock on a seeded hot day emits `herd:heat_window:H-SHEEP` with `enablingTool: shear_wool`; `negative` asserts a shorn flock names shelter and a cool day emits no alert |
| SH-04 | Medium | Implemented and verified | `src/farmbench/tools/livestock/livestock.ts#livestockGuide` new `siting` block (`housingCapHead`, `paddockRestDays`, `residualMinCm`, `shearReliefDays`, `worstCase`) | Same `SH-01/SH-04` positive test asserts cap 80, rest 21 d, residual 8 cm, and `shear_wool` in worstCase; negative out-of-range purchase tests unchanged |
| SH-05 | Low | Implemented (already present in tree) and verified | `src/farmbench/engine/animal-enterprises.ts#WOOL_KG_PER_HEAD` now derives from `WOOL_LB_PER_SHEEP_SHEARING * KG_PER_LB` (8 lb ≈ 3.63 kg) | New `SH-05 wool unit authority > positive` pins `WOOL_KG_PER_HEAD === 8 * KG_PER_LB`; `enh-sheep-shear.test.ts` re-run covers `ALREADY_SHEARED` |
| SH-06 | Low | Implemented and verified | `src/farmbench/tools/livestock/registry-livestock.ts#MANAGE_LIVESTOCK_ACTIONS` adds `fec_test`, `drench`, `housing_check`, `programme_status`, `shear`; `LIVESTOCK_ACTION_HANDLERS.shear` delegates to `shearWool`; `livestock.ts` description documents sheep actions and shear | `SH-06 advertised parasite actions > positive` asserts drench/fec_test are advertised and dispatch; new `shear` test asserts one clip and `ALREADY_SHEARED` on replay; `negative` asserts non-sheep aliases still reject |
| SH-07 | Low | Implemented and verified | `src/farmbench/tools/livestock/registry-livestock.ts#DIRECT_LIVESTOCK_CHORE_ACTIONS` adds `fec_test`, `famacha_score`, `drench`, `tag_id`, `scrapie_tag`, `shear`; `chargeDirectChore` uses `canonicalAction` | `SH-07 direct chore allowance > positive` asserts the 9th FEC test reports `directCharge: true` and `overtimeCents > 0`; `negative` asserts a repeated `scrapie_tag` returns `PRECONDITION_FAILED` and is not charged |
| SH-08 | Low | Implemented and verified | `src/farmbench/engine/livestock-cohorts.ts#cullClassForHerd` sheep branch reads `SPECIES_GROWTH_CURVES['sheep']?.lifespanDays ?? 2190` | `SH-08 sheep lifespan from the curve > positive` temporarily mutates the curve lifespan to 1000 and asserts cull at 1000 d / prime at 999 d; `negative` asserts a low-condition ewe culls independent of age |

Intentional behavior changes:
- The sheep heat-window alert fires at the tick's published intake onset (`HEAT_BANDS.intakeOnsetC = 28 °C`), matching the existing all-species loop, rather than the audit's illustrative 32 °C threshold.
- `manage_livestock` now advertises (and accepts directly) the parasite actions `fec_test`, `drench`, `housing_check`, `programme_status`; previously only the sheep alias `famacha_score` reached `fec_test`.
- The sheep guide payload gains an optional `siting` block.

