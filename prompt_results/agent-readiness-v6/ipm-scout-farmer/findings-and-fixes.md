# Findings and fixes — IPM threshold-scout farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **runtime-probed: none**, **historical** (prior-audit leads). No live model provider, dispatcher probe, `bun test`, or full suite was run.

**Frame:** seed 1 (not probed) · rulesetId `standard` · default/base opening (not probed) · 365 days (1460 ticks). Findings are severity-ranked; each carries an exact file/symbol fix plus a proposed positive and negative regression.

## Still open in current source

### H-40-1 — High — `pestDegreeDayPressure` has no caller in `src/` (definition only at `pests

**Finding (source-verified).** `pestDegreeDayPressure` has no caller in `src/` (definition only at `pests.ts:543`). `pestEpidemiologyAdvice` computes degree-days/leaf wetness for display (`field-work-advisory.ts:137-175`) but feeds `stand.infectionPressure ?? (1-quality)` into `pestTreatmentDecision` (`:153-168`), so advertised degree-day pressure never changes insect treat/wait advice. Applies to stage(s) 3.

**Fix.** Call `pestDegreeDayPressure` in `pestEpidemiologyAdvice` with profile, computed degree days, rotation pressure and leaf wetness; pass its result as the default pressure.

**Positive regression scenario (proposed).** Rising degree-days flip a `treat:false` scout to `treat:true` at the same quality.

**Negative regression scenario (proposed).** A cold, wet week with no infection pressure keeps the wait advice.

### M-40-2 — Medium — The `(1 - crop quality)` pressure fallback (`field-work-advisory

**Finding (source-verified).** The `(1 - crop quality)` pressure fallback (`field-work-advisory.ts:157`) is a quality proxy, not pest biology, when the Night infection pass has not written pressure for the stand. Applies to stage(s) 3.

**Fix.** Replace fallback with profile-based degree-day pressure (H-40-1); keep quality as a susceptibility modifier, not the pressure itself.

**Positive regression scenario (proposed).** Advice is consistent across fields with equal pest pressure but different quality.

**Negative regression scenario (proposed).** Quality alone cannot trigger treatment on an otherwise clean field.

### E-40-1 — Economic — No fixed-seed persona run; committed reference belongs to the scripted driver

**Finding (source-verified).** No fixed-seed persona run; committed reference belongs to the scripted driver. Applies to stage(s) 7.

**Fix.** Authorize fixed-seed 365-day persona probe recording seed/ruleset/opening/horizon; compare threshold, calendar and no-treatment NAV.

**Positive regression scenario (proposed).** Restraint yields higher persona NAV than calendar spraying.

**Negative regression scenario (proposed).** Seed-1 reference loss is not attributed to this persona.

## Resolved since the prior audit

These previously-open findings no longer reproduce at current source. Each is closed by the exact current symbol named; they are carried for continuity only and are **not** open findings.

- **M-40-3 — no-profile-crop mitigation — resolved (source-verified).** Closed by: tools/registry/field-work-resistance.ts#scoutingApplicable (covers crops without a pest profile).

## Verified working (no finding; source-verified)

Current relevant symbols re-opened in `src/`: `src/farmbench/engine/pests.ts#pestAdvisoryPressure`, `src/farmbench/engine/pests.ts#pestObservationAlerts`, `src/farmbench/engine/pests.ts#pestCropValueCentsPerAcre`, `src/farmbench/engine/beneficials.ts#MIN_SUPPRESSION`. Changed files: `src/farmbench/engine/pests.ts`, `src/farmbench/engine/beneficials.ts`, `src/farmbench/engine/application-constraints.ts`, `src/farmbench/tools/registry/field-work-advisory.ts`. Each was confirmed present at its current owner; where a symbol only partially closes a gap, that is recorded on the still-open finding instead of as a closure.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Source-derived arithmetic can establish an impossibility but cannot prove a dispatcher path succeeds; persona profitability is not claimed without a fixed-seed persona run.
