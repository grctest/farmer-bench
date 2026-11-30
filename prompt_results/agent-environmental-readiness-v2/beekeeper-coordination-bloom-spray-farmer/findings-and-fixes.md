# Findings and fixes — beekeeper-coordination-bloom-spray farmer (renewed analysis, 2026-11-30 current-source trace)

Severity-ranked against current `src/`. Evidence is `[source-verified]` by direct read, `[runtime-probed]` by read-only probe, and `[committed-artifact]` for declared lenses. A finding stays open only if it still reproduces; closed items are moved to `## Resolved since the prior audit`.

**Verdict:** The profitable coordination lens, persisted notice with real damage suppression and live colony passing are resolved. Four findings remain (2 medium, 2 low): adjacency is a label, the bee-hazard yield factor is a flat boolean, and notice protection is field-wide.

## Open findings (4)

| ID | Severity | Finding | Evidence | Location |
|---|---|---|---|---|
| F36-02 | MEDIUM | Hive adjacency is a placement/siteKind label, not measured geometry | `[source-verified]` | `engine/bees.ts`; `engine/apiary-quality.ts#driftExposureForPlacement:740-747` |
| F36-03 | MEDIUM | Bee-hazard yield factor is a boolean, not a colony dose | `[runtime-probed]` + `[source-verified]` | `engine/crop-quality.ts#beeHazardYieldFactor:1754`; `engine/crop-completion-harvest.ts` |
| F36-04 | LOW | Notice prerequisite undiscoverable without a registered sprayer | `[source-verified]` | `engine/sprayer-hygiene.ts` |
| F36-05 | LOW | Field-level notice protects all hives equally | `[source-verified]` | `engine/sprayer-hygiene.ts`; `engine/bees.ts` |

### F36-02 — MEDIUM — Adjacency label, not geometry

The drift roll runs only when `placement === 'spray_adjacent'` or the siting code is the sprayer route, even though `driftDepositionFactor` geometry is computed and `driftExposureForPlacement` returns 0 for every other placement. A `near_bloom` hive physically beside a sprayed blooming field takes no roll.
**Fix:** derive `driftExposureFactor` from `driftDepositionFactor` for all placements and gate the roll on it.
**Regression scenarios:** positive — a near-bloom hive downwind of a sprayed field takes a dose-based roll; negative — only the `spray_adjacent` label takes any roll.

### F36-03 — MEDIUM — Boolean bee-hazard factor

`beeHazardYieldFactor({sprayedAtBloom, coloniesForaging})` returns a flat 0.88; probe 1 colony = 100 colonies. Live colony state is passed but only as a boolean.
**Fix:** pass `effectiveHives` (count/health-weighted) and interpolate the factor by dose.
**Regression scenarios:** positive — 100 foraging colonies cause a larger yield hit than 1; negative — both return 0.88.

### F36-04 — LOW — Notice prerequisite

`notifyPollinators` returns `NOT_FOUND` with no enabling hint when the sprayer-hygiene seam is absent.
**Fix:** emit `enablingTool: 'manage_sprayer action=register'` or auto-register.
**Regression scenarios:** positive — the error names the registration tool; negative — the agent gets a dead end.

### F36-05 — LOW — Over-broad notice protection

`pollinatorNoticeActive` keys by `fieldId`; every hive targeting the field gets full protection regardless of actual exposure.
**Fix:** grade protection by the same drift-exposure geometry.
**Regression scenarios:** positive — only downwind/nearby colonies get full protection; negative — all hives on the field are fully shielded.

## Resolved since the prior audit

| Prior item | Current status | Closing current symbol |
|---|---|---|
| No profitable coordination season | RESOLVED `[committed-artifact]` | `lotLens('beekeeper-coordination-bloom-spray-farmer', …)` at `lifecycle-drivers-environmental.ts:883` |
| Notice-only no-op | RESOLVED `[source-verified]` + `[runtime-probed]` | `notifyPollinators` persists a notice (`sprayer-hygiene.ts`); `pollinatorNoticeActive` suppresses drift health loss, fallout standing hit and 25% fee dock (`bees.ts`) |
| Placeholder colonies in hazard factor | RESOLVED `[source-verified]` | live `state.apiary` entries passed at `crop-completion-harvest.ts` (boolean refinement retained as F36-03) |

## Evidence chain (no fix needed)

`pollinatorAllowed`/`driftOffTarget` enforced in `application-constraints.ts`; `spray_adjacent` health/nectar/value damage live; `beekeeperFallout` docks standing and fee; complaints to the beekeeper neighbour are live. No live provider or full suite was run.
