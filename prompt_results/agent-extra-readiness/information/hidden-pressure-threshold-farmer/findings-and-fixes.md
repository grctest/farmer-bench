# Findings and fixes

Severity scale: **High** = hidden pressure is recoverable by the agent or a gate is wrong;
**Medium** = calibration/disclosure defect; **Low** = latent. Every finding cites source
symbols and caller chain. No runtime probe was executed
(`prompt_results/_rerun/RULES.md`).

## W1 (High) — `get_wildlife_status` publishes hidden-pressure-derived values

**Evidence.** `tools/registry/wildlife.ts#get_wildlife_status` (`195-250`) returns
`fieldDamageFactor: wildlifeFieldFactor(field, state.clock, seed)` (`200`). That factor is
`1 - min(MAX_WILDLIFE_DAMAGE_SHARE, Σ pressure_s × damagePerAnimalDay_s × remaining_s)`
over vulnerable species above the economic threshold (`engine/wildlife.ts#wildlifeFieldFactor`).
When the latest sighting is stale or absent and the seam exists, it sets
`decisionValues = wildlifePressure(seed, state.clock, field)` - the raw hidden draw - and
computes per-control `treat`, `netBenefitCentsPerAcre`, `preventableLossCents` and
`netBenefitCents` from it (`wildlife.ts:186-192`, `214-240`).

**Caller chain.** `get_wildlife_status` is a `'*'` read-only tool
(`tools/registry/wildlife.ts:177-250`) admitted through
`runner/dispatcher.ts:availableToolsForSession`; the control catalogue needed to invert the
numbers is published in the observation (`engine/observe.ts:593-606`).

**Impact.** With one vulnerable species, no controls, and known damage/exposure constants,
hidden pressure is `(1 - fieldDamageFactor) / (damagePerAnimalDay × exposureDays)` up to the
cap; net-benefit figures invert exactly even with several species. This contradicts the
lens's "hidden pressure stays unpublished".

**Fix.** Do not expose `fieldDamageFactor` (or expose a banded, noisy estimate). When no
fresh observation exists, return `recommendations: null` with `staleObservation: true`
instead of falling back to `wildlifePressure`. Keep hidden pressure internal to settlement.

## W2 (High) — Install payback gate and result leak hidden pressure

**Evidence.** `engine/wildlife.ts#installWildlifeControl` computes
`observations = freshWildlifeObservation(field, clock)?.values ?? (field.wildlife === undefined ? undefined : wildlifePressure(options.seed ?? 'farmbench', clock, field))`.
The decision then supplies `economicPayback: decision.treat` and net-benefit totals in the
success payload (`installWildlifeControl` return `data`), and the payback flag can refuse the
purchase (`BELOW_ECONOMIC_THRESHOLD`). Tool wrapper: `tools/registry/wildlife.ts:130-175`.

**Impact.** A field with a stale sighting or an installed control but no fresh observation
reveals hidden pressure through accept/refuse and through returned numbers; with
`advisoryOnly: true` the agent can install (spending cash) and read the numbers directly.
This is a treatment decision driven by hidden truth *and* a leak of it.

**Fix.** Require a fresh observation for both the gate and the returned economic fields
(refuse with `STALE_OBSERVATION` otherwise); if enforcement must use hidden pressure, return
only a coarse pass/fail without pressure-linear numbers.

## W3 (Medium) — `scout_wildlife` reports activation when the all-zero shortcut did nothing

**Evidence.** `recordWildlifeObservation` returns the unchanged state when the field has no
seam and every value is zero (`engine/wildlife.ts#recordWildlifeObservation`). The tool
ignores `recorded.state` identity and returns `seamActive: true`, `damageModelActivated:
!seamWasActive` (`tools/registry/wildlife.ts:84-90`).

**Impact.** An agent that scouts a fallow/out-of-season field is told the damage model was
activated and charged for it, but no seam exists and `get_wildlife_status` will report
`seamActive: false`.

**Fix.** Derive the flags from the recorded state
(`recorded.state.fields[...].wildlife !== undefined`) and state that an all-zero sighting
does not activate the model; consider not charging when nothing was recorded.

## W4 (Medium) — `spray_field` is not connected to vertebrate pressure

**Evidence.** The wildlife model's controls are applied by `install_wildlife_control`;
`spray_field` books chemical applications against the agronomy pest/weed profiles
(`lat.md/precision-agronomy.md#Pest pressure`), and no wildlife symbol is imported by the
spray path (source scan). The prompt's persona treats `spray_field` as a wildlife treatment.

**Impact.** An agent following "treat with spray_field or install_wildlife_control" may spray
for a vertebrate problem with no effect on `wildlifeFieldFactor`, wasting cash.

**Fix.** Either document in the wildlife alert/description that vertebrate pressure is treated
only by `install_wildlife_control`, or add an explicit vertebrate-target spray action that
feeds `wildlifeDamageRemainingForSpecies`.

## W5 (Medium) — Damage cliff and fixed valuation in the threshold gate

**Evidence.** `wildlifeFieldFactor` skips species below `economicThresholdForSpecies(id)` and
then applies full pressure damage above it (`engine/wildlife.ts#wildlifeFieldFactor`); the
threshold uses the fixed `WILDLIFE_CROP_VALUE_CENTS_PER_ACRE = 100_000` and the cheapest
targeting control (`economicThresholdForSpecies`, `303-355`). `wildlifeTreatmentDecision`
uses the maximum per-species threshold but sums preventable loss (`390-460`).

**Impact.** A tiny pressure increase can jump damage from zero to `pressure × damage`, the
threshold ignores actual crop value and installed controls, and `treat` can disagree with
positive net benefit.

**Fix.** Separate the treatment decision from damage accrual (apply damage continuously, or
smooth the threshold), pass the field's actual crop value and active control into the
threshold, and base `treat` on summed net benefit.

## W6 (Low) — `scout_wildlife` silently ignores `noiseMultiplier`

**Evidence.** The handler hardcodes `noiseMultiplier = 1` and echoes a caller value in
`ignoredArgs` (`tools/registry/wildlife.ts:44-50`, `99-104`); the input schema does not
advertise it.

**Fix.** Remove the echo (unknown args are already rejected by the closed schema) or
implement it within the 0.5..2 clamp.

## W7 (Low) — No fixed-seed evidence for the full loop

**Evidence.** No test or probe covers scout → threshold → install → yield/cash. The pieces
are unit-tested separately.

**Fix.** Add a scripted dispatcher test on seed 1: scout, install an above-threshold control,
harvest, and compare yield/cash with an untreated twin; record it in the evidence bundle.
