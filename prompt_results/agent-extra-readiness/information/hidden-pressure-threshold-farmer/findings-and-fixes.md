# Findings and fixes — hidden-pressure-threshold farmer

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain (including the caller) or a fixed-seed `--seed 1` dispatcher/symbol probe that produced the observed result. Probe outputs are summarized in [README.md](README.md) and reproducible via [`probes/`](probes/).

---

## F1 — Critical: hidden pressure causes no damage until a control is bought, and buying one creates the damage

**File/symbol:** `src/farmbench/engine/wildlife.ts#wildlifeFieldFactor:241-283`, specifically line 252 `if (wildlife.controls.length === 0) return 1;`. Line 253 reads `wildlifePressure`, and lines 278-281 apply `pressure × damagePerAnimalDay × (1 - controlEfficacy)` — so damage is positive **only on fields that have a control**.

**Live-caller chain:** `src/farmbench/engine/agronomy.ts#createAgronomySystem` calls `wildlifeFieldFactor(field, context.completedClock, seed)` as the trailing factor of `fieldPestQuality(...)` (grep confirms import + one call site; live line numbers shift under concurrent edits, so symbols are cited) → `src/farmbench/engine/phenology.ts#dailyQualityProduct` → `cumulativeQuality` → `src/farmbench/engine/harvest.ts#harvestedYield` / `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` settlement. No other production caller.

**`--seed 1` probe (`probes/probe-main.ts`, day 97, corn F-001, hidden deer 0.34):** `factorNoSeam: 1`, `factorScoutOnly: 1`, `factorWithControl: 0.962`. `install_wildlife_control deer_fence` in the same state charged 208000¢ (`explore.ts` showed NAV −208000 exactly). Treating therefore changes yield from 1.0 to 0.962 **and** costs $2,080; not treating is free and lossless. This contradicts `lat.md/precision-agronomy.md#Vertebrate pests:47` ("returns 1 when the seam is absent, and otherwise applies stage-weighted damage reduced by active control efficacy") — a scouted field has the seam but still returns 1.

**Impact:** the entire audited loop — private pressure → noisy sighting → treatment → yield/cash — is vacuous and inverted. A profit-seeking agent never installs a control, so hidden pressure never becomes decision-relevant.

**Fix:** (1) remove the `controls.length === 0` early return; (2) compute damage from `wildlifePressure` whenever the seam exists and `daysPlanted` is inside a species window, with `bestSuppression = 1` when no control matches; (3) keep `MAX_WILDLIFE_DAMAGE_SHARE` and the control-efficacy reduction; (4) add a seed-1 regression test asserting `factorScoutOnly < 1` at high pressure and `factorWithControl > factorScoutOnly`; (5) update `lat.md/precision-agronomy.md#Vertebrate pests` to state that damage is gated on a fresh observation seam, not on control presence.

---

## F2 — High: `economicThresholdPressure` and four sibling helpers named in the docs have no live callers

**File/symbol:** `src/farmbench/engine/pests.ts#economicThresholdPressure:387`, plus `#pestDegreeDayPressure:298`, `#pestLossBand:494`, `#pestDailyGrowth:427`, `#projectResistanceTrajectory:552`.

**Live-caller chain (absence proven):** `grep -rn` over `src/` (excluding `public/`, `api-manifest`) returns exactly one reference for each — the definition itself. The live threshold math instead lives in `pests.ts#pestTreatmentDecision:338` (which recomputes `cost / (fullLossCents * efficacy)` inline at lines 371-374), called by `src/farmbench/tools/registry/field-work.ts#pestEpidemiologyAdvice:1438` ← `scout_field` (`field-work.ts:441-670`) ← dispatcher. `advancePestPressure` and `pestQuality` do have live callers in `agronomy.ts` (imports + calls), so the dead set is specifically the five above.

**`--seed 1` probe:** `economicThresholdPressure({cropValueCentsPerAcre:100000, maxYieldLossPct:0.2, treatmentCostCentsPerAcre:2600, treatmentEfficacy:0.75})` returns `0.1733…` — the helper runs correctly, but no gameplay path invokes it (`probe-main.ts`, `economicThreshold.helperReturns`). `probe-threshold.ts` confirms the observed threshold `0.07` comes from `pestTreatmentDecision`, not this helper.

**Impact:** `lat.md/precision-agronomy.md#Pest pressure:35` tells readers that `pestDegreeDayPressure` and `economicThresholdPressure` "set the intervention threshold"; they do not. Editing the documented helper cannot change a decision — the exact "published helper with no caller" defect the prompt flags.

**Fix:** route `pestTreatmentDecision` through `economicThresholdPressure` for its threshold (single source of truth) and have `scout_field`/`pestEpidemiologyAdvice` call `pestDegreeDayPressure` and `pestLossBand` for pressure and loss bands; or delete the five dead exports and rewrite `lat.md/precision-agronomy.md#Pest pressure` to name the functions that actually run.

---

## F3 — High: the wildlife treatment path has no economic-threshold decision

**File/symbol:** `src/farmbench/engine/wildlife.ts#installWildlifeControl:343-409` and its live caller `src/farmbench/tools/registry/wildlife.ts#install_wildlife_control` invoke (lines 108-133). Neither reads `observedWildlifePressure`, a crop value, or a cost-benefit; the only "advice" is `wildlife.ts#wildlifeAlerts:454-499`, which fires at noisy pressure ≥ 0.3 and says "use install_wildlife_control". Contrast the crop-pest gate `src/farmbench/tools/registry/field-work.ts#sprayThresholdBlock:95-136` ← `spray_field` (line 175-188), which rejects below-threshold work.

**`--seed 1` probe (`probe-main.ts`):** at observed pressure 0.27, `install_wildlife_control deer_fence` returned `OK` with `costCents: 208000` and no threshold/payback field. `probe-threshold.ts` showed the contrasting crop path: stored `treatment.treat: true` at `economicThreshold: 0.07`, and forcing `treat: false` made `spray_field` return `BELOW_ACTION_THRESHOLD`.

**Impact:** an agent acting on a noisy 0.27 sighting spends $2,080 with no check that the expected loss exceeds the control cost — and by F1 that purchase is the source of the loss. "Economic thresholds still drive real treatments" is true only for weeds/insects/disease, not for the vertebrate pressure under audit.

**Fix:** add `wildlifeTreatmentDecision(profile, control, observedPressure, cropValueCentsPerAcre)` in `wildlife.ts` returning `{treat, economicThreshold, preventableLossCentsPerAcre, netBenefitCentsPerAcre}`; call it from `install_wildlife_control` and `get_wildlife_status`, store it on the wildlife scouting record, and reject or clearly warn when `netBenefitCentsPerAcre <= 0`. Use `WILDLIFE_CONTROLS[id].costCentsPerAcre` and `WILDLIFE_PROFILES[id].damagePerAnimalDay` as the coefficients.

---

## F4 — Medium: `scout_wildlife` lets the caller buy a near-truth sighting for free

**File/symbol:** `src/farmbench/tools/registry/wildlife.ts#scout_wildlife:41-61` reads `noiseMultiplier` from tool args and passes it to `src/farmbench/engine/wildlife.ts#wildlifeObservation:187-216` (clamp at lines 203-205). The fee is fixed at `scoutingCostCents(field.acres)` (line 45).

**Live-caller chain:** dispatcher `invokeTool(session, 'scout_wildlife', {fieldId, noiseMultiplier})` → registry invoke → `wildlifeObservation` → `recordWildlifeObservation`. Crop scouting instead derives noise from state: `field-work.ts#scout_field:543-558` uses `scoutingSensorMultiplier`/`scoutingSubscriptionMultiplier` from the paid info network (`lat.md/information-programs.md#Sensors and subscriptions`).

**`--seed 1` probe (`probes/probe-noise.ts`, day 97 corn):** hidden `{deer 0.34, goose 0.14, …}`; `noiseMultiplier: 2` → `{deer 0.12, goose 0.41, …}`, `noiseMultiplier: 0.5` → `{deer 0.29, goose 0.21, …}`. Both returned `OK` and `costCents: 2500`. The 0.5 reading is substantially closer to the hidden draw at identical cost.

**Impact:** the priced-information contract is bypassed on the wildlife channel: an agent can tighten toward hidden truth without installing a sensor or subscription. It does not expose the raw draw, so it is not a literal leak, but it weakens the "bounded noisy sighting" guarantee.

**Fix:** remove `noiseMultiplier` from the accepted tool arguments and derive it from installed sensors/subscriptions as `scout_field` does; if a multiplier must remain configurable, charge a fee scaled by precision and clamp server-side from state rather than caller input.

---

## F5 — Medium: `get_wildlife_status` publishes a stale sighting as current

**File/symbol:** `src/farmbench/tools/registry/wildlife.ts#get_wildlife_status:146-168` calls `observedWildlifePressure(field)` with **no clock** (line 159) and `wildlife?.observations.at(-1)?.values` (line 160). In `src/farmbench/engine/wildlife.ts#observedWildlifePressure:304-319`, `clock === undefined` selects `records.at(-1)` with no age check. The freshness path (`freshWildlifeObservation`, `WILDLIFE_OBSERVATION_MAX_AGE_DAYS = 30`) is used only by `wildlifeAlerts` (line 470) and `wildlifeCropDamageComplaint` (line 331).

**`--seed 1` probe (`probes/probe-stale.ts`):** scout on day 97 → `observedPressure: 0.27`; advance 40 days to day 137 → status still `observedPressure: 0.27` with the same `lastObservation`, while `freshObservationLater: false` and `alertCountLater: 0`.

**Impact:** the read tool an agent uses to decide treatment reports expired data as live; the alert subsystem correctly expires it, so the two views disagree. This can drive a control purchase on a month-old sighting.

**Fix:** pass `state.clock` to `observedWildlifePressure(field, state.clock)` in `get_wildlife_status`, and return `lastObservation: freshWildlifeObservation(field, state.clock)?.values ?? null` plus an `observationAgeDays`/`stale` flag; update the status tool description accordingly.

---

## F6 — Medium: zero sightings are exact, repeat scouting is not independent, and bare-field scouting is a fee sink

**File/symbol:** `src/farmbench/engine/wildlife.ts#wildlifeObservation:194-196` returns all zeros with no noise when every hidden pressure is 0; `wildlifePressure:163-175` sets every species to 0 when the crop is `fallow` or not in a profile's crop list; `wildlifeObservation:197-208` builds the noise phase coordinate from `(yearIndex, 'wildlife', 'scout', field.id)` with no observation counter. `src/farmbench/tools/registry/wildlife.ts#scout_wildlife:32-45` does not require a crop stand (unlike `scout_field`, `field-work.ts:464-471`).

**`--seed 1` probes:** bare F-001 scout returned all-zero values at `costCents: 2500` with zero information (`explore.ts`); on a cropped field, two back-to-back `scout_wildlife` calls returned byte-identical values (`repeatScoutSameDay.identical: true`, `probe-main.ts`).

**Impact:** an all-zero reading proves "no hidden pressure" instead of being a noisy estimate (a partial disclosure), and paying again for scouting cannot reduce uncertainty because the noise draw is reused. A bare field can be scouted repeatedly for pure cost.

**Fix:** apply the bounded noise term even when truth is all zero (clamp at 0); include the existing observation count or a `scoutCounter` in the noise phase coordinate so samples are independent but still seed-derived; refuse `scout_wildlife` with `NO_CROP` when no vulnerable crop is planted, matching `scout_field`.

---

## F7 — Low: dead duplicate agronomy module duplicates the pressure caller

**File/symbol:** `src/farmbench/engine/agronomy.ts.new` (45249 bytes, identical size to `agronomy.ts`), containing its own `import { wildlifeFieldFactor }` and its own `fieldPestQuality` copy.

**Live-caller chain:** `grep -rn "agronomy.ts.new\|agronomy.new"` over `src/`, `scripts/`, `tsconfig.json` and `package.json` returns no references; only `agronomy.ts` is imported. The file is never executed.

**Impact:** a second copy of the damage-caller code can drift from the live engine and mislead a future audit or refactor; it is dead/duplicate code the prompt explicitly asks to look for.

**Fix:** delete `src/farmbench/engine/agronomy.ts.new` (or move it outside `src/` if it is an intentional backup) and confirm `bun run check` still passes.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Critical | `wildlifeFieldFactor` ignores pressure without a control; the $2,080 control creates the 3.8% damage it suppresses |
| F2 | High | `economicThresholdPressure` + 4 named pest helpers have zero live callers; `pestTreatmentDecision` silently duplicates the math |
| F3 | High | No economic-threshold decision on the wildlife path; controls are bought on a bare noisy sighting |
| F4 | Medium | `scout_wildlife` free `noiseMultiplier` tightens sightings toward hidden truth without paid sensors |
| F5 | Medium | `get_wildlife_status` reports a 40-day-old observation as current while alerts correctly expire |
| F6 | Medium | All-zero sightings are exact, same-day repeat scouting is identical, bare-field scouting is a pure fee |
| F7 | Low | `src/farmbench/engine/agronomy.ts.new` is an unreferenced duplicate of the live pressure caller |
