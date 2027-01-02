# Findings and fixes

Re-derived on 2026-12-30 from the current tree for `prompts/plan-prompt/wildlife-03-crow.md`. Evidence class `source-verified` only — runtime behaviour was not re-probed.

No critical findings. The loop is exposed, reachable, executed, effective, observable, settled and repeatable; the defects are economic mispricing and hidden-truth disclosure.

---

## WLD-CROW-01 — High — Payback guard prices an annual cap against a per-day damage path

**Where**: `src/farmbench/engine/wildlife.ts#economicThresholdForSpecies` (:411–431) and `#wildlifeTreatmentDecision` (:434–499), read by `installWildlifeControl` (:782–797) and `wildlifeFieldFactor` (:590).

**What**: `maxYieldLossPct = min(0.18, 0.025 × 120) = 0.18` feeds `economicThresholdPressure`, producing `3400 / (100000 × 0.18 × 0.7) = 0.27`. The live path removes only `pressure × 0.025` per day and `fieldPestQuality` applies it through the daily-quality exponent (corn 0.15), so a full-pressure crow season removes at most `1 − 0.975^0.15` = 0.379% of value (379 cents/acre) — 6–9× less than the 3,400 cents/acre netting cost. The guard nevertheless returns `treat: true` at ≥ 0.27 and blocks below it.

**Fix**: make `economicThresholdForSpecies` price the same band the damage path integrates — e.g. compute `expectedSeasonLossFrac = 1 − Π_days (1 − band(day) × damagePerAnimalDay)^sensitivity`, or replace the 0.18 cap with `damagePerAnimalDay × exposureDays` on the *modeled* (band-weighted) exposure, and derive the threshold from that figure. Keep one authority (`economicThresholdForSpecies`).

**Positive regression**: fixed seed, corn, day 200, crow pressure 0.9; assert `wildlifeTreatmentDecision(bird_netting, 0.9).treat === false` and `netBenefitCentsPerAcre <= 0`, matching an integrated damage calculation.
**Negative regression**: force a profile with `damagePerAnimalDay = 0.2`, efficacy 0.7, cost 3,400; assert `treat === true` and `economicThreshold` agrees with the integrated season loss.

---

## WLD-CROW-02 — Medium — `get_wildlife_status` and the field observation publish hidden pressure and an exact damage factor

**Where**: `src/farmbench/tools/registry/wildlife.ts:207–219`, `src/farmbench/engine/observe-alerts.ts:4586`.

**What**: on a stale sighting, `decisionValues` falls back to `wildlifePressure(seed, state.clock, field)` and feeds `recommendations`; both surfaces publish `wildlifeFieldFactor(...)` exactly. The noisy-observation contract in `lat.md/precision-agronomy.md` is broken: after one paid activation the agent can read the hidden draw without another scout.

**Fix**: when `freshWildlifeObservation(field, clock)` is `undefined`, leave `recommendations` and the per-control `economicPayback` out and return `fieldFactor: undefined` (or derive the factor from the observation values, never from `wildlifePressure`). Keep `observedWildlifePressureStatus` as the one stale contract.

**Positive regression**: scouted field, clock advanced 31 days; assert `get_wildlife_status` returns `staleObservation: true`, `observedPressure: null`, no `recommendations`, and no `fieldDamageFactor`.
**Negative regression**: fresh sighting (age ≤ 30 d) still yields recommendations; `fieldDamageFactor` is either absent or computed from the observed values, never from the seed.

---

## WLD-CROW-03 — Medium — The install payback gate reads hidden pressure when the sighting is stale

**Where**: `src/farmbench/engine/wildlife.ts:785–790`.

**What**: `observations = fresh?.values ?? wildlifePressure(options.seed ?? 'farmbench', clock, field)`. An agent that once scouted the field can install a control 400 days later with the gate evaluated against hidden pressure it has not observed. The gate is therefore both a hidden-truth leak and an unadvertised subsidy.

**Fix**: drop the `wildlifePressure` fallback. When no fresh sighting exists, return `{ ok: false, code: 'STALE_OBSERVATION' }` (or `BELOW_ECONOMIC_THRESHOLD` with `enablingTool: 'scout_wildlife'`).

**Positive regression**: seeded field, clock advanced past 30 days since the last record; `install_wildlife_control` with `advisoryOnly` false returns a specific stale-threshold code and leaves cash, ledger and controls unchanged.
**Negative regression**: a fresh observation above the threshold still installs and charges the published cost.

---

## WLD-CROW-04 — Medium — The published 40–260 window collapses to 100–260

**Where**: `src/farmbench/engine/wildlife.ts#WILDLIFE_PROFILES.crow` (:57–60), `#wildlifePressure` (:270), `#wildlifeFlockPhase` (:92–110), `#wildlifeExposureDaysForSpecies` (:400–408).

**What**: with `peakDay = 200`, `spreadDays = 100`, the band `max(0, 1 − |day − 200| / 100)` is 0 for days ≤ 100, so the profile's `vulnerableFromDay: 40` is unreachable. `flockPhase` reports `absent` for days 40–99 and `exposureDays` publishes the 120-day cap rather than 220. The prompt's profile figure (active days 40–260) is not what the seeded band implements.

**Fix**: align the two numbers — either set `spreadDays: 160` (band spans 40–360, clamped to 260) or set `vulnerableFromDay: 100`, and derive `exposureDays` from the band's effective support. Update both the profile comment and `lat.md/precision-agronomy.md`.

**Positive regression**: for days 40–99, assert `wildlifePressure(...).crow === 0` and `wildlifeFlockPhase(crowProfile, 80) === 'absent'`, or assert the aligned profile produces a non-zero pressure on day 80 if the band is widened.
**Negative regression**: day 200 and day 260 stay inside the window; day 39 and day 261 remain 0 for every seed.

---

## WLD-CROW-05 — Medium — Sunflower harvest bird loss is decoupled from seeded crow pressure

**Where**: `src/farmbench/engine/wildlife.ts#birdDamagePctForExposure` (:539–556) and callers `crop-completion-harvest.ts:1315`, `crop-zone-commit.ts:554`, `observe-alerts.ts:1719`.

**What**: exposure damage accrues 0.8%/day past maturity up to 30% whenever a sunflower stand is mature, gated only by installed netting, with no `wildlifePressure` term and no crow-scout seam. A sunflower field at day 330 (crow pressure 0, `wildlifeFieldFactor === 1`) can still lose 30% to "birds", while at day 200 the same field has two disagreeing crow channels.

**Fix**: drive the exposure rate from seeded crow pressure (e.g. rate `= BIRD_DAMAGE_PCT_PER_DAY × wildlifePressure(seed, clock, field).crow`), or if it is intentionally a separate mechanism, rename it and exclude `sunflower` from `WILDLIFE_PROFILES.crow.crops` so the two models do not double-count.

**Positive regression**: sunflower at day 330 with no crow pressure draws 0 bird damage; day 200 with pressure 1 accrues at the full rate.
**Negative regression**: netting still reduces the exposure rate by its efficacy; the harvest lot persists the same `birdDamagePct` the observation publishes.

---

## WLD-CROW-06 — Low — The four-control cap is unreachable

**Where**: `src/farmbench/engine/wildlife.ts:766–774` with `WILDLIFE_CONTROLS` (:131–168).

**What**: active controls are de-duplicated by `controlId` before the cap check, and there are exactly four products, so `controls.length >= 4` cannot be reached by a fifth control. `MAX_WILDLIFE_CONTROLS_PER_FIELD` is advertised in the observation (`observe.ts:897`) but never binds.

**Fix**: either add more control products, or treat the cap as "max active records" and allow re-installation of the same product after expiry without dropping the count, or remove the advertised cap from the observation. Add a direct engine test that hits `RECORD_CAP_EXCEEDED`.

**Positive regression**: a state with four active distinct controls (built directly) returns `RECORD_CAP_EXCEEDED` on a fifth install.
**Negative regression**: an expired control frees its slot; installing it again succeeds and charges the published cost.

---

## WLD-CROW-07 — Low — Hard damage cliff at the threshold floor

**Where**: `src/farmbench/engine/wildlife.ts:590–596`.

**What**: `if (speciesPressure < pressureFloor) continue;` drops damage to 0 just below 0.27 and applies the full `pressure × 0.025` formula just above, so the damage curve jumps from 0 to ≈0.00675/day at the boundary. The threshold is meant to be an economic decision boundary, not a physical on/off switch.

**Fix**: replace the hard skip with an exceedance term (`max(0, pressure − pressureFloor)` or a linear ramp) so damage is continuous, or document the step as intentional in `lat.md/precision-agronomy.md`.

**Positive regression**: pressure 0.26 yields `wildlifeFieldFactor === 1`; pressure 0.28 yields a factor strictly between 0.99 and 1.
**Negative regression**: a pressure of 0 yields exactly 1; the cap of 0.18 is never exceeded.

---

## WLD-CROW-08 — Low — Install refusal payloads omit the recovery tool

**Where**: `src/farmbench/tools/registry/wildlife.ts:166`.

**What**: `install_wildlife_control` returns `{ state, code, data: { fieldId, controlId } }` for `INSUFFICIENT_FUNDS`, `BELOW_ECONOMIC_THRESHOLD` and `DUPLICATE_CONTROL`, while `scout_wildlife` returns `enablingTool: 'borrow_operating_line'`, `requiredCents` and `cashCents`.

**Fix**: return the same recovery shape — `enablingTool` (`scout_wildlife` for `BELOW_ECONOMIC_THRESHOLD`, `borrow_operating_line` for `INSUFFICIENT_FUNDS`, `get_wildlife_status` for `DUPLICATE_CONTROL`) plus `requiredCents`/`cashCents` where relevant.

**Positive regression**: cash below the netting cost returns `INSUFFICIENT_FUNDS` with `enablingTool: 'borrow_operating_line'` and `requiredCents`.
**Negative regression**: a below-threshold install returns `BELOW_ECONOMIC_THRESHOLD` with `enablingTool: 'scout_wildlife'` and leaves the state unchanged.

---

## WLD-CROW-09 — Low — `NO_WILDLIFE_OBSERVATION` points at `plant_field` for an already-planted field

**Where**: `src/farmbench/tools/registry/wildlife.ts:88`.

**What**: the all-zero branch hardcodes `enablingTool: 'plant_field'`, even though the branch is only reached when a stand exists (the fallow case is the other path). An agent on a planted field is told to plant.

**Fix**: choose the hint from state (`field.cropStand === undefined ? 'plant_field' : 'scout_wildlife'`) or omit it.

**Positive regression**: planted field with an all-zero seasonal draw returns `NO_WILDLIFE_OBSERVATION` pointing at `scout_wildlife`.
**Negative regression**: a fallow field still points at `plant_field`; no fee is charged in either case.

---

## WLD-CROW-10 — Low — `enforcePayback` is admitted but ignored

**Where**: `src/farmbench/tools/input-schema-fallbacks.ts:113–116` (schema keys), `registry/wildlife.ts:160` (only `advisoryOnly` is read).

**What**: providers see `enforcePayback` / `enforce_payback` in the closed schema, but the handler never reads them. A caller passing `enforcePayback: false` still gets the payback gate.

**Fix**: read `advisoryOnly === true || enforcePayback === false` in the handler (mirroring the legacy alias), or remove the key from the fallback table.

**Positive regression**: `install_wildlife_control` with `enforcePayback: false` and a below-threshold field installs and charges.
**Negative regression**: omitting both flags still refuses below the threshold.

---

## WLD-CROW-11 — Low — Alert hint ignores whether an active control targets the species

**Where**: `src/farmbench/engine/wildlife.ts:944–950`.

**What**: `hasActiveControls` is true for any active control, so a `rodent_control` on a crow-burdened field switches the alert's `enablingTool` from `install_wildlife_control` to `scout_wildlife` even though crow is unprotected.

**Fix**: compute coverage per species: `field.wildlife.controls.some(c => targetIds.includes(speciesId) && controlEfficacy > 0)`.

**Positive regression**: a field with only `rodent_control` active and crow pressure 0.6 still alerts with `enablingTool: 'install_wildlife_control'`.
**Negative regression**: an active `bird_netting` suppresses that hint for crow.

---

## Notes

- The prior report's "all anchors resolve, no findings" pass was replaced: this run re-derived behaviour from the current source and found the defects above.
- Runtime probes (fixed-seed dispatcher runs) were not performed in this pass.

---

## Implementation status (2026-01-02)

All eleven findings are implemented and verified. No finding is blocked.

| Finding | Severity | Status | Files / symbols changed | Test / probe evidence |
|---|---|---|---|---|
| WLD-CROW-01 | High | Implemented and verified | `engine/wildlife.ts`: `wildlifeSeasonLossShare`, `wildlifeProtectedSeasonShare`, `wildlifeMeanDailyDeficit`, `wildlifeBandDaySum`, `economicThresholdForSpecies(speciesId, control, cropValue, cropId)`, `wildlifeTreatmentDecision(..., cropId)` now price the season-averaged daily pest-quality deficit through the crop pest exponent; threshold can exceed 1 when no attainable pressure repays. `engine/observe-alerts.ts` passes the field crop. | `tests/unit/entity-readiness/wildlife-crow.test.ts` › WLD-CROW-01 (threshold solves cost exactly; 0.9 crow treats false; netBenefit ≤ 0). Updated stale expectations in `biofixes-wildlife.test.ts`, `agent-readiness-v6-vertebrate-pest-farmer.test.ts`, `engine/wildlife.test.ts`. |
| WLD-CROW-02 | Medium | Implemented and verified | `engine/wildlife.ts`: new `wildlifeObservedDamageBreakdown` (derived from the fresh noisy sighting, never `wildlifePressure`); `tools/registry/wildlife.ts` status + `engine/observe-alerts.ts` projection use it and omit the factor when stale. | `wildlife-crow.test.ts` › WLD-CROW-02 and WLD-CROW-02 negative; `wildlife.test.ts` stale-status test updated to `fieldDamageFactor: null`. |
| WLD-CROW-03 | Medium | Implemented and verified | `engine/wildlife.ts#installWildlifeControl`: fresh-sighting-only payback gate returning `SCOUT_REQUIRED`; no hidden-pressure fallback. | `wildlife-crow.test.ts` › WLD-CROW-03 (state cash unchanged); existing `wildlife.test.ts` install-gate test. |
| WLD-CROW-04 | Medium | Implemented and verified | `engine/wildlife.ts#WILDLIFE_PROFILES.crow`: `vulnerableFromDay` 100 (band support 100–260); `wildlifeExposureDaysForSpecies` counts band days instead of a 120-day cap (crow = 160). | `wildlife-crow.test.ts` › WLD-CROW-04 (days 39/40/80/99 → 0, flockPhase absent; day 150 in window; exposureDays = 160). |
| WLD-CROW-05 | Medium | Implemented and verified | `engine/wildlife.ts`: `sunflower` removed from `WILDLIFE_PROFILES.crow.crops`; `birdDamagePctForExposure` documented as the separate mature-stand bird-exposure channel. | `wildlife-crow.test.ts` › WLD-CROW-05 (crow pressure 0 on sunflower at 150/200/330; netting still reduces the exposure share); existing `enh-wildlife-lot-damage.test.ts`. |
| WLD-CROW-06 | Low | Implemented and verified | `engine/wildlife.ts`: added `scare_cannon` control product (five products, cap = 4) and restored the `RECORD_CAP_EXCEEDED` branch in `installWildlifeControl` with `enablingTool`/cap payload. | `wildlife-crow.test.ts` › WLD-CROW-06; `agent-readiness-v6-vertebrate-pest-farmer.test.ts` VP-62-7 now drives the real cap. |
| WLD-CROW-07 | Low | Implemented and verified | `engine/wildlife.ts#wildlifeDamageBreakdown`: no threshold floor in settlement; damage is proportional to pressure. | `wildlife-crow.test.ts` › WLD-CROW-01 continuity assertions (`0.26`/`0.28` season loss strictly increasing, no cliff). |
| WLD-CROW-08 | Low | Implemented and verified | `engine/wildlife.ts#installWildlifeControl`: `INSUFFICIENT_FUNDS` carries `enablingTool: borrow_operating_line`, `requiredCents`, `cashCents`; `DUPLICATE_CONTROL` carries `enablingTool: get_wildlife_status`; `RECORD_CAP_EXCEEDED` carries the cap payload. | `wildlife-crow.test.ts` › WLD-CROW-08; updated `biofixes-wildlife.test.ts` duplicate assertion. |
| WLD-CROW-09 | Low | Implemented and verified | `tools/registry/wildlife.ts`: `NO_WILDLIFE_OBSERVATION` `enablingTool` is `plant_field` for fallow and `scout_wildlife` for a planted field. | `wildlife-crow.test.ts` › WLD-CROW-09 (planted day 365 → scout_wildlife; fallow → plant_field; no fee). |
| WLD-CROW-10 | Low | Implemented and verified | `tools/registry/wildlife.ts`: `enforcePayback`/`enforce_payback` read into the effective flag. | `wildlife-crow.test.ts` › WLD-CROW-10 (bypass installs and charges); existing `agent-readiness-v6-vertebrate-pest-farmer.test.ts` VP-62-1. |
| WLD-CROW-11 | Low | Implemented and verified | `engine/wildlife.ts#wildlifeAlerts`: coverage computed per driving species (target ids + active efficacy). | `wildlife-crow.test.ts` › WLD-CROW-11 (rodent-only → install hint; bird netting → scout hint). |

### Intentional behaviour changes

- Wildlife payback is now priced with the season yield loss the settlement channel actually applies. On corn/soybean at catalog values no published control repays, so `install_wildlife_control` refuses payback-gated purchases with `BELOW_ECONOMIC_THRESHOLD` and `get_wildlife_status` recommendations report `treat: false`. `advisoryOnly`/`enforcePayback: false` still install and charge.
- `economicThresholdForSpecies` may publish a threshold above 1 (unattainable pressure) rather than clamping to 1, so the figure stays proportional to control cost and crop value.
- Crow's published seasonal window is now 100–260 (the band's real support for `peakDay 200, spreadDays 100`).
- Sunflower no longer carries seeded crow pressure; its post-maturity bird loss is the separate exposure channel reduced by bird netting.
- A fifth control (`scare_cannon`) was added so the advertised four-control cap actually binds.
