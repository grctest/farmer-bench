# Findings and fixes — gray_leaf_spot

Severity: **Critical** = core-loop blocker / state corruption / harness crash /
money mint; **High** = advertised capability dead, materially misleading,
economically exploitable or major compliance gap; **Medium** = partial mechanic,
hidden state or material agent friction; **Low** = localized schema/document/helper drift.

Current severity counts: **0 Critical · 0 High · 1 Medium · 7 Low**.
All findings are **source-verified**; none was runtime-probed. No test command was
run. No source, test, catalog, config or `lat.md/` file was modified.

| ID | Severity | Finding | Evidence |
|---|---|---|---|
| GLS-01 | Medium | Live pest threshold alert bypasses the state-derived crop-value authority | `observe-views.ts:5077` calls `pestObservationAlerts(state)` with no catalog; `pests.ts:780-784` then falls back to flat `PEST_ALERT_CROP_VALUE_CENTS_PER_ACRE=100_000` instead of `pestCropValueCentsPerAcre(crop)` |
| GLS-02 | Low | GLS 480-DD advisory band not published in the explain view | `observe-views.ts:3289` loops only `['corn_rootworm','fusarium_head_blight']` |
| GLS-03 | Low | No fixed-seed GLS treated-vs-untreated economics lane | committed `docs/reference/scripted-year-baseline.json` has no GLS lens; no runtime probe authorized |
| GLS-04 | Low | Latent caller-supplied cost/efficacy overrides on advisory helpers | `pests.ts#pestTreatmentDecision:1069-1070`, `#pestLossBand:1238-1239`; no live caller passes them |
| GLS-05 | Low | Harvest disease haircut uses a single-day pressure snapshot | `crop-completion-harvest.ts:1197` reads `stand.infectionPressure`, overwritten each tick by `agronomy.ts:2081` |
| GLS-06 | Low | No beneficial targets a disease, so "release a beneficial" cannot suppress GLS | `beneficials.ts#BENEFICIAL_PROFILES:21-54` targets only `soybean_aphid`/`corn_rootworm`/`two_spotted_spider_mite` |
| GLS-07 | Low | Plan-derived GLS magnitudes not disclosed as estimate/low in scouting | `pests.ts:382-396` has no `provisional` tag; `field-work-advisory.ts#pestEpidemiologyAdvice` publishes no basis label |
| GLS-08 | Low | Sprayer calibration is a settlement consequence, not a hard booking/activation gate | `crop-operations.ts:878-909`; `registry-work-orders.ts#createSprayWorkOrder` has no calibration refusal |

## GLS-01 — Medium — live alert crop value uses flat fallback

**Finding.** `pestObservationAlerts` is the live settlement-facing threshold
alert (`pests.ts:735-800`, published at `observe-views.ts:5077`). It is designed
to price the treatment decision with `pestCropValueCentsPerAcre(crop)`, but the
only production call site passes **no** `catalog` argument. The lookup at
`pests.ts:780-782` therefore returns `undefined`, and line 784 substitutes the
flat `PEST_ALERT_CROP_VALUE_CENTS_PER_ACRE = 100_000` (`pests.ts:693`).
Scouting advice (`field-work-advisory.ts:141-144`) and harvest settlement
(`crop-completion-harvest.ts:1395-1397`) do pass the catalog, so the three
surfaces can disagree on the economic threshold for the same field.
This is material agent friction: a high-value corn crop can be told to spray when
the alert's proxy threshold says treat but the state-derived one does not (or
vice versa), and the published alert cannot be reconciled with scouting.

**Exact fix.** At `src/farmbench/engine/observe-views.ts:5077`, thread the
catalog into the call: `...pestObservationAlerts(state, options.catalog)`
(using the same catalog input that `pestEpidemiologyAdvice` receives at
`field-work-advisory.ts:141`), and keep the flat fallback only for the genuine
`crop === undefined` case. Optionally make the published alert carry
`cropValueCentsPerAcre` and `economicThreshold` in `data` so the divergence is
observable. Do **not** reintroduce V-04: the authority itself
(`pests.ts#pestCropValueCentsPerAcre`) is already correct.

**Positive regression.** Seed 1, day ~180, corn field with a fresh high-pressure
pest scouting read and a catalog crop value above 100,000¢/acre: the
`pest:threshold:<field>:gray_leaf_spot` alert uses `pestCropValueCentsPerAcre`
and its `economicThreshold` equals the one in `scout_field`'s
`pestEpidemiologyAdvice`.

**Negative regression.** Same field with catalog crop value below the flat
proxy: the alert does **not** fire when `pestTreatmentDecision.treat` is false
under the state-derived value; no alert is emitted without a fresh above-threshold
scouting record (existing guard at `pests.ts:766-767` unchanged).

## GLS-02 — Low — GLS degree-day band not in the explain view

**Finding.** `observe-views.ts#harvestExplainView` publishes advisory degree-day
bands only for `corn_rootworm` and `fusarium_head_blight` (`:3289-3310`). The
GLS 480-DD band is available via `scout_field → pestEpidemiologyAdvice`
(`advisoryOnly:true`, `degreeDayShare`, `accumulatedDegreeDays`), so no settlement
truth is hidden; the explain view simply does not repeat it. This is the
documented V-03 advisory-only caveat (GLS stays advisory), not a defect.

**Exact fix.** If the explain view is meant to be exhaustive, add
`'gray_leaf_spot'` to the loop at `src/farmbench/engine/observe-views.ts:3289`
(the profile's `cropIds` filter at `:3292` already limits it to corn/corn_early)
and keep `advisoryOnly:true` and the `advisory, never settlement` source string.
Otherwise document in `lat.md/crops.md#Observation and advisory views` that the
band list is illustrative and GLS degree days are published by scouting.

**Positive regression.** A corn field with `gddAccrued` between 0 and 480 shows
a GLS `*-degree-day-band` limiter with `advisoryOnly:true`, `settlementInput:false`.

**Negative regression.** At `gddAccrued = 0` or after harvest with no stand, no
band is emitted; the limiter never appears in `settlementBasis.persistedIds` and
never changes lot value.

## GLS-03 — Low — no GLS-specific economics lane / runtime probe

**Finding.** The committed lens artifact contains careful-vs-control
counterfactuals for environmental/sales personas but no gray-leaf-spot
fungicide-treated vs untreated comparison on corn. Technical support is
source-live (3,000¢/acre charge, 0.65 efficacy, 0.18 cap); economic viability is
**not established**. Runtime behavior was not re-probed in this re-run (no
operator authorization for a fixed-seed dispatcher probe).

**Exact fix.** Add a persona-mechanic lens in
`src/farmbench/runner/lifecycle-drivers-environmental.ts#V6_PERSONA_LENSES`
(careful = timely `spray_field` at threshold on seed 1, control = no spray;
`metric:'nav'`), register its id in `V6_PERSONA_LENS_IDS`, and publish through
`src/farmbench/runner/scenario-library.ts#runV6PersonaCounterfactuals`. Keep the
lens explicit about the 3,000¢/acre cost and the wetness gate so a dry-season
pass does not get graded on a false positive.

**Positive regression.** On a wet seed with high persisted infection pressure,
careful-minus-control NAV is positive after the spray charge.

**Negative regression.** On a dry seed (leaf wetness below the 12 h threshold),
both arms settle the same NAV and the lens reports a non-pass, not a fabricated
profit.

## GLS-04 — Low — latent caller-supplied cost/efficacy overrides

**Finding.** `pests.ts#pestTreatmentDecision` accepts optional
`treatmentCostCentsPerAcre` and `efficacy`; `pests.ts#pestLossBand` accepts the
same (`:1238-1239`). A future tool that forwards caller values could present
caller-controlled economics. Current live callers
(`field-work-advisory.ts:176`, `info-economy.ts:744`, `pests.ts:785`) pass none of
these, and the actual spray charge uses `pestTreatmentChargeCents(profile, acres)`
(`agronomy.ts:826,835`). No live exploit exists; this is preventive.

**Exact fix.** Remove the two optional override parameters from both helpers in
`src/farmbench/engine/pests.ts#pestTreatmentDecision` and `#pestLossBand`, so
`profile.treatmentCostCentsPerAcre` (3,000) and `profile.treatmentEfficacy`
(0.65) are the only sources; update the three call sites to drop the keys, and
keep `ignoredArgs` echo if any wire key still arrives.

**Positive regression.** A scouting report and the alert show `treatmentCostCentsPerAcre: 3000`
and efficacy 0.65 for corn; settlement matches.

**Negative regression.** A dispatched call carrying `efficacy: 1` or
`treatmentCostCentsPerAcre: 0` is refused by the closed schema / echoed in
`ignoredArgs` and does not change the threshold, charge or lot value.

## GLS-05 — Low — single-day harvest pressure snapshot

**Finding.** The corn/corn_early harvest branch sets
`diseasePressure = clamp(stand.infectionPressure ?? 0)`
(`crop-completion-harvest.ts:1197`). `withStandTelemetry` overwrites
`stand.infectionPressure` every tick (`agronomy.ts:2081`), so this is the final
day's pressure, not a peak/accumulated season value. Multi-day damage is
separately banked in `stand.cumulativeQuality` (which does reach lot value), so
the loss is not unpriced — but the extra `diseaseFactor` haircut and the
`US No. 2` grade can understate an early outbreak that has dried out by harvest.

**Exact fix.** Persist a bounded peak/accumulated disease pressure on the stand
alongside the daily snapshot — e.g. extend `CropStandTelemetry`
(`src/farmbench/engine/crop-zones.ts:1782-1800`) with `peakInfectionPressure`
maintained in `withStandTelemetry` as `max(previous, current)` — and have
`src/farmbench/engine/crop-completion-harvest.ts:1197` settle against that peak
(or the `pestIncidentAdvisory` accumulator at `pests.ts#pestIncidentAdvisory`),
while keeping the 0.18 cap and grade threshold.

**Positive regression.** A severe wet outbreak at day 150 followed by a dry
harvest day still lowers the lot's `diseaseFactor` and can stamp `US No. 2`.

**Negative regression.** A field with no crop stand or zero infection pressure
settles `diseaseFactor: 1` and no GLS grade; the peak never exceeds 1 and cannot
be minted by a caller.

## GLS-06 — Low — no beneficial targets the disease

**Finding.** `BENEFICIAL_PROFILES` (`beneficials.ts:21-54`) targets only insect
pests (`soybean_aphid`, `corn_rootworm`, `two_spotted_spider_mite`). For an
active GLS outbreak, `pestProfileIdsForPressure` returns `['gray_leaf_spot']`,
and `beneficialSuppression(field,'gray_leaf_spot',clock)` finds no matching
profile and returns 1 (`beneficials.ts:361-378`). The live suppression path is
correctly wired but inert for this disease, which is biologically reasonable;
the gap is only if UI/advice advertises a beneficial release as an alternative
to spraying a fungal outbreak. The threshold alert correctly names
`spray_field` (`pests.ts:796`), so there is no active misleading hint.

**Exact fix.** Either (a) leave the mechanic as-is and add an explicit note in
`lat.md/precision-agronomy.md#Beneficial insects` that beneficials suppress only
insect guilds and never GLS, or (b) if a biological disease-control lever is
desired, add a profile targeting `gray_leaf_spot` to
`src/farmbench/engine/beneficials.ts#BENEFICIAL_PROFILES` with a row in
`src/farmbench/catalog/provisional.ts#PROVISIONAL_REGISTER` and
`source-register.ts#SOURCE_REGISTER`, then wire the `release_beneficials`
handler's `beneficialTargetsCrop` gate. Do not silently credit a release that
does not target the disease.

**Positive regression (if option b).** A corn field with a targeting release and
active GLS pressure shows `cropRelevantBeneficialSuppression < 1` in both
`fieldPestQuality` and the field-status view, floored at `MIN_SUPPRESSION=0.4`.

**Negative regression.** A release targeting only `corn_rootworm` on a
GLS-only outbreak leaves suppression exactly 1 and lot value unchanged.

## GLS-07 — Low — plan-derived magnitudes not disclosed as estimates

**Finding.** The GLS profile magnitudes (480 DD, 3,000¢/acre, 0.65, 0.18) are
plan-derived extension-service magnitudes ("Thresholds are provisional extension-service
magnitudes pending calibration", `pests.ts:310`). GLS is intentionally **not**
tagged `provisional`, so it correctly participates in settlement. The scouting
advice (`field-work-advisory.ts#pestEpidemiologyAdvice`) publishes the numbers
without an estimate/low basis label, unlike provisional profiles which get
`pestProfileDisclosure` (`observe-alerts.ts`).

**Exact fix.** Add a non-settlement basis field (e.g. `basis:'provisional-magnitude'`,
`settlementInput:true`) to the return of
`src/farmbench/tools/registry/field-work-advisory.ts#pestEpidemiologyAdvice`,
sourced from a new constant in
`src/farmbench/engine/pests.ts#PEST_PROFILES.gray_leaf_spot` metadata — **do not**
set `profile.provisional:true`, because `profileForCropState` would then exclude
it from settlement (`pests.ts:547-549`).

**Positive regression.** `scout_field` on corn discloses an estimate/low basis
string next to the 480-DD and 3,000¢ numbers.

**Negative regression.** The lot at harvest still applies the 0.18 loss and
3,000¢ charge — disclosure does not change settlement or exclude the profile.

## GLS-08 — Low — calibration is consequence-based, not a hard gate

**Finding.** The prompt asks that treatment respect "label, PHI/REI/buffer and
calibration gates". Source shows label/PHI/REI/buffer are hard blocks
(`registry-work-orders.ts#createSprayWorkOrder:2204-2252`), but an overdue
sprayer calibration is not a refusal: it deposits more chemistry and increases
crop damage/carryover/resistance at settlement
(`crop-operations.ts#applySprayWorkOrder:878-909`). The calibration mechanic is
therefore live and consequential, but it is a priced consequence rather than a
booking/activation gate. This is not a money mint or dead capability; it is a
wording/mechanic nuance.

**Exact fix.** Either document the distinction in
`lat.md/compliance-trade.md#Application label checks` ("sprayer calibration is
settled as an over-application consequence, not a booking refusal"), or add an
advisory `CALIBRATION_STATUS` hint with `enablingTool:'calibrate_equipment'` to
`src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder` near the
setup validation at `:2112-2134`, reading
`src/farmbench/engine/calibration.ts#calibrationOverdue` from the bound machine's
`calibrationDays.sprayer`. A hard block is a product decision and would change
default-path behavior, so prefer the advisory hint.

**Positive regression.** With an overdue sprayer, `spray_field` returns an
advisory `CALIBRATION_STATUS` naming `calibrate_equipment`, and settlement still
posts the same state-derived over-rate.

**Negative regression.** A freshly calibrated sprayer publishes no hint and
settles exactly the booked rate; no scheduled or cash path is altered by the hint.

## Resolved since prior audit

The following were open/stale in earlier audits and are **not** re-reported as
open here. Current source evidence:

- **"All pest helpers are advisory-only" premise — stale.** `pestLossBand`
  settles through `pests.ts#pestSettlementEconomics` → `crop-completion-harvest.ts:1392`;
  `pestObservationAlerts` publishes (`observe-views.ts:5077`); `pestTreatmentDecision`
  drives the live threshold alert (`pests.ts:785`). Only `pestDegreeDayPressure`,
  `pestDailyGrowth` and `projectResistanceTrajectory` remain advisory-only.
- **V-04 (alert crop value) — authority added.** `pests.ts#pestCropValueCentsPerAcre`
  (`:701-711`) is used by `pestObservationAlerts` (`:784`), scouting advice
  (`field-work-advisory.ts:144`), scouting records (`info-economy.ts:743`) and
  harvest settlement (`crop-completion-harvest.ts:1396`). The separate call-site
  omission described in GLS-01 is a new, narrower finding, **not** a reopening of
  V-04's missing-authority defect.
- **V-05 (settled loss factor) — resolved.** `pests.ts#pestSettledValueFactor`
  (`:713-726`) applies the profile loss factor at settlement, and
  `MIN_SUPPRESSION=0.4` (`beneficials.ts:63`) is the shared beneficial-suppression
  floor used by `beneficialSuppression`/`beneficialFieldFactor`. For GLS (a
  disease) the value haircut is applied by `diseaseSeverityYieldFactor` with the
  0.18 cap instead, to avoid double-counting (`crop-completion-harvest.ts:1358-1366`).
- **Live same-mode resistance — resolved.** `agronomy.ts#fieldMoaResistance`
  (`:623-732`) is the live path; `projectResistanceTrajectory` stays advisory-only
  with no production caller.
- **Remaining documented caveat.** The 480-DD degree-day band remains advisory-only
  (V-03), and profitability was not runtime-probed — carried as GLS-02/GLS-03.
