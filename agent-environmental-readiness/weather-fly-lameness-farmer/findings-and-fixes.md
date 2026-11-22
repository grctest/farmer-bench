# Findings and fixes — weather-fly-lameness farmer

Severity-ranked findings from a source-verified audit of the weather-driven fly/lameness husbandry loop. Every section-4 symbol was opened in real source and its callers traced across `src/`, the tool registry, night passes, work-order/simulation paths and the committed reference artifact. The intended fixed-seed dispatcher/driver probe could not run: there is no `bun` on `PATH`, `/workspace/.tools/bun` fails with `Input/output error`, and `/home/opencode/bun` fails with `error loading current directory`; many `src/**` reads also inject EIO. No live model provider was used. Profit findings therefore rest on `docs/reference/scripted-year-baseline.json`. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | Footbath/lameness penalty is unrelievable: `lastFootbathOrdinal: null` is hardcoded, so wet-day lameness always lands. | 3, 5 |
| F-02 | **Critical** | `+0.25`/tick health recovery exceeds every husbandry health penalty, so fly/lameness never reach health, condition, welfare or NAV. | 2, 3, 6, 7 |
| F-03 | **Critical** | No fixed seed is profitable and no husbandry driver/counterfactual exists; even perfect husbandry cannot move NAV. | 7 |
| F-04 | **High** | Fly/lameness mortality divided by 4 then floored to whole head — typical herds never lose an animal. | 2, 6 |
| F-05 | **High** | No fly/lameness/shear pressure in observation or `get_herd_status`; `get_profit_levers` recommends unregistered `shear_wool`. | 1, 2, 3, 4 |
| F-06 | Medium-High | Barn hygiene is a disease/predation lever, not a lameness lever; needs opt-in and does not echo its result. | 5 |
| F-07 | Medium | Dead/uncalibrated mechanics: `FLY_WINDOW_DAYS` unused, whole-year fly window, month-based shear advisory, dead `shearWool` helper. | 2, 4 |
| F-08 | Info (works) | Weather→penalty path, `fly_control`, `husbandry_task shear`, `checkBarnHygiene`, wool collect/sell, 1460-tick clock and dual-basis scoring are live. | all |
| F-09 | Info (environment) | Runtime probe unavailable (no `bun`, injected EIO); findings are source-verified plus committed artifact. | all |

---

## F-01 — Critical — footbath lameness penalty cannot be relieved

- **Evidence:** `herdDiscipline` calls `programmePenalties` with `lastFootbathOrdinal: null` (`src/farmbench/engine/livestock-husbandry.ts:206`) while passing FEC/housing stamps via `clockOrdinalOf` (`:196-214`). `programmePenalties` computes `daysSinceFootbath` from that input and penalises ruminants `+0.25`/day in a wet month when it is `null` or `> FOOTBATH_INTERVAL_DAYS` (`:488-502`, constant `:443`). The `footbath` handler writes only `parasiteProgramme.footbathRotationId` (`src/farmbench/tools/livestock/registry-livestock-parasites.ts:179-226`), never a footbath date; `footbathRotationId` is read only by the tool's own `rotated` flag and `programme_status` (`:192-194,312`). [[lat.md/livestock-systems#Preventive herd health]]
- **Effect:** every wet day (`weather.precipMm > 3`, `livestock-husbandry.ts:216`) penalises sheep, beef and dairy herds regardless of footbath upkeep. The published 21-day rotation interval is an unreachable gate and the paid tool is a no-op with respect to lameness.
- **Fix:** write `lastFootbathYearIndex`/`lastFootbathDay` in the `footbath` handler (`registry-livestock-parasites.ts:205-212`); resolve them to `lastFootbathOrdinal` in `herdDiscipline` (`livestock-husbandry.ts:205-206`) with `clockOrdinalOf`; add a test that a wet-day tick within 21 days of a footbath produces no lameness notice and a lower `healthPenaltyPerDay` than the unbathed control.

## F-02 — Critical — husbandry health penalties are neutralised by unconditional recovery

- **Evidence:** `updateLivestock` adds `+0.25` health per tick when `starved === false` (`src/farmbench/engine/livestock.ts:247-249`), four ticks per day. `dHealth = night ? discipline.healthPenalty : 0` (`src/farmbench/engine/livestock-tick.ts:364`) and `adjustedHealthPct` deducts it once per night (`:241-260`, call `:905`). The maximum possible deduction is `0.15 + 0.4 + 0.25 + 0.1 = 0.9` (`src/farmbench/engine/livestock-husbandry.ts:473,481,497,508`), so net daily health change is ≥ `+0.1` and `healthPct` is clamped at 100. `conditionDrift` only penalises health below 50 (`src/farmbench/engine/livestock-reserves.ts:168-173`), and growth-species condition uses weight only (`livestock-tick.ts:714-720,880-899`).
- **Effect:** managed and unmanaged herds have identical `healthPct`, `bcsTrend`, `welfarePremiumMultiplier` (`src/farmbench/engine/livestock-welfare.ts:110,157`) and sale price (`registry-livestock-sales.ts:453`). The persona's entire consequence model is cosmetic.
- **Fix:** make recovery debt-aware (do not heal while an active husbandry penalty exists) or apply `+0.25` once per day rather than per tick; pass `dHealth` into `conditionDrift` as an explicit stress term or blend `healthPct` into growth-species `conditionScore`; add a managed-vs-unmanaged counterfactual test on seed 1 asserting divergent `healthPct`, `conditionScore` and NAV.

## F-03 — Critical — no profitable fixed seed and no husbandry scenario

- **Evidence:** `docs/reference/scripted-year-baseline.json` records `profitCents` −5,634,594 / −5,100,325 / −4,928,778 for seeds 1/2/3, `profitable:false` on all three, `harvestedCropLots:1`. `README.md:3-7` and [[lat.md/agent-readiness#Post-v2 remediation pass]] state fixed-cost/yield calibration needs external data and no profitability floor is enforced. The only published driver is `scripted_farm_year` (crop-and-layer, `src/farmbench/runner/scripted.ts`); no fly/lameness driver or score band exists.
- **Effect:** even after the mechanics are fixed, nothing demonstrates that a careful husbandry agent can run a profitable season; welfare premium is constant (F-02), so shearing/hygiene/fly control are pure costs.
- **Fix:** after F-01/F-02 land, add a `fly_lameness_husbandry` driver that buys sheep, registers predation and runs `fly_control`, `footbath`, `husbandry_task shear` and `checkBarnHygiene`, publish its seed-1 band, and assert a managed arm beats an unmanaged arm on NAV. Enforce a profitability floor in `scripts/check-reference-year.ts` and V-gates after rebalancing fixed costs/yields with external data.

## F-04 — High — fly/lameness mortality is rounded away for ordinary herds

- **Evidence:** `dMortality = night ? discipline.mortalityRate / 4 : 0` (`src/farmbench/engine/livestock-tick.ts:365`), and `updateLivestock` computes `mortality = starved ? ceil(head*rate) : floor(head*rate)` (`src/farmbench/engine/livestock.ts:234-236`). Fly mortality is 0.0004 (other species) or 0.001 (unshorn sheep) (`livestock-husbandry.ts:482`), giving 0.0001–0.00025/night; a 50-head flock yields 0.005–0.0125 head, floored to 0 every night. The footbath penalty adds no mortality at all.
- **Effect:** strike never kills a typical animal; the mortality term is only meaningful for herds of thousands, which the standard opening does not provide.
- **Fix:** accumulate fractional expected deaths in a bounded herd seam and release whole deaths with a seeded Bernoulli draw, or divide by 4 only once when converting an annual rate; add a test that an unshorn sheep flock suffers measurable attrition over a hot season versus a shorn/fly-controlled control.

## F-05 — High — no pressure observation and a dead profit-lever tool

- **Evidence:** `buildObservation` has no fly/lameness/shear alert source (`src/farmbench/engine/observe.ts:940-969`); `HerdObservation` (`:193-210`) exposes `healthPct`/`avgWeightKg`/reserves but not `parasiteProgramme`, fly window or shear age. `get_herd_status` returns `care` and `bcsTrend` but not `daysSinceShear` (`src/farmbench/tools/registry/foundation.ts:246-249`), and `careStatus` omits shear (`care.ts:213-258`). The `wool` lever names `tool: 'shear_wool'` (`src/farmbench/engine/profit-opportunities.ts:163-166`) but no such tool is registered in `src/farmbench/tools/`, while `get_profit_levers` passes the lever list through verbatim (`src/farmbench/tools/registry/profit-levers.ts:13-43`). [[lat.md/tools#Observations]]
- **Effect:** an agent cannot see pressure before the nightly notice, cannot confirm shear relief, and can be sent to a nonexistent tool by the built-in advisory surface.
- **Fix:** add `flyPressure`/`lamenessPressure`/`shearReliefActive` fields to `HerdObservation` and a `husbandryDisciplineAlerts()` source with `enablingTool` values (`manage_livestock` with `action=fly_control`/`footbath`, `husbandry_task` with `task=shear`); add `shearDays` to `careStatus`; retarget the `wool` lever to `husbandry_task` or register a real `shear_wool` wrapper.

## F-06 — Medium-High — hygiene is a disease lever, not a lameness lever

- **Evidence:** `checkBarnHygiene` mutates `beddingConditionPct`, `pestCount`, `lastHygieneDay` and care ledgers (`src/farmbench/engine/predation.ts:321-356`) and requires `herd.predation` to exist (`:327-328`, opt-in at `tools/registry/predation.ts:40-46`). Its only downstream use is `predationIntroductionMultiplier` (`:476-484`) called at `src/farmbench/engine/livestock-tick.ts:496`. `programmePenalties` has no bedding/hygiene input (`livestock-husbandry.ts:458-514`). The `hygiene` tool returns only `{id, costCents}` (`tools/registry/predation.ts:89-99`). [[lat.md/livestock-systems#Predation and barn hygiene]]
- **Effect:** an agent that invests in barn hygiene gets no lameness relief; a naive call on an unregistered herd returns `NOT_FOUND` with no enabling hint.
- **Fix:** echo the new bedding/pest values from the tool; add `enablingTool: 'manage_predation'` to the `NOT_FOUND` result; either wire a hygiene credit into the wet-month footbath gate or correct docs to state hygiene affects disease introduction only.

## F-07 — Medium — dead/uncalibrated shearing and fly-window mechanics

- **Evidence:** `FLY_WINDOW_DAYS = 90` (`src/farmbench/engine/livestock-husbandry.ts:440`) has no caller; the live gate is a whole-year string `FLY-${yearIndex}-summer` (`:204`, `:476`). `SHEAR_HEAT_RELIEF_MONTHS = [6,7,8]` (`:1154`) is used only as an advisory boolean in the `husbandry_task` result (`tools/registry/animal-care.ts:466-473`), while real heat relief requires `tMaxC >= 32` (`:331`). `shearWool` (`src/farmbench/engine/animal-enterprises.ts:149-188`) has no callers; live wool comes from `husbandry_task` + `collect` (`registry-livestock.ts:183-187,541-598,826`). [[lat.md/livestock-systems#Routine procedures]]
- **Effect:** one summer payment gives year-long fly prevention rather than 90 days; the advisory can contradict the engine; two shearing paths exist with divergent state stamps.
- **Fix:** day-stamp `flyControlDay` and enforce `FLY_WINDOW_DAYS`; derive the heat advisory from `tMaxC >= 32`; delete or wire `shearWool` so one clip path owns both `care.lastShear*` and `woolLastShearYearIndex`.

## F-08 — Info (verified working, no fix required)

- `dailyWeather` (`src/farmbench/engine/weather.ts:103-148`) and `weatherForRunDay` (`:956-971`) with `applyClimateRegime` (`:609-639`) produce hot/wet signals that reach `programmePenalties` via `herdDiscipline` (`livestock-husbandry.ts:98-134,194-219`). [[lat.md/weather#Daily weather]]
- `manage_livestock action=fly_control` (`registry-livestock-parasites.ts:228-269`) sets the exact window id the penalty checks, so strike prevention is genuinely reachable and consequential at the penalty level.
- `husbandry_task task=shear` (`tools/registry/animal-care.ts:195-205,284-311`) sets `care.lastShear*` through `recordCareTask` (`care.ts:314-318`), activating `shearReliefActive` for both strike and `SHEAR_HEAT_RECOVERY_SHARE` heat recovery.
- `manage_predation action=hygiene` (`tools/registry/predation.ts:89-99`) runs the paid `checkBarnHygiene` with real ledger/care/state mutation; the nightly decay pass runs on owner-only farms (`labor-system.ts:537-558`).
- Wool collect→sell chain is live (`registry-livestock.ts:541-598,826`; `registry-livestock-sales.ts:217-219`), so a sheared clip can reach cash.
- Generated fallback schemas expose `action`, `herdId`, `task`, `product`, `head` (`input-schema-fallbacks.ts:115-237`); no duplicate registration of the husbandry tools was found.
- Four-phase/365-day clock (1460 ticks) and dual-basis scoring (`scoring.ts#scoreFarmRun`) are intact.

## F-09 — Info (environment limitation)

- `bun` is absent from `PATH`; `/workspace/.tools/bun` fails with `Input/output error`; `/home/opencode/bun` fails with `error loading current directory`. Many `src/**` reads inject `FileSystem.open`/`stat` errors; source used for this audit was copied with retries and verified byte-identical for the primary symbol file. No live model provider was invoked. A future run with a working runtime should re-execute the seed-1 dispatcher probe and the husbandry counterfactual described in F-03.

## Recommended fix order

1. **F-01** — make footbath upkeep able to clear the wet-day lameness penalty (the only husbandry handle that is currently a pure no-op).
2. **F-02** — make health penalties survive recovery so condition/welfare can diverge; wire `dHealth` into condition drift.
3. **F-04** — make fly/lameness mortality actually land for ordinary herds.
4. **F-05** — expose fly/lameness/shear pressure and enabling tools in observation; retarget the dead `shear_wool` lever.
5. **F-06, F-07** — align hygiene with lameness (or document the boundary), enforce `FLY_WINDOW_DAYS`, and collapse duplicate shearing paths.
6. **F-03** — rebalance economics, enforce a profitability floor, add the husbandry driver/counterfactual, and verify a managed seed-1 herd beats an unmanaged one.
7. **F-09** — restore a runnable fixed-seed probe in this environment and re-run the runtime half of the audit.
