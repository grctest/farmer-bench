# Findings and fixes — frost-chain farmer

Severity-ranked findings from a source-verified audit of the full frost-chain operational loop. Every section-4 symbol was opened in source and its callers traced across `src/` (tool registration, dispatcher/work-order paths, night passes, canonical tick order and settlement). The intended fixed-seed dispatcher/driver probe could not run because this environment injects `Input/output error` / `EIO` failures on many `src/**` files and on the available `bun` binaries; no live model provider was used. Profit findings rest on the committed `docs/reference/scripted-year-baseline.json`. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | Frost stand-kill threshold (~−6 °C) is unreachable in-season; the `frost` event only depresses soil temp/GDD, never the kill gate. | 3 |
| F-02 | **High** | `frostKillFactor` is a binary kill gate in production; its graded damage is discarded. | 3 |
| F-03 | **High** | Arming is priced from the arming day's temperature, takes no forecast, ignores `frostProtectionOutcome.costCents`. | 5 |
| F-04 | **High** | No frost forecast/gate/arming/buffer/capacity in observations; no pre-night alert; `frostRiskFlag` is write-only. | 1, 4, 5 |
| F-05 | Medium-High | No arming capacity cap; structure cap enforced only by invariant; protected yield bonus clamped away. | 6 |
| F-06 | Medium-High | `corn` omitted from tender list; both gates default to realized same-day low; `failedStandRisk` never applied. | 2 |
| F-07 | Medium | Harvest gate ignores the structural buffer and cannot be de-risked by prior arming. | 4 |
| F-08 | Medium | No frost-chain scenario/driver; scripted driver never arms protection. | 5, 7 |
| F-09 | **Critical** | No fixed seed is profitable; frost chaining cannot move NAV enough. | 7 |
| F-10 | Info (works) | Planting/harvest gate blocks, arming mutation + nightly resolution, buffer in kill gate, settled grade haircut, 1460-tick clock, dual-basis scoring, reachable tools. | all |

---

## F-01 — Critical — stand-kill threshold is effectively unreachable

- **Evidence:** `frostKillFactor` (`src/farmbench/engine/timing-curves.ts:207-219`) returns 0 only when `gap / slope >= 1`; for tender crops `hardinessThresholdC` returns 0 (`src/farmbench/engine/agronomy.ts:160-173`) and the non-hardened slope is 6, so `killFactor <= 0` needs `tMinC + buffer <= −6 °C` (`agronomy.ts:266-277,1046-1054`). Monthly tMin normals are +5…+18 °C in the growing season (`src/farmbench/engine/weather.ts:77-85`) with ±1 °C daily noise (`weather.ts:119-120`); buffers add +1…+4 °C (`protected-cultivation.ts:83-89`) and +3 °C when armed (`water-operations.ts:23`), pushing the kill threshold lower still. The `frost` event forces `fieldAirTemp = min(-2, mean)` (`agronomy.ts:526-530,557-559`) but feeds only soil temperature (`:697`) and GDD (`:777`), not the kill gate (`:1047`).
- **Effect:** a forecast or actual frost event almost never sets `deathCause:'frost'`; the persona's primary kill mechanic is inert. The kill *code* is real (`:1109-1122` sets `stage:'failed'`) but cannot be exercised by normal weather.
- **Fix:** give tender crops a positive hardiness (0…2 °C) and/or raise the slope so tMin ≈ −1…−3 °C can kill; route the active `frost` event's forced temperature into `frostKillGate`; add a fixed-seed assertion that a tender stand dies from frost in a shoulder-season window.

## F-02 — High — graded frost damage discarded

- **Evidence:** `killFactor` has exactly one production use — `if (killFactor <= 0 && ...)` at `agronomy.ts:1054`. Values in (0,1) are ignored. Graded frost quality comes from an unrelated `frostStressFactor(localWeather.tMinC, 0)` at `agronomy.ts:892-898` (`src/farmbench/engine/yield.ts:70-79`, threshold hard-coded 0).
- **Effect:** no partial frost injury settles into yield/quality; the documented "graded by frostKillFactor" behaviour ([[lat.md/crops#Planting timing and weather losses]]) is inaccurate.
- **Fix:** multiply `thermalQuality` by `frostKillGate(...)` (or a dedicated clamped `frostFactor`) so 0<factor<1 reduces cumulative quality; keep `stage:'failed'` for factor ≤ 0. Add a property test that a −3 °C night lowers harvest value but does not kill.

## F-03 — High — arming priced from wrong night, no forecast input, dead cost

- **Evidence:** `advanceWaterOpsNight` (`src/farmbench/engine/water-operations.ts:168-213`) resolves due arms with `dailyWeather(seed, clock.day)` at `:179` and passes that `tMinC` to `frostProtectionOutcome` (`:180-183`), but the guard is consumed on the following day (`agronomy.ts:1035-1052`), so the survival factor reflects the wrong night. `manage_water_ops action='frost'` passes only `fieldId` (`src/farmbench/tools/registry/water-operations.ts:42-57`). `frostProtectionOutcome` returns `costCents: 18_000` (`water-rights.ts:720`) that no caller reads; `armFrostProtection` uses a duplicate constant `FROST_PROTECTION_COST_CENTS` (`water-operations.ts:25,139-160`). [[lat.md/land-water#Water operations]]
- **Effect:** the agent cannot feed a forecast into arming; protection intensity is mispriced; two sources of truth for cost; arming can be net-negative on a warm night because the 0.7–0.85 survival factor multiplies `thermalQuality` (`agronomy.ts:1150`) even when no frost occurred.
- **Fix:** resolve against the target night's weather (`dailyWeather(seed, targetDay)` or the persisted forecast); extend the tool to accept `forecastMinC`/`targetDay` and store them on `FrostArmRecord`; consume one shared cost constant; add a guarded-vs-control counterfactual on a cold night.

## F-04 — High — frost state absent from observations; risk flag unreadable

- **Evidence:** `FieldObservation` (`src/farmbench/engine/observe.ts:173-190`) and `get_field_status` (`src/farmbench/tools/registry/observability.ts:158-185`) expose no frost forecast, gate, arming, buffer or guard fields. `buildObservation`'s alert assembly (`observe.ts:885-963`) has no forecast-frost source — `waterOpsAlerts` only fires for already-due arms (`water-operations.ts:421-432`). `frostRiskFlag` is written at planting (`registry-work-order-planting.ts:772`) and harvest (`registry-work-order-harvest.ts:262`) but read only by its declaration (`field-state.ts:152`) and a type check (`invariants-foundation.ts:118-119`). [[lat.md/tools#Observations]]
- **Effect:** an agent cannot perceive a cold-night risk before damage, cannot confirm arming from the compact observation, and cannot see the frost risk the tools themselves recorded.
- **Fix:** add `frostRiskFlag`, `protectedBufferC`, `frostArmed`, `frostGuardSurvivalFactor`, `frostForecastMinC` to `FieldObservation` and `get_field_status`; add `frostAlerts()` to `buildObservation` naming `manage_water_ops` as enabling tool; surface or delete `frostRiskFlag`.

## F-05 — Medium-High — capacity and buffer bound gaps

- **Evidence:** `frostArms` is unbounded (`water-operations.ts:53,161`) versus the 16-cap and `RECORD_CAP_EXCEEDED` for `heatedTroughs` (`:227-229`); no capacity number is published to `Observation.capacity` (`observe.ts:1111-1119`). `MAX_PROTECTED_STRUCTURES = 20` (`protected-cultivation.ts:58`) is checked only in `invariants-extra.ts:151-152`, not in `buildProtectedStructure` (`:140-200`). `PROTECTED_STRUCTURES[*].yieldMultiplier` (1.06…1.35, `:15-52`) is multiplied at `agronomy.ts:1001` then clamped into `[0,1]` at `:1019`.
- **Effect:** "work within protection capacity" has no real constraint to respect; a 21st structure fails the invariant with a crash instead of a rejection; the advertised yield uplift is largely cosmetic even though the frost buffer itself works.
- **Fix:** add `MAX_FROST_ARMS_PER_NIGHT` checked in `armFrostProtection` and surfaced in status/observation; validate the structure cap in `buildProtectedStructure`; apply the yield multiplier outside the physical-quality clamp.

## F-06 — Medium-High — tender list, forecast default and risk propagation

- **Evidence:** `FROST_TENDER_CROPS` (`water-rights.ts:639-645`) omits `corn` although `CROP_IDS` has both `corn` and `corn_early` (`src/farmbench/catalog/schemas.ts:44-45`). Both crop tools fall back to `dailyWeather(seed, state.clock.day).tMinC` when the agent omits `forecastMinC` (`registry-work-order-planting.ts:709-715`, `registry-work-order-harvest.ts:219-225`). `frostPlantingGate`'s `failedStandRisk` (0.3/0.65, `water-rights.ts:689`) is returned in a rejection but never stored on an override stand.
- **Effect:** full-season corn is ungated; the gates use realized weather rather than a forecast unless the agent manually supplies one; overriding frost carries no auditable stand-risk consequence.
- **Fix:** add `corn` to the tender list; wire a forecast source into both tools; persist `frostOverride`/`failedStandRisk` into effectData and have the agronomy kill gate read it.

## F-07 — Medium — harvest gate ignores protection

- **Evidence:** `frostHarvestGate` accepts `protectedBufferC` (`src/farmbench/engine/weather.ts:674,688`), but the tool call passes only `cropId`, `forecastMinC` and `override` (`registry-work-order-harvest.ts:226-232`). The settlement haircut (`crop-completion.ts:1011-1024`) is a flat `1 - qualityRisk`.
- **Effect:** a greenhouse/armed night protects the plant but not the harvest grade; the two defenses are inconsistent and prior frost chaining cannot de-risk an override.
- **Fix:** pass `frostBufferC(field)` (and a guard credit where applicable) into the harvest gate; add a settled-value test comparing protected vs unprotected overrides.

## F-08 — Medium — no frost-chain scenario

- **Evidence:** `scripted_farm_year` plants and harvests with no `manage_water_ops` call (`src/farmbench/runner/scripted.ts:431-443,500-529`); lifecycle drivers and stress packs ([[lat.md/runner-scripts#Lifecycle drivers]]) have no frost scenario. Runtime probes are blocked by EIO (folder README).
- **Effect:** no published evidence that frost-aware play beats naive play, and no reproducibility guard for the chain.
- **Fix:** add a `frost_chain` scenario/driver that reads forecasts, respects gates, arms, and reports a score band; add a seed-1 counterfactual.

## F-09 — Critical — no profitable fixed seed

- **Evidence:** `docs/reference/scripted-year-baseline.json`: seeds 1/2/3 profitCents −5,634,594 / −5,100,325 / −4,928,778, all `profitable:false`, one harvested lot. `README.md:3-7` and [[lat.md/validity-evidence#Baselines]] say fixed costs/yield need calibration and no profitability floor is enforced. With F-01/F-04, frost play is invisible to NAV.
- **Fix:** after F-01–F-04 land, add a frost-vs-control NAV counterfactual; rebalance fixed obligations/yields and enforce a published profitability floor in `scripts/check-reference-year.ts` and the V-gates ([[lat.md/validity#Calibration and performance]]); publish a frost-chain driver band.

## F-10 — Info (verified working, no fix required)

- `frostPlantingGate` (`water-rights.ts:661-708`) genuinely blocks with `FROST_RISK` and is called at `registry-work-order-planting.ts:721-744`; `plant_field` fallback exposes `forecastMinC`/`frostOverride`.
- `frostHarvestGate` (`weather.ts:670-716`) blocks without override and its `qualityRisk` is applied to settled lot value (`crop-completion.ts:1011-1024`; `market-sale-paths.ts#qualityAdjustedPriceCents`).
- `armFrostProtection` charges, de-dupes and mutates `frostArms` (`water-operations.ts:120-165`); `advanceWaterOpsNight` resolves arms, writes notices and guard fields (`:168-213`), and runs at Night on owner-only farms (`labor-system.ts:537-559,588-605`).
- `frostBufferC` (`protected-cultivation.ts:92-96`) is real, bounded per structure kind, and credited into both the kill gate and planting gate; `buildProtectedStructure` is a priced NAV-bearing mutation (`:140-200`).
- `frostKillGate` and the failed-stand mutation are real (`agronomy.ts:266-277,1054-1056,1109-1122`); graded sub-zero quality stress via `frostStressFactor` is live (`:892-898`).
- Four-phase/365-day clock (1460 ticks; `clock.ts#PHASE_WINDOWS`, `calendar.ts#TICKS_PER_CROP_YEAR`), dual-basis scoring (`scoring.ts#scoreFarmRun`), and tool reachability through the single registry (`tools/registry.ts:83,178`) are intact.

## Recommended fix order

1. **F-01, F-02** — make a forecastable frost actually damage/kill a tender stand and let partial damage settle into quality (the chain cannot be consequential without this).
2. **F-03, F-07** — price arming from the target night, expose a forecast input, unify cost, and credit protection in the harvest grade gate.
3. **F-04** — expose frost forecast, gate, arming, buffer and capacity in observations and add a pre-night frost alert so an agent can perceive and act on the mechanic.
4. **F-05, F-06** — add real capacity limits, clean cap rejections, a non-cosmetic yield bonus, `corn` coverage, and persisted override risk.
5. **F-08, F-09** — add a frost-chain scenario with a frost-vs-control counterfactual; rebalance economics, enforce a profitability floor, and verify a frost-aware agent beats a naive planter on seed 1 once runtime probes are available.
