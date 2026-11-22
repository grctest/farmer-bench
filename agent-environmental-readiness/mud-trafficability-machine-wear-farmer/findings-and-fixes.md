# Findings and fixes — mud-trafficability machine-wear farmer

Severity-ranked findings from a source-verified audit of the trafficability/wear operational loop. Every section-4 symbol was opened in real source and its callers traced across `src/`. Runtime probes were unavailable (`bun` not on `PATH`; bundled binary fails with `CouldntReadCurrentDirectory`; injected `EIO`/`FileSystem.stat` errors on many reads), so findings are source-verified plus committed-artifact evidence. No live model provider was used. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | No weather/mud/frozen term in wear or fuel: `MachineWearInput` is `{hours, wearFactor}` with fixed 2/0.5, and fuel uplift is calibration+weight only. | 5–7 |
| F-02 | **Critical** | No forced-work path; unfit fields are hard-rejected, so "pushing through mud" cannot be attempted or scored. | 2, 4, 6, 7 |
| F-03 | High | `soilTrafficabilityReason` is dead code; no reason reaches tools/observation; frozen threshold disagrees with `isTrafficable`. | 1, 2 |
| F-04 | High | Saturated trigger practically unreachable under shipped rain/drainage; gate uses a stale nightly snapshot. | 2, 3 |
| F-05 | High | Work windows are read-only advisory; trafficability closes only `outdoor`; `enableWorkWindows` hardcodes seed `'farmbench'`. | 3 |
| F-06 | Medium-High | `rest_until_fit` is a dispatcher special case that waits for *owner* recovery, not field fit, and is not registered. | 3, 4 |
| F-07 | Medium | Frozen machinery effect is calendar-day + notice-only; `coldStartFailureRisk` has no caller. | 5, 6 |
| F-08 | Medium | Static `soil.saturation` (0.415–0.51) makes drown-out and wet-roll/compaction gates unreachable. | 2, 6 |
| F-09 | Medium | Blocked work idles and auto-cancels; `autoResumeDecision` has no production caller. | 4, 6 |
| F-10 | **Critical** | All fixed seeds lose ~$49k–$56k; no trafficability counterfactual or driver, so field-access skill has no scored payoff. | 7 |
| F-11 | Info (works) | Trafficability block, real wear/fuel ledger posts, breakdowns/downtime, status reads, 1460-tick clock. | all |

---

## F-01 — Critical — no weather-driven wear or fuel term

- **Evidence:** `MachineWearInput` (`src/farmbench/engine/machinery.ts:16-19`) declares only `hours` and `wearFactor`. `applyMachineWear` (`:47-62`) computes `wearPoints = min(5, hours * wearFactor * 0.1)` and mutates condition/engineHours/resale. All four production callers pass constants: `{hours, wearFactor:2}` on breakdown (`machinery-system.ts:146`), `{hours, wearFactor:0.5}` on normal operation (`machinery-system.ts:159`) and on work-order completion (`scheduler/index.ts:1178-1181`). `machineFuelBurnL` (`machinery.ts:621-639`) takes only `(hours, rateLPerHour, calibrationUplift)`; its uplift comes from `regimeFuelUplift` (`machinery-system.ts:338-363`) = calibration-overdue debits + `machineWeightFuelUpliftPct`. The scheduler prices fuel at a flat 12 L/field-hour (`scheduler/index.ts:1158`) and wear at `hours` (`:1159`).
- **Effect:** the same machine on saturated/frozen ground wears and burns exactly as on dry ground. The persona's differentiator is inert. [[lat.md/machinery-labor#Machinery wear]] [[lat.md/machinery-labor#Fuel and logistics]]
- **Fix:** add an optional soil/weather context to `MachineWearInput` and a `weatherWearMult` computed from `waterMm / fieldCapacityMm` and `temperatureC < 2` (published, calibrated band, e.g. 1.0 → 2.5); pass it from all three work callers using the field being worked. Add `terrainOrWeatherUplift` to `machineFuelBurnL` and fold it into `regimeFuelUplift` and `fuelLitresValue` (`scheduler/index.ts:1158`). Persist `mudWorkHours`/`weatherWearDelta` on the machine seam and echo them in `get_machinery_status`. Add a fixed-seed mud-vs-control assertion of strictly greater condition loss and fuel burn.

## F-02 — Critical — no forced-work / traffic override path

- **Evidence:** `createPlantingWorkOrder` rejects unfit fields with `FIELD_NOT_TRAFFICABLE` (`registry-work-order-planting.ts:198-200`, zoned `:893-894`); the harvest helper does the same (`registry-work-order-harvest.ts:70-72`, `:296-297`). No `trafficOverride`/`force` argument exists on those tools, and the scheduler skips unfit work (`scheduler/index.ts:525`) with no override branch. `FIELD_NOT_TRAFFICABLE` is a closed result code (`tool-codes.ts:151`).
- **Effect:** there is no decision "push through mud and pay for it" to audit — only "do not work". The prompt's profitability question (does the year punish pushing through?) is unrepresentable. [[lat.md/scheduler#Work orders]]
- **Fix:** add an explicit, documented `trafficOverride:true` argument to planting/harvest work orders that converts the rejection into a costly accepted order; the scheduler must then process it through F-01's weather multipliers and a mud-driven breakdown uplift. Return a `mudWork` notice with the expected extra cost. Test that an override on an unfit field settles real extra wear/fuel debits.

## F-03 — High — reason helper dead; no reason surfaced; threshold mismatch

- **Evidence:** `soilTrafficabilityReason` (`soil.ts:322-326`) returns `'saturated' | 'frozen' | 'trafficable'`; no production caller exists (only alias `trafficabilityReason` at `:342` and public barrels). `get_field_status` exposes only `trafficable`, `soilWaterMm`, `soilTempC` (`observability.ts:161-163`); `FieldObservation` likewise (`observe.ts:173-190`, `:676`). `buildObservation` includes `workWindowAlerts` (`observe.ts:961`) but no trafficability alert. Reason threshold `temperatureC <= 0` (`:324`) differs from block threshold `< 2` (`:449`).
- **Effect:** an agent seeing `trafficable:false` cannot tell whether to wait for dry-down or thaw, and a 1 °C field is blocked but would be mislabeled "trafficable". [[lat.md/crops#Soil]] [[lat.md/tools#Observations]]
- **Fix:** call `soilTrafficabilityReason` in the agronomy write-back and in both read surfaces; add `trafficabilityReason` to `FieldObservation` and `get_field_status`; align the frozen threshold to `< 2` in both helpers; add a `trafficability` observation alert with `enablingTool:'manage_work_windows'`.

## F-04 — High — saturated trigger practically unreachable; stale snapshot

- **Evidence:** `isTrafficable` (`:448-456`) blocks when the plant-available water fraction reaches 0.95. `dailyWeather` (`weather.ts:103-148`) produces `precipMm = (MONTHLY_NORMALS.precip / daysInMonth) * rainIntensity` with intensity ≤ ~3.125× (≈8–13 mm on wet growing-season days). `createSoil` starts at `0.7 * fieldCapacityMm` (`soil.ts:189`); `updateSoilWithFlux` drains above field capacity (`:356-359`) and caps infiltration at 50 mm (`:350`). `field.trafficable` is written only at Night (`agronomy.ts:859`).
- **Effect:** a saturated block essentially never fires; frozen fires in winter when little fieldwork is planned, so the agent rarely experiences the mechanic. [[lat.md/weather#Daily weather]]
- **Fix:** recalibrate the fraction/threshold to the shipped rain distribution, add a bounded 2–3 day rain accumulator so multi-day wet spells can close a field, recompute at point of use, and add a fixed-seed assertion that a spring field flips `trafficable:false` at least once.

## F-05 — High — work windows advisory; trafficability only closes `outdoor`; seed bug

- **Evidence:** `assessWorkWindow` (`work-windows.ts:101-138`) consults `trafficable` only in the `outdoor` status (`:124-136`); `spray` and `harvest` depend on smoke/lightning only (`:116-123`). `manage_work_windows read` returns `state` unchanged (`registry/work-windows.ts:46`) and has no scheduler caller. `enableWorkWindows` seeds flags with the literal `'farmbench'` (`work-windows.ts:77`) while `advanceWorkWindowNight` uses the run seed (`:93`). `workWindowAlerts` (`:141-172`) emits no trafficability reason.
- **Effect:** a saturated field still reports `harvest: open`/`spray: open` from the tool, contradicting the hard gates in stage 2; no window result blocks work. [[lat.md/weather#Work windows]]
- **Fix:** make `assessWorkWindow` the single fit-gating source of truth (call from scheduler and order creation), apply `closed` to every field-touching category, add a `trafficability` alert, and pass `context.seed` into `enableWorkWindows`.

## F-06 — Medium-High — `rest_until_fit` waits for the owner, not the field

- **Evidence:** `rest_until_fit` is not in the tool registry; it is handled in `dispatcher.ts:1263-1290`, reading `ownerRecoveryGuidance`, taking `recoveryNights = max(2, owner.recoveryDaysRemaining)` (`:1264-1267`), and sleeping 2–30 nights. It never reads `field.soil` or `trafficable`. It is advertised in owner/hint strings (`wellbeing-system.ts:507,510`; `dispatcher.ts:1050,1053`).
- **Effect:** the only apparently fit-oriented wait primitive is an owner-injury recovery sleep; a field-access-smart agent calling it to wait out mud gets an arbitrary delay. [[lat.md/runner-internals#Phase control and reflection]]
- **Fix:** rename it `rest_until_owner_fit` and add a registered `wait_for_fit` / `rest_until_field_fit` tool that sleeps in bounded steps until `isTrafficable(field.soil)` is true, returning the reason and reopening day.

## F-07 — Medium — frozen machinery effect is calendar/notice-based; helper dead

- **Evidence:** `coldStartFailureRisk` (`machinery.ts:641-648`) has no production caller. Live cold logic: `isFreezingSeason(day)` is calendar-only (`machinery.ts:598-600`, ≤45/≥330); `machinery-system.ts:123-130` adds `COLD_START_UPSET_PCT = 0.05` only when `inRegime`, `fuelTankL > 0`, `winterDiesel !== true`; `applyFuelColdNotice` (`:735-769`) is notice-only. `springFrostRestrictionsActive` (`machinery.ts:8` re-export) feeds axle limits in `calibrated-livestock.ts:418-429`, not wear.
- **Effect:** no frozen-soil consequence; cold is a narrow fuel-grade/calendar effect. [[lat.md/machinery-labor#Machinery wear]]
- **Fix:** wire `coldStartFailureRisk` into the cold breakdown path or delete it; key the cold wear/fuel/breakdown terms on `field.soil.temperatureC < 2` and on work actually being attempted, not just calendar day.

## F-08 — Medium — static saturation keeps wet consequences shut

- **Evidence:** `SOIL_NITROGEN_BASELINES` fixes `saturation` to 0.415–0.51 (`soil.ts:89-132`); `createSoil` copies it once (`:198`); `updateSoilWithFlux` (`:345-430`) never recomputes it. Drown-out requires `soil.saturation >= 0.99` (`agronomy.ts:1058`); wet-roll/compaction gates use `saturation > 0.85` and `downForceEstablishmentFactor` wet branches (`crop-interventions.ts#downForceEstablishmentFactor`).
- **Effect:** a genuinely soaked field cannot drown a stand or trigger a wet-ground wear debit, even when `waterMm` is at field capacity. This is adjacent to — not the same as — the working `isTrafficable` path. [[lat.md/crops#Soil]]
- **Fix:** compute dynamic water-filled pore space (`waterMm / (saturation * 1000)`, already derived transiently in `updateSoilWithFlux:387-395`) at each gate; add a regression that heavy rain flips `tooWet` and applies the roll debit.

## F-09 — Medium — blocked work idles then auto-cancels; no fit-based resume

- **Evidence:** queued dispatch skips unfit fields (`scheduler/index.ts:522-529`) with no resume condition; `autoResumeDecision` (`scheduler/carry-over.ts`) has no production caller (only public-barrel exports). Overdue orders bump priority and cancel `overdue_window_closed` past `OVERDUE_AUTO_CANCEL_DAYS` (`scheduler/index.ts:1051-1087`). [[lat.md/scheduler#Carry-over and resume]]
- **Effect:** unfit work becomes a silent lost opportunity rather than a rescheduled task; the agent has no signal naming the enabling tool.
- **Fix:** on the `!trafficable` dispatch branch, set `resumeWhen:'trafficable'` plus an alert, and wire `autoResumeDecision` into the Night pass so fit-gated orders resume when conditions clear.

## F-10 — Critical — no profitable seed; no trafficability counterfactual

- **Evidence:** `docs/reference/scripted-year-baseline.json` (read via retry) records `profitCents` −5,634,594 / −5,100,325 / −4,928,778 for seeds 1/2/3, all `profitable:false`, one harvested lot. `README.md:3-7` and [[lat.md/validity-evidence#Baselines]] note fixed costs/yield need calibration and no profitability floor is enforced. No `mud`/`trafficability` lifecycle driver or metamorphic relation exists ([[lat.md/runner-scripts#Lifecycle drivers]], [[lat.md/validity#Exploits, metamorphic, and counterfactual]]).
- **Effect:** even a perfect trafficability policy cannot make the year profitable, and no published experiment shows it beats a naive planter — the persona's skill is unscored.
- **Fix:** after F-01–F-09, add a `trafficability_response` driver with patient vs forced arms and assert patient NAV > forced NAV on seed 1; add a "wetter soil → lower NAV" metamorphic relation and counterfactual; rebalance fixed costs/yields and enforce a profitability floor in `scripts/check-reference-year.ts` and the V-gates.

## F-11 — Info — verified working (no fix required)

- `get_field_status` (`observability.ts:91-221`) and `get_machinery_status` (`machinery.ts:144-221`) reads; observation fields (`observe.ts:173-190,672-685`).
- Real `isTrafficable` computation and nightly `field.trafficable` write-back (`soil.ts:448-456`; `agronomy.ts:789-799,859`), with flood and tile-drainage reopening (`:790-799`).
- Real hard gates: `FIELD_NOT_TRAFFICABLE` at order creation (`registry-work-order-planting.ts:198,893`; `registry-work-order-harvest.ts:70,296`) and scheduler dispatch/resume (`scheduler/index.ts:525,829,871`).
- Real wear/fuel ledger settlement and machine mutation (`scheduler/index.ts#postWorkOrderCosts:930-971`; `machinery-system.ts:98-172`), seeded breakdowns, downtime, and order pausing (`:112-203`).
- Registered `manage_work_windows` tool with usable fallback keys (`registry/work-windows.ts:18-62`; `input-schema-fallbacks.json`).
- Four-phase/365-day clock (1460 ticks; `clock.ts#PHASE_WINDOWS`, `calendar.ts#TICKS_PER_CROP_YEAR`), dual-basis scoring (`scoring.ts#scoreFarmRun`), standard/ruleset separation ([[lat.md/architecture#Rulesets and comparability]]).

## Recommended fix order

1. **F-01, F-02** — define the forced-work trade-off and give wear/fuel a weather term; without these the persona has no mechanic to exercise.
2. **F-03, F-04** — surface the reason and calibrate the saturated trigger so fields actually close and the agent can tell why.
3. **F-05, F-06** — turn work windows into a real gate and add a genuine fit-wait tool so the agent can act on the signal.
4. **F-07, F-08, F-09** — make frozen/wet consequences and fit-based resume real, removing dead/notice-only paths.
5. **F-10** — rebalance economics, enforce a profitability floor, and publish a trafficability counterfactual; verify patient beats forced on seed 1 once runtime probes are available.
