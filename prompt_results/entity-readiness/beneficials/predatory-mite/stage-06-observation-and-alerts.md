# Stage 6 — Observation and alerts (`predatory_mite` re-run)

**Stage verdict:** Partially functional — observation view discloses releases; `scout_field` does not.

**Persona / evidence record.** Fixed seed `rerun-b013-fixed-seed` (recorded only; no public-dispatcher probe, `bun test`, full check chain or live model provider), ruleset `standard` (`catalog/data/run-modes/modes.json`), opening scenario `standard` (`engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`), horizon 365 days (yearIndex 0, days 1–365). Source-first; prior reports used only for finding-ID continuity.

**source-verified** = current `src/`/`lat.md/` direct read; **committed-artifact** = shipped catalog/register/report row as dated evidence only; **runtime-probed** = executed fixed-seed dispatcher probe (none in this re-run); **historical** = superseded prior claim.

## Complete trace (tool → handler → engine → settlement)

| Gate | Current reality | Evidence class |
|---|---|---|
| Exposed | `buildObservation` and the field decision projection are public read surfaces. | source-verified |
| Reachable | Phase `*` read tools; no state prerequisites. | source-verified |
| Executed | `fieldDecisionProjection` calls `activeBeneficialReleaseView(field, clock)` (`observe-alerts.ts:2079`). | source-verified |
| Effective | View discloses id, beneficialId, targetPestIds, daysRemaining, suppression and `enablingTool: release_beneficials` (`beneficials.ts:235-264`). | source-verified |
| Observable | Catalogue discloses static profiles (`observe.ts:299-308`), including price basis and targets. | source-verified |
| Settled | Read-only; no ledger/NAV effect. | source-verified |
| Repeatable | Expired rows are filtered from the view by the same predicate settlement uses. | source-verified |

## Evidence matrix

| Claim | Source symbol | Class | Status |
|---|---|---|---|
| Active releases disclosed in observation | `observe-alerts.ts:2076-2079; observe.ts:2906-2912` | source-verified | Reproduces |
| Targets/days/suppression/next tool | `beneficials.ts:235-264` | source-verified | Reproduces |
| scout_field discloses releases | `field-work.ts:648-693` | source-verified | Not reproduced (BEN-04) |
| Provenance/floor visible | `beneficials.ts:66,221-229; observe.ts:299-308` | source-verified | Not reproduced (BEN-03, BEN-07) |

## Analysis

A hidden release would be material agent friction; the daily observation view avoids it, but a agent using only `scout_field` sees suppression in `pestQuality` without any release explanation. The next enabling tool is disclosed as `release_beneficials`.

## Findings carried by this stage

BEN-03, BEN-04, BEN-07
