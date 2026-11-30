# Findings and fixes — vertebrate-pest-farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/farmbench` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **historical** (prior-audit leads), **runtime-probed: none**. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config or `lat.md/` file was modified.

**Frame:** seed 1 (recorded, not probed) · ruleset `standard` · canonical/base opening · 365-day horizon. Findings are severity-ranked; each carries an exact file/symbol fix plus a proposed positive and negative regression.

## Still open in current source

### M-62-1

**Severity:** Medium · **Stage:** 2, 5

**Finding (source-verified; re-confirmed against current source).** `recordWildlifeObservation` creates `field.wildlife` (`wildlife.ts:725-745`) and `wildlifeFieldFactor` returns 1 only when the seam is absent (`wildlife.ts:470-472`). Once an agent pays to scout, seeded `wildlifePressure` damage (above `economicThresholdForSpecies`, only on vulnerable days) reduces crop quality/yield even with no control installed. An all-zero observation skips seam creation, but any nonzero sighting activates hidden loss. The tool description now discloses activation, yet a paid information action still changes production and the hidden pressure driving the loss is not exposed.

**Current symbol.** `wildlife.ts#recordWildlifeObservation#wildlifeFieldFactor#wildlifePressure`; `tools/registry/wildlife.ts#scout_wildlife`; `agronomy.ts#createAgronomySystem`

**Fix (exact symbol).** Gate damage on an installed, efficacious control (leave observation-only fields neutral), or publish an explicit bounded estimated damage derived from the fresh noisy observation and keep the disclosure. Preserve no-seam factor exactly 1.

**Positive regression (proposed).** Scouting without installing a control leaves yield unchanged; installing a targeted control reduces damage from the same seeded pressure.

**Negative regression (proposed).** Fields with no seam stay at factor 1; control efficacy math unchanged.

Severity tally (open): Medium 1.

## Resolved since the prior audit

These previously-open findings no longer reproduce at current source. Each is closed by the exact current symbol named; they are carried for continuity only and are **not** open findings.


Carried from the prior audit (still confirmed closed):
- **M-62-2:** `wildlifeTreatmentDecision(control, observedPressure, cropValueCentsPerAcre, observations)` returns a real `treat`/`economicThreshold`/`preventableLossCentsPerAcre`/`netBenefitCentsPerAcre`; `get_wildlife_status` publishes `economicThreshold`, `economicPayback` and `netBenefitCentsPerAcre`, and `install_wildlife_control` accepts `enforcePayback` to refuse below-threshold purchases wi
- **Stale status pressure:** `freshWildlifeObservation` (`wildlife.ts:490`) backs the status read instead of the latest raw observation.
- **Hidden control catalogue:** `WILDLIFE_CONTROLS` profiles are published in observation and returned by the status read.

## Current implementation context (post-remediation)

New/relevant symbols: No new-export symbol is wildlife-specific; re-verified authorities are `src/farmbench/engine/wildlife.ts#wildlifeTreatmentDecision` and `src/farmbench/engine/wildlife.ts#freshWildlifeObservation`.
Changed files: `src/farmbench/engine/agronomy.ts`, `src/farmbench/engine/observe.ts`, `src/farmbench/engine/observe-alerts.ts`, `src/farmbench/engine/systems.ts`.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Source-derived arithmetic can establish an impossibility but cannot prove a dispatcher path succeeds; persona profitability is not claimed without a fixed-seed persona run.

---

_Historical prior-audit text retained below for continuity; the renewed status above is authoritative._

# Findings and fixes — vertebrate-pest-farmer

Current-source re-audit dated 2026-11-29. Fixes and regressions are proposed, not applied or executed. All gaps were re-verified against current source.

## Still open

| ID | Severity | Stage | Grounded finding (source-verified) | Current source / symbol | Proposed fix | Positive regression | Negative regression |
|---|---|---|---|---|---|---|---|
| M-62-1 | Medium | 2, 5 | `recordWildlifeObservation` creates `field.wildlife` (`wildlife.ts:725-745`) and `wildlifeFieldFactor` returns 1 only when the seam is absent (`wildlife.ts:470-472`). Once an agent pays to scout, seeded `wildlifePressure` damage (above `economicThresholdForSpecies`, only on vulnerable days) reduces crop quality/yield even with no control installed. An all-zero observation skips seam creation, but any nonzero sighting activates hidden loss. The tool description now discloses activation, yet a paid information action still changes production and the hidden pressure driving the loss is not exposed. | `wildlife.ts#recordWildlifeObservation#wildlifeFieldFactor#wildlifePressure`; `tools/registry/wildlife.ts#scout_wildlife`; `agronomy.ts#createAgronomySystem` | Gate damage on an installed, efficacious control (leave observation-only fields neutral), or publish an explicit bounded estimated damage derived from the fresh noisy observation and keep the disclosure. Preserve no-seam factor exactly 1. | Scouting without installing a control leaves yield unchanged; installing a targeted control reduces damage from the same seeded pressure. | Fields with no seam stay at factor 1; control efficacy math unchanged. |

Severity tally: Medium 1. Total 1.

## Now fixed / resolved (verified in current source)

- **M-62-2:** `wildlifeTreatmentDecision(control, observedPressure, cropValueCentsPerAcre, observations)` returns a real `treat`/`economicThreshold`/`preventableLossCentsPerAcre`/`netBenefitCentsPerAcre`; `get_wildlife_status` publishes `economicThreshold`, `economicPayback` and `netBenefitCentsPerAcre`, and `install_wildlife_control` accepts `enforcePayback` to refuse below-threshold purchases with `BELOW_ECONOMIC_THRESHOLD`.
- **Stale status pressure:** `freshWildlifeObservation` (`wildlife.ts:490`) backs the status read instead of the latest raw observation.
- **Hidden control catalogue:** `WILDLIFE_CONTROLS` profiles are published in observation and returned by the status read.
