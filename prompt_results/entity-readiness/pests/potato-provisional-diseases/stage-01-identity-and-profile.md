# Stage 1 — Identity and profile

**Verdict: Partially functional.** Two distinct provisional keys exist with the
published magnitudes and are tagged `provisional: true`, but the *selection
authority* can never return `potato_blackleg`, and provisional provenance is only
partly disclosed. (PP-01 High, PP-08 Low.)

| Gate | Result | Basis (source-verified) |
|------|--------|-------------------------|
| E (Exposed) | pass | `pests.ts#PEST_PROFILES` 339–507 exports both keys; `PestProfile`/`provisional` exported. No registry entry exists for profiles themselves (internal constants), so no duplicate registration applies. |
| R (Reachable) | partial | Direct lookup `PEST_PROFILES['potato_pvy']` / `['potato_blackleg']` resolves separately; production `profileForCropState` can never return blackleg (PP-01). |
| X (Executed) | n/a | No handler mutates profile identity; profiles are read-only catalog constants. |
| F (Effective) | partial | Values are correct and bounded, but no live consumer uses PVY/blackleg magnitudes (PP-02/PP-03). |
| O (Observable) | partial | `provisional` flag surfaces on one observation seam (`observe-alerts.ts#pestProfileDisclosure`), not in scouting `treatment` or the provisional/source registers (PP-08). |
| S (Settled) | n/a | Read-only constants; no cash/inventory state. |
| P (Repeatable) | pass | Constant record, deterministic insertion order; no state to decay. |

## Evidence matrix

| Layer | Exact source symbol | Evidence class | Note |
|-------|---------------------|----------------|------|
| PVY row | `src/farmbench/engine/pests.ts#PEST_PROFILES.potato_pvy` 445–459 | source-verified | `baseTempC:10`, `upperTempC:30`, `degreeDayThreshold:420`, no `leafWetnessThresholdHours`, `actionThreshold:0.12`, `treatmentCostCentsPerAcre:3800`, `treatmentEfficacy:0.55`, `maxYieldLossPct:0.3`, `susceptibleStages:['emergence','vegetative']`, `provisional:true` (458). |
| Blackleg row | `pests.ts#PEST_PROFILES.potato_blackleg` 460–475 | source-verified | `7.2/27 °C`, `360 DD`, `leafWetnessThresholdHours:14`, `actionThreshold:0.14`, `3200¢/acre`, `0.5`, `0.28`, `['emergence','vegetative']`, `provisional:true` (474). |
| Late-blight row + shadow comment | `pests.ts#PEST_PROFILES.potato_late_blight` 427–441; comment 442–444 | source-verified | "Appended after late blight so potato's first-match infection-pressure path keeps the blight profile; their grade effects need a dedicated persisted pressure channel and are not claimed." |
| Single selection authority | `pests.ts#profileForCropState` 517–564 | source-verified | Skips provisional unless `includeProvisional === true` (547) or `persistedProfileId` matches (546); stage gate 550–556; strict `pressure > chosenPressure` tie-break 558. |
| Committed-artifact behaviour | `tests/unit/engine/finaleng-pest-economics.test.ts:49-69`; `tests/unit/final-pest-economy.test.ts:67-83` | committed-artifact | Asserts potato disease pressure → `potato_late_blight`; emergence + `includeProvisional` → `potato_pvy`; `persistedProfileId:'potato_pvy'` forces PVY. Confirms blackleg is never selected idiomatically. |
| Disclosure helper | `src/farmbench/engine/observe-alerts.ts#pestProfileDisclosure` 2040–2049 | source-verified | Returns `{provisional:true,label:PROVISIONAL_PEST_LABEL}` for provisional profiles. |
| Registers | `src/farmbench/catalog/provisional.ts#PROVISIONAL_REGISTER`; `source-register.ts#SOURCE_REGISTER` | source-verified | Source-wide grep finds neither potato id in either register. |

## Complete trace

- **Identity:** both keys resolve independently; they are not collapsed into one
  profile, so the prompt's "collapsed profile" failure does not apply.
- **Provenance:** the `provisional: true` tag is the only provenance carried by
  the profile object. `pestProfileDisclosure` publishes it on the
  `observe-alerts.ts` advisory `pestPressure` seam (3999), but the scouting
  treatment record written at `field-work.ts:932-940` carries only
  `profileId`, and neither catalog register has a row (PP-08). No source URL,
  owner or issue is attached to the DD/cost/efficacy/loss numbers.
- **Shadowing:** `profileForCropState` iterates `Object.values(PEST_PROFILES)`
  in insertion order and only replaces the chosen profile on **strictly greater**
  pressure. All three potato disease profiles read the same scalar
  `components.disease`, so:
  - `vegetative`/`flowering`/`grain_fill`: `potato_late_blight` (427) is first and
    wins even with `includeProvisional: true`.
  - `emergence`: late blight is stage-filtered out, `potato_pvy` (445) is first
    among the remaining disease profiles, so PVY wins.
  - `potato_blackleg` (460) is always later than a same-guild, same-pressure
    rival, so it is never chosen by any production caller (PP-01).
- **Caller-forged escape:** a caller could force PVY via `persistedProfileId`, but
  no public tool accepts that argument (grep of `src/farmbench/tools` shows no
  pest profile-id parameter), and production only stamps
  `settledProfile.id` — which is itself late blight. There is no escape that
  selects blackleg.
- **Observation:** `pestEpidemiologyAdvice` is marked `advisoryOnly: true`
  (`field-work-advisory.ts:267`) and `pestProfileForCrop` sets
  `includeProvisional: true` (110), so PVY is honestly surfaced as advisory at
  emergence; blackleg is absent from every observation.

## Findings

- PP-01 (High) — blackleg unreachable. Fix/regressions in
  [findings-and-fixes.md](findings-and-fixes.md#findings-and-fixes).
- PP-08 (Low) — partial provisional provenance.

Runtime behaviour was not re-probed; no fixed-seed dispatcher probe was run.
