# Findings and fixes — IPM threshold-scout farmer (re-run 2026-11-29)

**Current source HEAD `b170effb`.** Every prior finding's exact symbol was re-opened; `pests.ts`, `field-work-advisory.ts` and `field-work-resistance.ts` re-checked. Regression scenarios **proposed, not executed**. Evidence **source-verified** unless labelled. Persona: seed `--seed 1` (not executed), `standard`, default opening, 365 days.

| ID | Severity | Stage | Grounded finding (current source) | Exact current source path / symbol | Evidence | Exact proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|---|
| H-40-1 | High | 3 | `pestDegreeDayPressure` has no caller in `src/` (definition only at `pests.ts:543`). `pestEpidemiologyAdvice` computes degree-days/leaf wetness for display (`field-work-advisory.ts:137-175`) but feeds `stand.infectionPressure ?? (1-quality)` into `pestTreatmentDecision` (`:153-168`), so advertised degree-day pressure never changes insect treat/wait advice. | src/farmbench/engine/pests.ts#pestDegreeDayPressure:543; src/farmbench/tools/registry/field-work-advisory.ts#pestEpidemiologyAdvice:107 | source-verified | Call `pestDegreeDayPressure` in `pestEpidemiologyAdvice` with profile, computed degree days, rotation pressure and leaf wetness; pass its result as the default pressure. | Rising degree-days flip a `treat:false` scout to `treat:true` at the same quality. | A cold, wet week with no infection pressure keeps the wait advice. |
| M-40-2 | Medium | 3 | The `(1 - crop quality)` pressure fallback (`field-work-advisory.ts:157`) is a quality proxy, not pest biology, when the Night infection pass has not written pressure for the stand. | src/farmbench/tools/registry/field-work-advisory.ts#pestEpidemiologyAdvice:143 | source-verified | Replace fallback with profile-based degree-day pressure (H-40-1); keep quality as a susceptibility modifier, not the pressure itself. | Advice is consistent across fields with equal pest pressure but different quality. | Quality alone cannot trigger treatment on an otherwise clean field. |
| M-40-3 | Medium | 4 | `sprayThresholdBlock` selects the first non-future `scoutingHistory` record (`field-work-resistance.ts:120-122`) and blocks on `!treatment.treat` (`:153-165`) with no target-pest/focus/zone scope, so a below-threshold record for one pest blocks a justified spray for another. `scoutingApplicable` (`:113-118`) covers no-profile crops. | src/farmbench/tools/registry/field-work-resistance.ts#sprayThresholdBlock:102 | source-verified | Scope the gate to the product's target pest/focus and evaluate the newest matching record; retain `scoutingApplicable` for no-profile crops. | A below-threshold insect scout does not block a justified weed spray. | No spray proceeds without a fresh above-threshold record for its own target. |
| E-40-1 | Economic (not verifiable) | 7 | No fixed-seed persona run; committed reference belongs to the scripted driver. | `docs/reference/scripted-year-baseline.json` (committed-artifact) | committed-artifact / source-only | Authorize fixed-seed 365-day persona probe recording seed/ruleset/opening/horizon; compare threshold, calendar and no-treatment NAV. | Restraint yields higher persona NAV than calendar spraying. | Seed-1 reference loss is not attributed to this persona. |

## Re-statused prior findings

- **H-40-1 — STILL OPEN (source-verified).** `pestDegreeDayPressure` still has zero callers.
- **M-40-2 — STILL OPEN (source-verified).** Quality-proxy fallback unchanged.
- **M-40-3 — STILL OPEN (source-verified), partially mitigated.** `scoutingApplicable` added; target-pest scoping absent.
- **No other prior finding closed.**

## Now-fixed items
- M-40-3 no-profile-crop mitigation (`scoutingApplicable`). **source-verified.**

## Not re-probed
No dispatcher run, `bun test`, check chain, script or live provider was executed; no runtime success or persona profitability claimed.
