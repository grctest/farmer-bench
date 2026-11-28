# Findings and fixes — IPM threshold-scout farmer

**Re-run metadata:** Re-derived from current source at commit `b22a8a34` (2026-11-28). Every prior finding's exact symbol was re-opened; `pests.ts`, `field-work-advisory.ts` and `field-work-resistance.ts` were re-checked. Regression scenarios are **proposed, not executed**. Evidence is **source-verified** unless labelled otherwise. Persona params: seed `--seed 1` (not executed), `standard` rulesetId, default opening, 365-day horizon.

| ID | Severity | Stage | Grounded finding (current source) | Exact current source path / symbol | Evidence | Exact proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|---|
| H-40-1 | High | 3 | `pestDegreeDayPressure` has no caller in `src/` (definition only at `pests.ts:543`). `pestEpidemiologyAdvice` computes degree-days/leaf wetness for display (`field-work-advisory.ts:130-141`) but feeds `stand.infectionPressure ?? Math.max(0,1-quality)` to `pestTreatmentDecision` (`:147-163`), so the advertised degree-day model never changes insect treat/wait advice. | src/farmbench/engine/pests.ts#pestDegreeDayPressure:543; src/farmbench/tools/registry/field-work-advisory.ts#pestEpidemiologyAdvice:107 | source-verified | Call `pestDegreeDayPressure` in `pestEpidemiologyAdvice` with profile, computed degree days, rotation pressure and leaf wetness; pass its result as the default pressure. | Rising degree-days flip a `treat:false` scout to `treat:true` at the same quality. | A cold, wet week with no infection pressure keeps the wait advice. |
| M-40-2 | Medium | 3 | The `(1 - crop quality)` pressure fallback (`field-work-advisory.ts:148-150`) is a quality proxy, not pest biology, whenever the Night infection pass has not written pressure for the stand. | src/farmbench/tools/registry/field-work-advisory.ts#pestEpidemiologyAdvice:143 | source-verified | Replace the fallback with profile-based degree-day pressure (H-40-1); keep quality as a susceptibility modifier, not the pressure itself. | Advice is consistent across fields with equal pest pressure but different quality. | Quality alone cannot trigger a treatment on an otherwise clean field. |
| M-40-3 | Medium | 4 | `sprayThresholdBlock` selects only the newest non-future `scoutingHistory` entry (`field-work-resistance.ts:121`) and blocks on `latest.treatment.treat === false` (`:150-162`) with no target-pest/focus/zone scope, so a below-threshold record for one pest blocks a justified spray for another. A new `scoutingApplicable` guard (`:107-114`) skips the requirement on crops with no published pest profile. | src/farmbench/tools/registry/field-work-resistance.ts#sprayThresholdBlock:101 | source-verified | Scope the gate to the product's target pest/focus and evaluate the newest matching record; retain `scoutingApplicable` for no-profile crops. | A below-threshold insect scout does not block a justified weed spray. | No spray proceeds without a fresh, above-threshold record for its own target. |
| E-40-1 | Economic (not verifiable) | 7 | No fixed-seed persona run; the published reference belongs to the scripted driver. | committed-artifact / source-only | committed-artifact | Authorize a fixed-seed 365-day persona probe recording `seed`, `rulesetId`, opening scenario and horizon; compare threshold, calendar and no-treatment NAV. | Restraint yields higher persona NAV than calendar spraying. | Seed-1 reference loss is not attributed to this persona. |

## Re-statused prior findings

- **H-40-1 — STILL OPEN (source-verified).** `pestDegreeDayPressure` still has zero callers; display-only degree-days.
- **M-40-2 — STILL OPEN (source-verified).** Quality-proxy fallback unchanged.
- **M-40-3 — STILL OPEN (source-verified), partially mitigated.** New `scoutingApplicable` guard for no-profile crops; target-pest scoping still absent.
- **No other prior findings were closed.**

## Now-fixed items (resolved since earlier audits, re-verified current)

- M-40-3 no-profile-crop mitigation — `scoutingApplicable` added in `field-work-resistance.ts`. **source-verified.**
