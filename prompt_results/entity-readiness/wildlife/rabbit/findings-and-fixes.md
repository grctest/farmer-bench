# Findings and fixes — rabbit

Ranking: **Critical** = core-loop blocker / state corruption / harness crash / money mint; **High** = advertised capability dead, materially misleading, economically exploitable or major compliance gap; **Medium** = partial mechanic, hidden state or material agent friction; **Low** = localized schema/document/helper drift. All evidence below is **source-verified** (no runtime probe). Fixes are proposed only — no source, test, catalog, config or `lat.md` file was modified.

## RAB-01 — Payback floor and reported net benefit use the 0.18 cap, not the 0.035/animal-day path (High)

- **Evidence:** `src/farmbench/engine/wildlife.ts#economicThresholdForSpecies` (318–337) computes `maxLossPct = min(MAX_WILDLIFE_DAMAGE_SHARE, damagePerAnimalDay × exposureDays) = 0.18` for rabbit; `economicThresholdPressure` (`src/farmbench/engine/pests.ts:1124–1159`) then yields `900 / (100,000 × 0.18 × 0.38) ≈ 0.132`. `wildlifeTreatmentDecision` (364–386) prices `preventableLossCentsPerAcre` from that same 0.18 cap. The live damage path `wildlifeFieldFactor` (515–529) applies `pressure × 0.035 × remaining` per call. Single-day break-even is `900 / (100,000 × 0.035 × 0.38) ≈ 0.677` — about 5× the published floor. The default-on install guard (`tools/registry/wildlife.ts:160`, engine 703–705) spends cash at the lower floor and the status surface publishes inflated `netBenefitCents*`.
- **Fix:** in `wildlife.ts#economicThresholdForSpecies` and `#wildlifeTreatmentDecision`, derive `maxLossPct` from the actual per-day damage integrated over `wildlifeExposureDaysForSpecies` with `controlEfficacy` decay and the **per-call** meaning of `MAX_WILDLIFE_DAMAGE_SHARE` (e.g., expected avoided share per day × exposure days, capped consistently), not from `min(0.18, damagePerAnimalDay×exposureDays)`. If the cap-based figure is retained as a deliberately provisional floor, label it `basis:'provisional-cap'` and stop presenting `netBenefitCents` as damage actually prevented.
- **Positive regression:** on a planted alfalfa field at day 60 with a fresh rabbit sighting of 0.5, recomputed `economicThreshold` equals the modelled per-day/season break-even and `netBenefitCents` equals the damage the paired field actually avoids.
- **Negative regression:** a control whose preventable loss cannot cover its cost still returns `BELOW_ECONOMIC_THRESHOLD` with cash unchanged; a rabbit-only field does not credit a `deer_fence` rabbit payback.

## RAB-02 — Stale sighting falls back to hidden pressure; exact hidden-derived `fieldDamageFactor` published (High)

- **Evidence:** `get_wildlife_status` handler `src/farmbench/tools/registry/wildlife.ts:204–208` sets `decisionValues = observation?.values ?? (field.wildlife === undefined ? undefined : wildlifePressure(seed, state.clock, field))`, and line 219 publishes `fieldDamageFactor: wildlifeFieldFactor(field, state.clock, seed)` — a precise multiplier derived from hidden seeded pressure. `installWildlifeControl` (`engine/wildlife.ts:691–695`) repeats the hidden fallback when deciding default payback. The observation slice (`observe-alerts.ts:3931–3969`) is honest (`pressure:null`, `stale:true`, `settlementInput:false`), so the leak is specifically in the status/install surface.
- **Fix:** in `get_wildlife_status`, compute `recommendations` and `controls[].economicPayback` only from `freshWildlifeObservation(...).values`; when stale, omit them (or tag `basis:'hidden-pressure'`, `settlementInput:false`) and replace `fieldDamageFactor` with a coarse `pressureBand`/advisory factor. In `installWildlifeControl`, treat a missing fresh observation as below-threshold under `requireEconomicPayback` (return `STALE_OBSERVATION`/`BELOW_ECONOMIC_THRESHOLD` with `enablingTool:'scout_wildlife'`) instead of reading `wildlifePressure`.
- **Positive regression:** fresh scout → recommendations derived from the noisy values and advisory-labelled band present.
- **Negative regression:** stale (>30-day) or absent sighting → no hidden-derived numbers, no exact factor, and a default install is refused until `scout_wildlife` is re-run; unseen seeded pressure cannot be inferred from status output.

## RAB-03 — Rabbit seasonal band runs ~79 days past the vulnerable window (High)

- **Evidence:** `wildlife.ts#wildlifePressure:225` band `max(0,1−|d−60|/110)` is positive for run days 1–169; `WILDLIFE_PROFILES.rabbit.vulnerableToDay = 90` (line 80) and `wildlifeVulnerableOnDay` (486–498) gate damage to days 0–90. On days 91–169 `scout_wildlife` can report rabbit pressure, `wildlifeAlerts` (829–876) can fire, and a default install can pass payback, while `wildlifeFieldFactor:519` applies zero rabbit damage.
- **Fix:** make the band and window share one coordinate — in `wildlifePressure`, zero the seasonal term when `clock.day < profile.vulnerableFromDay || clock.day > profile.vulnerableToDay` (mirroring `wildlifeVulnerableOnDay`); or, if damage through day 170 is intended, raise `vulnerableToDay` and `lat.md` together. Add a shared helper so the two cannot drift.
- **Positive regression:** day 60 on alfalfa → nonzero rabbit observation and nonzero damage.
- **Negative regression:** day 100 on the same field → observation 0, no wildlife alert/complaint, and an install cannot pass payback or change damage.

## RAB-04 — Only rabbit control is multi-target, short-lived and decays to ~0.11 efficacy (Medium)

- **Evidence:** `WILDLIFE_CONTROLS.repellent` targets `['deer','rabbit','goose']`, `persistenceDays:30`, `efficacy:0.38`, `habituationPerDay:0.009` (`wildlife.ts:113–121`); `controlEfficacy` (271–291) gives 0.11 at elapsed 30 and 0 at ~43. `targetObservedPressure` (293–306) and `wildlifeTreatmentDecision:376–381` take the **max across all targets**, so a deer/goose sighting can drive rabbit-control payback. One install cannot span the 90-day rabbit window; ~3 renewals are required.
- **Fix:** add a rabbit-specific control (single target, longer persistence / lower habituation), or parameterise `wildlifeTreatmentDecision` with an explicit `speciesId` and restrict `targets`/`targetObservedPressure` to that species so cross-target sightings cannot justify or mask the rabbit decision. Keep the 4-control cap counting only active records.
- **Positive regression:** high rabbit pressure day 1 → a rabbit-targeted install measurably lowers rabbit damage for the full vulnerable window; renewals at ~day 43/85 keep it suppressed.
- **Negative regression:** high deer but zero rabbit sighting → rabbit control refused (`BELOW_ECONOMIC_THRESHOLD`); `rodent_control` never targets rabbit.

## RAB-05 — Advertised `noiseMultiplier` is ignored by `scout_wildlife` (Low)

- **Evidence:** `input-schema-fallbacks.ts:104` advertises `noiseMultiplier`/`noise_multiplier`; handler `tools/registry/wildlife.ts:46` hardcodes `const noiseMultiplier = 1` and only echoes `ignoredArgs:['noiseMultiplier']` for the camel key (123–125). `TOOL_ARG_ALIASES` mirrors `noise_multiplier → noiseMultiplier` (`registry-types.ts:346`).
- **Fix:** read `noiseMultiplier`/`noise_multiplier` with `numberArgAny` and pass the clamped value to `wildlifeObservation`, or remove both keys from `TOOL_ARG_KEYS_BY_NAME.scout_wildlife`; echo whichever key was actually supplied in `ignoredArgs` when discarding it.
- **Positive regression:** `noise_multiplier:0.5` changes the published sighting noise and is reflected in result data.
- **Negative regression:** non-finite/out-of-range multiplier returns `VALIDATION_ERROR`, not a silently fixed ±0.25 band.

## RAB-06 — `install_wildlife_control` advertises aliases the handler does not read (Low)

- **Evidence:** `input-schema-fallbacks.ts:112–117` lists `enforcePayback`, `enforce_payback`, `advisoryOnly`, `advisory_only`; handler reads only `input['advisoryOnly']` (`tools/registry/wildlife.ts:160`). `advisory_only`/`enforce_payback` are absent from `TOOL_ARG_ALIASES` (`registry-types.ts:330–347`) and are not echoed as ignored.
- **Fix:** add `advisory_only → advisoryOnly` and `enforce_payback → enforcePayback` to `TOOL_ARG_ALIASES` and honour them in the handler, or remove the unused keys from the advertised table; classify every remaining key as honoured/echoed/rejected per the ignored-argument policy (`tool-domains.md#Ignored argument policy`).
- **Positive regression:** `advisory_only:true` disables payback enforcement and is echoed in result data.
- **Negative regression:** an unknown payback alias is rejected or echoed as `ignoredArgs`, never silently accepted as enforcement.

## RAB-07 — Wildlife scouting omits the scouting owner-hour cost (Low)

- **Evidence:** `scout_wildlife` posts only `scoutingCostCents` (`tools/registry/wildlife.ts:48,94–106`); `scout_field` also charges `scoutingOwnerHours` (`tools/registry/info-economy.ts:662–663`), matching `lat.md/precision-agronomy.md#Scouting`.
- **Fix:** in `scout_wildlife`, compute `scoutingOwnerHours(field.acres)`, check the daily owner-hour capacity, and add it to `wellbeing.workedHoursToday` alongside the cash posting; return `CAPACITY_EXCEEDED` with an `enablingTool` when over budget.
- **Positive regression:** scouting a 160-acre field consumes 4 owner hours and the published fee.
- **Negative regression:** scouting beyond the daily owner-hour cap is refused with no cash movement.

## RAB-08 — Rabbit economics and second-season repeatability not established (High, evidence gap)

- **Evidence:** source shows the settlement path and state shape (`scoring.ts#computeNav`, `phenology.ts#advanceStand`, `WildlifeControlRecord.installedYearIndex`, year-indexed `rngPhaseCoordinate`) but no paired treated-vs-untreated lot-quality result and no deterministic 365-day terminal-state probe. The operator forbids tests/runtime probes for this audit.
- **Fix (proposed, not executed):** add a fixed-seed regression with two identical planted rabbit-host fields — one scouted + `repellent` with renewals, one scouted only — asserting the treated field's `cumulativeQuality`/`biologicalYieldPerAcre`/lot value exceed the untreated by more than the summed control cost, that each cost posts once, and that a season-2 re-scout/re-install reproduces the year-indexed pressure and decay. Negative case: an unseamed field's factor is exactly 1 and no charge occurs.
- **Positive regression:** treated net of control cost > untreated NAV at terminal state for the committed seed.
- **Negative regression:** untreated field without a seam has no damage and no charge; a season-2 control from season 1 has zero efficacy and does not suppress damage.

## Resolved since prior audit (do not re-report as open)

- **WLD-*-09 / WLD-*-05:** `install_wildlife_control` declares `advisoryOnly` and passes `requireEconomicPayback: input['advisoryOnly'] !== true` by default — verified at `tools/registry/wildlife.ts:140–163`. RAB-06 is a separate alias-drift issue, not this fix.
- **WLD-*-03 / WLD-*-04:** `economicThresholdForSpecies` (`wildlife.ts:318–337`) is the single threshold authority and `wildlifeTreatmentDecision` (343–402) reports acre-scaled `preventableLossCents`/`netBenefitCents`. RAB-01 concerns the *inputs* to that authority, not its existence.
- **WLD-*-08:** an all-zero scout on an unseamed field returns unchanged state and is not charged (`wildlife.ts:796–803`, tool 78–93).
- Prior-report finding mapping: WLD-R1 → **RAB-02**; WLD-R2 → **RAB-01** (escalated Low→High); WLD-R3 → **RAB-08**. The historical report was used only to locate probes; all verdicts above were re-derived from current source.
