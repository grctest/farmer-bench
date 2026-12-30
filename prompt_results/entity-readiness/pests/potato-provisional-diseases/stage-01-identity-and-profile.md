# Stage 1 — Identity and profile

## Scope

`potato_pvy` and `potato_blackleg` as two distinct provisional `PEST_PROFILES` keys; whether each
resolves separately; whether their provisional provenance is visible; whether the first-match
`potato_late_blight` path shadows them.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed (distinct keys) | PASS | `src/farmbench/engine/pests.ts:339` `PEST_PROFILES`; `potato_pvy` at 445, `potato_blackleg` at 460 | source-verified |
| Profile constants | PASS | 10/30 °C, 420 DD, no wetness threshold, 3800¢, 0.55, 0.30 (`potato_pvy`); 7.2/27 °C, 360 DD, 14 h, 3200¢, 0.50, 0.28 (`potato_blackleg`) | source-verified |
| Provisional provenance flag | PASS | `provisional: true` on both (pests.ts:458, 474) | source-verified |
| Not collapsed into one key | PASS | Two separate object entries, distinct ids | source-verified |
| Independently selectable by the production selector | **PARTIAL / FAIL** | `profileForCropState` (pests.ts:517-562) selects by highest pressure then insertion order; all potato disease profiles receive the same disease pressure. `potato_late_blight` (line 427, non-provisional) wins at every stage it is susceptible (`vegetative`, `flowering`, `grain_fill`). Provisional entries are skipped unless `includeProvisional: true` (line 547). `potato_pvy` precedes `potato_blackleg`, so at `emergence` (where late blight is excluded) `potato_pvy` always wins and `potato_blackleg` is never selected | source-verified |
| Shadow intent documented | PASS | Source comment `pests.ts:442-444`: "Appended after late blight so potato's first-match infection-pressure path keeps the blight profile; their grade effects … are not claimed" | source-verified |

## Trace

- Public surface that can name a provisional profile: `scout_field` → `pestProfileForCrop`
  (`src/farmbench/tools/registry/field-work-advisory.ts:97-112`, passes `includeProvisional: true`)
  → `profileForCropState` (`pests.ts:517`).
- Observation surfaces: `pestForecastAlerts` (`observe-alerts.ts:2445`) iterates all
  `PEST_PROFILES` for the crop without a provisional filter and publishes `pestProfileDisclosure`
  (`pests.ts:2351`, from `observe-alerts.ts`); `fieldDecisionProjection` and the field desk read
  pass `includeProvisional: true` and publish `provisional`/`label`.
- Settlement surfaces: `agronomy.ts` (`settledProfile`), `crop-zones.ts#cropWeatherStress`,
  `crop-completion-harvest.ts`, `crop-zone-commit.ts` call `profileForCropState` **without**
  `includeProvisional`, so they can never select either provisional key.
- Import/registration check: `rg "potato_pvy|potato_blackleg" src/` returns only the two
  `PEST_PROFILES` entries (plus the prompt's profile type union around `CROP_SPRAY_WINDOWS`, which
  names only `potato_late_blight`). Neither key appears in any handler, alert, ledger or test-path
  list.

## Findings

- F-02 (High): `potato_blackleg` is unreachable in the primary selector — see
  [findings-and-fixes.md](findings-and-fixes.md).
- F-07 (Medium): no `PROVISIONAL_REGISTER`/`SOURCE_REGISTER` row for either profile; provenance is
  a boolean flag only.

## Stage verdict

**Partially functional** — identity exists and is honest about being provisional, but the
first-match path shadows `potato_blackleg` completely and shadows both profiles in settlement.
