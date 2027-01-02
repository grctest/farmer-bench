# Findings and fixes — potato PVY and blackleg (provisional)

Re-derived from the current tree on 2026-12-29. Evidence class for every finding is
`source-verified` unless marked otherwise. No runtime probe was executed.

Severity scale: **Critical** (core-loop blocker, state corruption, harness crash or money mint) ·
**High** (advertised capability dead, materially misleading, economically exploitable or major
compliance gap) · **Medium** (partial mechanic, hidden state or material agent friction) ·
**Low** (localized schema/document/helper drift).

## Open findings

### F-01 — Critical — No live settlement path: provisional PVY/blackleg pressure never reaches potato state

- **Where:** `src/farmbench/engine/pests.ts#profileForCropState` (517) excludes provisional
  profiles unless `includeProvisional` is set; every settlement caller omits it —
  `src/farmbench/engine/crop-zones.ts#cropWeatherStress` (2070), `src/farmbench/engine/agronomy.ts`
  (1701, 2227), `src/farmbench/engine/crop-completion-harvest.ts` (1266, 1433),
  `src/farmbench/engine/crop-zone-commit.ts` (637, 664).
- **Reality:** potato disease settlement is bespoke `potatoBlightPressure` → `potatoBlightQuality`
  / `potatoBlightTimingAdjustment` (`src/farmbench/engine/crop-quality.ts:87-135`, 2226-2270).
  `potato_pvy` and `potato_blackleg` never write `cropStand.infectionPressure`, `cropQuality`, the
  harvested lot quantity/value, or a ledger line. The source comment at `pests.ts:442-444` openly
  says their grade effects are not claimed. Consequence: a severe PVY/blackleg pressure read has
  no economic or agronomic consequence anywhere.
- **Fix:** either (a) add a dedicated persisted provisional-pressure channel (e.g.
  `cropStand.provisionalDiseasePressure` keyed by profile id) populated in
  `cropWeatherStress`/`agronomy` for `includeProvisional` profiles and consumed by a new
  provisional penalty in the potato harvest and sale-grade branches (same persisted truth across
  outlets), or (b) declare the profile keys advisory-only and stop exposing them through
  `scout_field`/forecast alerts as if treatable. Do not mark this resolved by a report-only label.
- **Positive regression scenario:** seed `farmbench`, standard ruleset, potato at `emergence`,
  scouting/tick produces a high `potato_pvy` pressure; harvest lot grade/value (or at least a
  persisted `cropQuality` factor and `settledPestProfileId = 'potato_pvy'`) measurably decreases
  versus an identical clean run.
- **Negative regression scenario:** with no PVY/blackleg pressure (clean weather/fields), the same
  potato run produces byte-identical lot grade/value to a run with the profile present but
  `pressure = 0`; no phantom loss is introduced.

### F-02 — High — `potato_blackleg` is never selected by the production selector

- **Where:** `src/farmbench/engine/pests.ts#profileForCropState` (517-562) and
  `#pestProfileIdsForPressure` (627-665); insertion order at `PEST_PROFILES` (339, `potato_late_blight`
  427, `potato_pvy` 445, `potato_blackleg` 460).
- **Reality:** all potato disease profiles receive the same `disease` pressure, and the selector
  compares `pressure > chosenPressure` (strict), so the first eligible profile wins. `potato_pvy`
  precedes `potato_blackleg` and both have `susceptibleStages: ['emergence','vegetative']`.
  Result: `potato_blackleg` can never be selected by any selector. `potato_pvy` is selected only at
  `emergence` (at `vegetative` `potato_late_blight` wins the tie).
- **Fix:** make the choice deterministic on a real ranking (e.g. `pestDegreeDayShare` or
  weather-driven `diseaseInfectionPressure` per profile) rather than insertion order, or allow an
  explicit `profileId`/host-rotation selector in the scouting path. Add a test that both keys are
  reachable with distinct conditions.
- **Positive regression scenario:** at `emergence` with weather that satisfies blackleg's 14 h
  wetness and 360 DD more than PVY's 420 DD, `profileForCropState(..., includeProvisional: true)`
  returns `potato_blackleg`.
- **Negative regression scenario:** when pressures tie and both are eligible, the selector still
  returns a deterministic key (and never returns `potato_late_blight` while it is
  stage-ineligible).

### F-03 — High — Treatment price and profile are mis-attributed (4,200¢/acre late blight, never 3,800/3,200)

- **Where:** `src/farmbench/engine/pests.ts#treatmentProfileForGuild` (586-621) filters
  `profile.provisional !== true`; callers `src/farmbench/tools/registry-work-orders.ts:2372-2384`
  and `src/farmbench/engine/agronomy.ts:825-862` (`weedCompletionCharges`).
- **Reality:** for potato + fungicide the resolver returns `potato_late_blight` (4,200¢/acre). A
  scouted PVY outbreak is booked and charged at late-blight pricing; the declared 3,800/3,200¢
  figures never reach the ledger. This is economically misleading.
- **Fix:** when the booking follows a scouting record whose `treatment.profileId` is provisional,
  pass that id into `treatmentProfileForGuild` (already supports `settledProfileId`) and validate
  it as crop/guild-matching, or add an explicit provisional-candidate tier; keep the
  non-provisional fallback only when no provisional profile applies.
- **Positive regression scenario:** scout a potato field at `emergence` naming `potato_pvy`, book
  and complete a fungicide spray; Night charge equals `3800 × acres`, and the ledger order tag
  records the pricing profile.
- **Negative regression scenario:** on a potato field with no provisional scouting record, a
  fungicide spray still charges `4200 × acres` (late blight) and never accepts a caller-supplied
  cost.

### F-04 — High — `pestObservationAlerts` can never fire for PVY/blackleg

- **Where:** `src/farmbench/engine/pests.ts#pestObservationAlerts` (749-838), specifically the
  `profileForCropState` call at 789-796 which omits `includeProvisional: true`.
- **Reality:** on potato at `emergence` the selector returns `undefined` (late blight is not
  stage-susceptible and provisional profiles are filtered), so no alert is emitted even when the
  scouting record named `potato_pvy` and is above threshold. At `vegetative` the alert names
  `potato_late_blight`, not the scouted reasonable profile.
- **Fix:** resolve the alert profile from the scouted `treatment.profileId` when present (the
  record already persists it), otherwise pass `includeProvisional` + `stage` and
  `pestProfileDisclosure`. Mirror the forecast/desk alert labels.
- **Positive regression scenario:** a fresh scouting record at `emergence` with
  `treatment.profileId = 'potato_pvy'` and pressure above `economicThreshold` produces an alert with
  id `pest:threshold:<field>:potato_pvy`, `enablingTool: 'spray_field'`, and provisional disclosure.
- **Negative regression scenario:** an identical record below the threshold emits no alert.

### F-05 — Medium — Scouting epidemiology block omits provisional provenance

- **Where:** `src/farmbench/tools/registry/field-work-advisory.ts#pestEpidemiologyAdvice`
  (return at 265-294); caller `src/farmbench/tools/registry/field-work.ts` (`scout_field`, 708).
- **Reality:** the scouting output can name `profileId: 'potato_pvy'` without `provisional` or
  `label`, although `pestProfileDisclosure` exists for forecast/desk alerts. An agent reading only
  `scout_field` cannot tell the profile is an estimate/low band.
- **Fix:** add `...pestProfileDisclosure(input.profile)` to the `pestEpidemiologyAdvice` return,
  and copy it into the persisted `scoutingHistory` treatment object (optional but useful).
- **Positive regression scenario:** `scout_field` on a potato at `emergence` returns
  `epidemiology.provisional === true` and `epidemiology.label === 'provisional-advisory'`.
- **Negative regression scenario:** scouting a non-provisional profile (e.g. corn rootworm) has no
  `provisional` key.

### F-06 — Medium — No susceptible-stage window or entity-specific enabling action is disclosed

- **Where:** `src/farmbench/engine/pests.ts#CROP_SPRAY_WINDOWS` (1350-1418) has only `dry_bean`,
  `sunflower`, `barley`, `potato_late_blight`; `pestEpidemiologyAdvice` does not return
  `susceptibleStages`.
- **Reality:** an agent cannot learn from any observation that PVY/blackleg are susceptible only at
  `emergence`/`vegetative`, even though the treatment window is narrow. The next enabling tool in
  `scout_field` is only an unstructured `advice` string.
- **Fix:** add `susceptibleStages` (and a `stageEligible` boolean) to the epidemiology block, plus
  a `nextAction`/`enablingTool` field (`spray_field` when `treat`, `scout_field` otherwise). If
  windows are added to `CROP_SPRAY_WINDOWS`, extend the `profileId` union beyond
  `potato_late_blight`.
- **Positive regression scenario:** at `emergence`, `scout_field` reports
  `epidemiology.susceptibleStages = ['emergence','vegetative']` and `stageEligible: true`; at
  `flowering` it reports `false`.
- **Negative regression scenario:** a profile without `susceptibleStages` reports no eligibility
  restriction (or the documented default), not `false`.

### F-07 — Medium — `pestDailyGrowth` has zero callers (dead export)

- **Where:** `src/farmbench/engine/pests.ts#pestDailyGrowth` (1186).
- **Reality:** `rg` across `src/` and `tests/` finds only the declaration. The prompt's premise
  that `field-work-advisory.ts#pestEpidemiologyAdvice` calls it is false (that path uses
  `pestAdvisoryPressure` → `pestDegreeDayPressure`). The export is neither live nor tested.
- **Fix:** either wire it into the advisory growth path (replacing/alongside
  `pestWeatherGrowthFactor` with a published daily growth term) or remove it and update
  `lat.md/precision-agronomy.md` and the API manifest so it is not advertised.
- **Positive regression scenario:** if kept, a unit test calls `pestDailyGrowth` for a
  susceptible/non-susceptible stage and asserts 0 for non-susceptible and a bounded value otherwise.
- **Negative regression scenario:** if removed, the type/barrel check confirms no remaining import
  and `lat check` has no dangling `#pestDailyGrowth` link.

### F-08 — Low — Provisional profile numbers have no provenance register row

- **Where:** `src/farmbench/catalog/provisional.ts` (`PROVISIONAL_REGISTER`) and
  `src/farmbench/catalog/source-register.ts` (`SOURCE_REGISTER`); neither mentions `potato_pvy`,
  `potato_blackleg`, or `PEST_PROFILES`.
- **Reality:** provisional provenance is only the in-code `provisional: true` boolean. Unlike other
  provisional bands (beneficials, wildlife), these do not appear in the source register, so a
  catalog/evidence-status audit cannot surface them.
- **Fix:** add register rows for the two profile constants (and ideally the rest of `PEST_PROFILES`)
  with an owner and issue link.
- **Positive regression scenario:** `evidenceStatusFor('pest:potato_pvy')` (or the chosen constant
  id) returns `provisional`.
- **Negative regression scenario:** non-provisional profiles do not appear in `provisionalGaps`.

## Resolved / not re-reported

- `V-03`: the degree-day band remains advisory-only by design — not a defect in this prompt.
- `V-04`: alert crop value now comes from `pestCropValueCentsPerAcre` and is reused at
  `crop-completion-harvest.ts:1481` — verified.
- `V-05`: `pestSettledValueFactor` applies the profile loss factor and `MIN_SUPPRESSION` is the
  shared beneficial floor — verified. Note it has no effect on potato disease because
  `pestValueFactor` is bypassed for `kind === 'disease'`.
- The stale "all helpers are advisory-only" premise is false: `pestSettlementEconomics` is live for
  corn/soybean/cereals/sclerotinia, `pestObservationAlerts` publishes, and
  `fieldMoaResistance` compounds resistance. That does not help the two provisional potato keys.

## Evidence-class note

All findings above are `source-verified`. No `runtime-probed` claim is made; no negative or positive
runtime scenario was executed.

## Implementation status

Implemented and verified on 2027-01-02. All eight open findings are closed; the provisional
profiles are now reachable, persisted, priced and settled, and their provenance is disclosed.

### F-01 — Critical — Implemented and verified

- **Status:** Implemented and verified.
- **Files / symbols:** `src/farmbench/engine/crop-zones.ts#cropWeatherStress` (profile selection now
  opts into provisional profiles with weather ranking), `src/farmbench/engine/agronomy.ts`
  (`settledProfile` selection and `settledPestProfileId` stamping, including a persisted provisional
  disease id), `src/farmbench/engine/crop-completion-harvest.ts` (potato provisional branch using
  `diseaseSeverityYieldFactor` and the profile's own `maxYieldLossPct`), and
  `src/farmbench/engine/crop-zone-commit.ts` (zoned potato provisional branch).
- **Tests / evidence:** `tests/unit/entity-readiness/pests-potato-provisional-diseases.test.ts`
  — "F-01 harvest settles a provisional disease loss" (PVY lowers lot value vs clean; zero pressure
  creates no phantom loss). Probe `/tmp/probe-potato.ts` shows `cropWeatherStress` accumulates
  infection pressure at emergence (0.21) and `profileForCropState` selects `potato_blackleg`.
- **Intentional change:** a provisional potato disease selected during emergence now persists a
  settled disease loss through harvest instead of being advisory-only.

### F-02 — High — Implemented and verified

- **Status:** Implemented and verified.
- **Files / symbols:** `src/farmbench/engine/pests.ts#profileForCropState` now accepts
  `degreeDays` and `leafWetnessHours` and breaks equal-pressure ties by a weather suitability score
  (degree-day share × wetness against each profile's own threshold) before insertion order.
  Callers in `crop-zones.ts`, `agronomy.ts`, `field-work.ts`, `info-economy.ts`,
  `field-work-advisory.ts` pass the stand's accumulated degree-days and leaf wetness.
- **Tests / evidence:** "F-02 provisional potato profiles are deterministically ranked by weather"
  — blackleg wins at 360 DD / 14 h wetness; PVY wins at 420 DD.
- **Intentional change:** `potato_blackleg` is now selectable by a real weather ranking.
- **Golden note:** any golden/reference fixture that assumes the old insertion-order provisional
  tie-break (or that early-emergence potato infection pressure stays zero) may need regeneration;
  regeneration was not run per instructions.

### F-03 — High — Implemented and verified

- **Status:** Implemented and verified.
- **Files / symbols:** `src/farmbench/tools/registry-work-orders.ts` spray booking pre-check now
  resolves a scouted/settled disease profile through `persistedProfileIdForGuild` and passed
  `settledProfileId`/`stage` into `treatmentProfileForGuild`; `agronomy.ts#weedCompletionCharges`
  already passes `settledPestProfileId`.
- **Tests / evidence:** "F-03 treatment pricing uses the settled provisional profile" — PVY prices a
  fungicide pass at 3800/acre; without a provisional settled id the fallback remains late blight at
  4200/acre.
- **Intentional change:** a scouted PVY/blackleg pass is booked and charged at its own published
  cost instead of late blight's.

### F-04 — High — Implemented and verified

- **Status:** Implemented and verified.
- **Files / symbols:** `src/farmbench/engine/pests.ts#pestObservationAlerts` now evaluates
  provisional profiles when a scouting record names them and adds `provisional`/`label` disclosure
  (`pestProfileDisclosure`, `PROVISIONAL_PEST_LABEL`).
- **Tests / evidence:** "F-04 observation alerts fire for scouted provisional profiles" — alert
  `pest:threshold:<field>:potato_pvy` with `enablingTool: 'spray_field'` and provisional disclosure;
  below-threshold scout emits no alert.

### F-05 — Medium — Implemented and verified

- **Status:** Implemented and verified.
- **Files / symbols:** `src/farmbench/tools/registry/field-work-advisory.ts#pestEpidemiologyAdvice`
  now spreads `pestProfileDisclosure(profile)` for provisional profiles.
- **Tests / evidence:** "F-05/F-06 scouting epidemiology discloses provisional stage and tool" —
  PVY at emergence returns `provisional: true`, `label: 'provisional-advisory'`; a non-provisional
  profile (corn rootworm) has no `provisional` key.

### F-06 — Medium — Implemented and verified

- **Status:** Implemented and verified.
- **Files / symbols:** `src/farmbench/tools/registry/field-work-advisory.ts#pestEpidemiologyAdvice`
  returns `susceptibleStages`, `stageSusceptible`, `stageEligible`, `stageWindowOpen` and a
  `nextAction`/`enablingTool` pair (`spray_field` when treatable, `scout_field` otherwise).
- **Tests / evidence:** PVY at emergence reports `susceptibleStages: ['emergence','vegetative']`,
  `stageEligible: true`, `enablingTool: 'spray_field'`; at flowering `stageEligible: false`,
  `enablingTool: 'scout_field'`.

### F-07 — Medium — Implemented and verified

- **Status:** Implemented and verified.
- **Files / symbols:** `src/farmbench/tools/registry/field-work-advisory.ts#pestEpidemiologyAdvice`
  returns `advisoryDailyGrowth` from `pestDailyGrowth`; the helper is therefore live on the scouting
  advisory path and remains advisory-only.
- **Tests / evidence:** "F-07 pestDailyGrowth is a live advisory helper" — 0 outside susceptible
  stage, bounded positive value inside.
- **Note:** the wiring pre-existed in the current shared tree; this task added the regression test.

### F-08 — Low — Implemented and verified

- **Status:** Implemented and verified.
- **Files / symbols:** `src/farmbench/catalog/provisional.ts#PROVISIONAL_REGISTER` and
  `src/farmbench/catalog/source-register.ts#SOURCE_REGISTER` (plus `NON_REQUIRED_SOURCE_CONSTANTS`)
  now carry `pest:potato_pvy` and `pest:potato_blackleg` rows with owner `pests` and issue tags.
- **Tests / evidence:** "F-08 provisional pest profiles are registered" — both rows present and
  `evidenceStatusFor(...)` returns `provisional`.
