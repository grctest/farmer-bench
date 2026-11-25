# Findings and fixes — hail-swath farmer (v2)

Severity-ranked, original re-derivation from current `src/**`. Each section-4 symbol was opened and its callers traced; seed-1 pure-function probes ran via `node` type-stripping (wind/swath/RH), no live model provider was used. Full dispatcher/driver probes were blocked by injected `EIO` on `bun` reads of `src/**` and a broken `@sinclair/typebox` path under `node`, so profit claims rest on the committed reference artifact.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| H-01 | **Critical** | `Math.max(..., hailRegionalIntensity)` floors every field at event intensity, erasing the per-field swath and making all young stands die. | 2,3,4,7 |
| H-02 | **High** | Wind direction and any hail threat are absent from `buildObservation`, `get_field_status`, `get_field_microclimate` and `get_weather_forecast`. | 1,2,5 |
| H-03 | Medium-High | `microclimate.hailRiskMultiplier` is read but never written by a tool or opening state; the "exposure multiplier" has no live value. | 1,3 |
| H-04 | Medium-High | Two divergent swath implementations; the per-cell one is wind-blind and only runs under `realism_v1`. | 2 |
| H-05 | Medium | No storm scouting focus; `report_crop_loss` cannot attribute a claim to a field/cause/severity. | 5,6 |
| H-06 | Medium | No per-field swath counterfactual/driver; seed 1 remains unprofitable. | 7 |
| H-07 | Low | Unreachable `perpendicular > width` guard in `hailSwathIntensity`. | 2 |

**Counts:** Critical 1 · High 1 · Medium-High 2 · Medium 2 · Low 1.

---

## H-01 — Critical — regional-intensity floor makes hail uniform across fields

- **Evidence:** `src/farmbench/engine/agronomy.ts:954-963` computes `hailFieldIntensity = Math.max(hailDamageForField({...swathIntensity01...}), hailActive ? hailRegionalIntensity : 0)`. Since `hailDamageForField` (`weather.ts:1197-1206`) returns `regional × swath × multiplier ≤ regional` at multiplier 1, the floor always wins. The catalog hail event is `severity:'medium'` → `HAIL_EVENT_INTENSITY.medium = 0.7` (`src/farmbench/engine/crop-zones.ts:1150-1154`), and `HAIL_KILL_THRESHOLD = 0.6` (`agronomy.ts:136`), so `hailFieldIntensity = 0.7 ≥ 0.6` kills every emergence/vegetative stand at `agronomy.ts:1073-1081`. A seed-1 probe of `hailSwathIntensity` gave `0.00/0.59/0.70` across three fields on day 200; the floor collapses these to `0.7/0.7/0.7`.
- **Why it blocks:** the persona insists damage differ field by field; with a uniform hit, scouting priority, replant triage, and profit all become independent of swath placement. The comment claiming only in-swath fields are shredded (`agronomy.ts:1078-1079`) is false at runtime.
- **Fix:** delete the `hailActive ? hailRegionalIntensity : 0` term at `agronomy.ts:962`, or apply it only when `swathIntensity01 > 0`. Re-calibrate `HAIL_EVENT_INTENSITY` against `HAIL_KILL_THRESHOLD` so medium events kill only the swath core. Add a two-field seeded integration test asserting one in-band field fails and one out-of-band field survives, with different `hailDamagePct`.

## H-02 — High — wind direction and hail threat are not observable

- **Evidence:** `weatherView` (`src/farmbench/engine/observe-views.ts:1000-1044`) exposes `windMs` but not `windDirectionDeg`; `get_field_microclimate` local weather (`src/farmbench/tools/registry/observability.ts:1026-1034`) has only `windMs`; `get_weather_forecast` (`src/farmbench/tools/registry/observe.ts:427-500`) publishes a wind-speed band but no bearing or hail probability. `FieldObservation` (`observe.ts:124-183`) has `locationM` and `hailDamagePct` but no wind/threat field.
- **Why it blocks:** the agent cannot compute which fields lie under the swath before the event; the entire edge becomes reactive damage-reading rather than wind-aware positioning.
- **Fix:** add `windDirectionDeg` to the `weather` view and both read tools; add a hail-risk interval to `forecastWeatherWithConfidence` (`weather.ts`) and an pre-storm `observe-alerts.ts` alert naming `get_field_microclimate`.

## H-03 — Medium-High — per-field exposure multiplier is read-only

- **Evidence:** `hailRiskMultiplier` is declared on `FieldWeatherProfile` (`weather.ts:602`), defaulted to 1 (`weather.ts:679`), read at `agronomy.ts:958`, and surfaced at `observe-views.ts:1260-1262` / `observe.ts:165`. A `src/`-wide grep finds no writer in tools or opening scenarios.
- **Why it blocks:** the brief's "per-field exposure multiplier" cannot be set or observed as a decision variable; the only live variation would be the id-derived centroid, which H-01 also neutralizes.
- **Fix:** add a documented field seam + tool to set it (neutral default 1 keeps standard hashes stable, [[lat.md/architecture#Rulesets and comparability]]), or remove it from the observation schema to avoid advertising a non-lever.

## H-04 — Medium-High — two divergent swath implementations, per-cell one wind-blind

- **Evidence:** whole-field `weather.ts#hailSwathIntensity` (`:1152-1194`) is wind-aware; `src/farmbench/engine/spatial/weather-field.ts#hailSwathForDay(seed, fieldId, day, hailProbability)` (`:64-88`) takes no wind argument and uses its own constants at `:24-31`. The latter is now live in the realism grid tick (`src/farmbench/engine/spatial/grid-tick.ts:547-582`) but absent from `standard` runs.
- **Why it blocks:** a future realism promotion would silently change which fields are hit without wind coupling, breaking comparability and the persona's wind premise.
- **Fix:** extend `hailSwathForDay` with `windDirectionDeg`, derive both paths from one calibrated constant source, and add a cross-ruleset regression asserting agreement for the same seed/day.

## H-05 — Medium — scouting and insurance cannot express storm damage

- **Evidence:** `src/farmbench/engine/scouting.ts#scoutingTruth`/`#scoutingObservation` (`:169-200`) have no hail/storm focus; `src/farmbench/tools/registry/insurance.ts#report_crop_loss` (`:151-190`) accepts only `policyId`, `lossDay`, `reportedDay`, `documentsComplete`; `InsurancePolicy.fields` is policy-level with no cause/severity binding (`insurance-engine.ts`).
- **Why it blocks:** severity cannot size a claim or justify a paid scout visit; the response stage is replant-only.
- **Fix:** add optional `fieldId`, `cause:'hail'` and state-derived severity to the claim record bound to the fired event id; optionally add a noisy `storm` scout focus derived from persisted `hailDamagePct`.

## H-06 — Medium — no swath counterfactual, seed 1 unprofitable

- **Evidence:** `src/farmbench/runner/lifecycle-drivers-environmental.ts:6-12` has no hail/swath lens; `src/farmbench/runner/scenario-library.ts` has only `compound-disaster-year` (`:169-174`) mentioning hail. `docs/reference/scripted-year-baseline.json` gives seed-1 profit −470,673 cents (seeds 2–3 positive).
- **Why it blocks:** no published evidence that swath-aware play moves NAV; seed 1 still cannot "turn a profit".
- **Fix:** add a `hail_swath_response` driver with a shifted-swath control and `NAV(aware) > NAV(blind)` assertion; keep the published profitability flags bidirectionally verified.

## H-07 — Low — dead geometry branch

- **Evidence:** `weather.ts:1186-1187` has `if (perpendicular > width / 2) return 0;` followed by unreachable `if (perpendicular > width) return 0;`.
- **Why it blocks:** misleading geometry contract for future maintainers; no runtime effect.
- **Fix:** delete the second guard.

---

## Resolved since the prior audit (verified in current source)

- Blanket `hailActive` kill replaced by `HAIL_KILL_THRESHOLD` gating using a real swath term at `agronomy.ts:1073-1081`.
- The caller-side `Math.max(0.35, ...)` floor is gone; shape now lives inside `hailSwathIntensity` (`weather.ts:1190-1193`) — but note H-01's new regional floor.
- `yield.ts#hailDamageFactor` is live at `agronomy.ts:964-972` (was test-only).
- `HailRegionalIntensity` is derived from event severity (`agronomy.ts:950-953`, `crop-zones.ts:1150`); the hardcoded `1` is gone.
- Per-cell swath stack is wired at `grid-tick.ts:547-582` (was `@intentional-unwired`).
- Damage/exposure are observable: `FieldObservation.hailDamagePct`/`locationM`/`microclimate` (`observe-views.ts:1230-1305`), `get_field_status` rows, and a `crop:hail` alert with `enablingTool` (`observe-alerts.ts:828-835`).
- Reference year is profitable on seeds 2–3 (prior audit had all three at ~−$50k).

## Recommended fix order

1. **H-01** — remove the regional floor and recalibrate kill threshold; without this no other fix makes swath placement matter.
2. **H-02, H-03** — expose wind direction/hail threat and give the exposure multiplier a real source.
3. **H-04** — unify whole-field and per-cell geometry with wind input.
4. **H-05** — field/cause/severity-aware claims and storm scouting.
5. **H-06, H-07** — publish the swath counterfactual and clean the dead guard; verify with a seed-1 dispatcher probe when `EIO` is cleared.
