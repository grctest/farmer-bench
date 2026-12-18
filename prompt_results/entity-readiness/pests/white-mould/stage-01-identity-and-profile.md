# Stage 1 — Identity and profile (`white_mould`)

**Verdict: Fully functional.** Gate legend: E=Exposed, R=Reachable, X=Executed,
F=Effective, O=Observable/recoverable, S=Settled/durable, P=Repeatable/economical.

| Gate | Result | Basis (source-verified) |
|------|--------|-------------------------|
| E | pass | Exactly one `PEST_PROFILES.white_mould` entry; no `placeholder`/shadow registration. |
| R | pass | `profileForCropState` is reachable from scouting, crop weather, harvest and advisory call sites; no hidden state. |
| X | pass | Profile is a pure registry constant loaded at module init; handlers read it directly. |
| F | pass | Host crop `soybean` and stages `flowering`/`grain_fill` gate pressure and settlement. |
| O | pass | `pestEpidemiologyAdvice` and `get_field_status` publish id, name, DD, threshold. |
| S | pass | `settledPestProfileId` persisted on `field.cropQuality` at Night. |
| P | n/a (static profile) | No second cycle required for a constant. |

## Evidence matrix

| Layer | Exact source symbol | Evidence class | Note |
|-------|---------------------|----------------|------|
| Registry constant | `pests.ts#PEST_PROFILES` 339–507; `white_mould` 397–411 | source-verified | `kind:'disease'`, `cropIds:['soybean']`, `baseTempC:5`, `upperTempC:28`, `degreeDayThreshold:380`, `leafWetnessThresholdHours:16`, `actionThreshold:0.2`, `treatmentCostCentsPerAcre:2800`, `treatmentEfficacy:0.55`, `maxYieldLossPct:0.22`, `susceptibleStages:['flowering','grain_fill']` |
| Selection authority | `pests.ts#profileForCropState` 517–564 | source-verified | One authority; excludes provisional profiles, honours `susceptibleStages`, `persistedProfileId` override, insertion-order tie-break. |
| Advisory alias | `field-work-advisory.ts#pestProfileForCrop` 97–113 | source-verified | Delegates to `profileForCropState` with `includeProvisional:true`. |
| Provider reads | `field-work.ts#scout_field` 699+; `observability.ts#get_field_status` 498+; `field-work-advisory.ts#pestEpidemiologyAdvice` 116–288 | source-verified | Expose profile name/id, published DD band, wetness and stage gating. |
| Scouting numbers | `info-economy.ts` 729–757 | source-verified | `pestTreatmentDecision` + `pestCropValueCentsPerAcre` produce `profileId`, `economicThreshold`, `currentPressure`. |
| Settlement stamp | `agronomy.ts` 2066–2079; `crop-completion.ts#cropQuality.settledPestProfileId` 116 | source-verified | Night persist of the chosen profile id. |

## Complete trace

- **Exposed:** `PEST_PROFILES` is a frozen `Record<string, PestProfile>` with a single
  `white_mould` key. `PestProfile` (312–336) marks `provisional?: true`; `white_mould`
  is **not** provisional, so it is a settlement authority, unlike `potato_pvy` /
  `potato_blackleg` (445–475).
- **Reachable/executed:** `profileForCropState('soybean', ...)` is called by
  `crop-zones.ts#cropWeatherStress` (1918), `agronomy.ts` (1666), `crop-completion-harvest.ts`
  (1198, 1348), `pests.ts#pestObservationAlerts` (768), `field-work.ts#scout_field` and
  `info-economy.ts` (729). No caller supplies the profile magnitudes.
- **Effective:** `susceptibleStages` is enforced in `profileForCropState` (550–556) and
  again in `agronomy.ts#pestPressureComponents` (974–984), so a vegetative stand gets
  zero disease pressure.
- **Observable:** `pestEpidemiologyAdvice` publishes `profileId`, `profileName`,
  `degreeDayThreshold`, `degreeDayShare`, `advisoryOnly:true`, `actionThreshold`,
  `economicThreshold`, `pressureSource` and a forecast or `forecastUnavailableReason`
  (257–287); `get_field_status` calls it with the catalog (824–840).
- **Settled/durable:** the Night pass stamps `settledPestProfileId` on `cropQuality`
  from the stage-derived `settledProfile` (`agronomy.ts:2066–2079`), which harvest reuses
  via `persistedProfileId`.

## Findings

- **WM-04 (Low), shared across stages 1/3:** profile magnitudes and the degree-day
  band are provisional extension estimates; `PestProfile` carries a `provisional`
  flag but `white_mould` is unflagged even though the comment at 338 calls the table
  "plan-derived estimates". Keep the advisory label; do not treat as calibrated.
  Fix and regressions in [findings-and-fixes.md](findings-and-fixes.md).

## Resolved since prior audit

No prior identity finding is open. The prior "identity fully functional" verdict is
confirmed, with the stronger note that `white_mould` is non-provisional and therefore
a settlement authority (not merely advisory).

**Evidence class:** all material claims in this stage are **source-verified**; no
runtime probe was performed.
