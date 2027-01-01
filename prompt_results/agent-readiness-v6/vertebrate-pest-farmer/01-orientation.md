# 01 Orientation

## Scope

Can the agent see whether a field carries the vertebrate model, what the latest (noisy) pressure reading and its age are, which controls are installed with what remaining efficacy, and the next enabling tool — from public reads rather than hidden state?

## Stage verdict

**Partially functional (source-verified)** — the catalogue, the per-field observation block and `get_wildlife_status` all publish discovery data, and a stale sighting nulls pressure. Two gaps: `get_field_status` publishes nothing about wildlife, and an unprotected scouted field's hidden damage is only visible as an aggregate `fieldDamageFactor` (M-62-1 / VP-62-2). Runtime observation was not re-probed.

## Gate summary

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | `get_wildlife_status` (order 91.3, domain `field_work`, phase `*`, `readOnly: true`, no `available` predicate); top-level `wildlife` catalogue in `get_observation`; per-field `wildlifeObservation` block. |
| Reachable | Pass | Unconditional at opening state, any phase; no cash/inventory prerequisite for the reads. |
| Executed | Pass (read path) | Read handler projects the same `wildlifeObservation` / `controlEfficacy` / `wildlifeFieldFactor` authorities that settlement uses. |
| Effective | Pass with friction | Aggregate field damage factor, per-control decay, per-species thresholds, windows and remaining suppression are all published; hidden pressure is not (M-62-1). |
| Observable and recoverable | Pass with friction | Stale >30 days → `pressure: null` and `stale: true`; `get_field_status` omits wildlife entirely. |
| Settled and durable | N/A (read stage) | No mutation. |
| Repeatable and economical | N/A (read stage) | — |

## Evidence matrix

| Element | Public tool / action & schema | Registration / availability predicate | Handler | Engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Static control catalogue | `get_observation` (observe domain) | observe entry; every phase | `buildObservation` → top-level `wildlife.controls[]` | none (derived from `WILDLIFE_CONTROLS`) | none (read) | none | `controls[]` with `id`, `name`, `targetIds`, `costCentsPerAcre`, `efficacy`, `persistenceDays`, `habituationPerDay`; `maxControlsPerField: 4`; `maxDamageShare: 0.18`; `cropValueCentsPerAcre: 100000`; `enablingTool: 'install_wildlife_control'` | none | `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/wildlife.ts#WILDLIFE_CONTROLS` | source-verified |
| Static species catalogue | `get_observation` | observe | `buildObservation` → `wildlife.species[]` | none | none | none | `id`, `name`, `crops[]`, `peakDay`, `spreadDays`, `vulnerableFromDay`, `vulnerableToDay`, `damagePerAnimalDay`, `economicThreshold`, `flockPhase` | none | `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/wildlife.ts#wildlifeFlockPhase`, `src/farmbench/engine/wildlife.ts#economicThresholdForSpecies` | source-verified |
| Per-field pressure and freshness | `get_observation` (field slice) | observe; only present when `field.wildlife !== undefined` | `buildObservation` → `fieldDecisionProjection` | none | none | reads `field.wildlife.observations` via `observedWildlifePressureStatus` / `freshWildlifeObservation` | `wildlifeObservation: { pressure (null when stale/never), observationAgeDays, confidencePct, stale, species[], controls[], fieldFactor, basis: 'advisory-projection', settlementInput: false, enablingTool: 'get_wildlife_status' }` | none | `src/farmbench/engine/observe-alerts.ts` (`fieldDecisionProjection`), `src/farmbench/engine/wildlife.ts#observedWildlifePressureStatus` | source-verified |
| Direct status read | `get_wildlife_status` — provider schema `{days, field_id, fromDay, limit, mode, toDay, yearIndex, zone_id}`, `additionalProperties: false`, no `required`; dispatch schema also admits `fieldId` and other common aliases | `wildlifeToolEntries` order 91.3, `field_work`, phase `*`, readOnly; unconditional `available` | `wildlifeToolEntries` handler | none | none | none | `fieldId`, `observedPressure`, `observationAgeDays`, `staleObservation`, `lastObservation`, `seamActive`, `fieldDamageFactor`, `activationNotice`, `recommendations[]`, `controls[]` (with per-control `economicThreshold`, `economicPayback`, `netBenefitCentsPerAcre`, `preventableLossCents`, `netBenefitCents`) | none | `src/farmbench/tools/registry/wildlife.ts#wildlifeToolEntries`, `src/farmbench/engine/wildlife.ts#wildlifeFieldFactor`, `src/farmbench/engine/wildlife.ts#wildlifeTreatmentDecision` | source-verified |
| Field status read | `get_field_status` (observability) | observability entry; every phase | `getFieldStatus` | none | none | none | **no wildlife fields** — the field payload has no `wildlifeObservation`/seam indicator | none | `src/farmbench/tools/registry/observability.ts#getFieldStatus` | source-verified |
| Threshold arithmetic in catalogue | `get_observation` / `get_wildlife_status` | as above | `economicThresholdForSpecies` | none | none | none | for each species the cheapest targeting control is priced: `cost / (100000 × min(0.18, damagePerAnimalDay × exposureDays) × efficacy)` | none | `src/farmbench/engine/wildlife.ts#economicThresholdForSpecies`, `src/farmbench/engine/pests.ts#economicThresholdPressure` | source-verified (derived) |

## Trace

1. `TOOL_REGISTRY` spreads `wildlifeToolEntries` once (`src/farmbench/tools/registry.ts`); all three names appear exactly once in the assembled registry and in `providerVisibleTools`.
2. `get_wildlife_status` is phase `*`, readOnly, and has no `available` predicate, so it is reachable before any field is planted or scouted. With no seam it reports `seamActive: false`, `observedPressure: null`, `lastObservation: null`, `fieldDamageFactor: 1` and no recommendations.
3. With a seam but a sighting older than 30 days, `observedWildlifePressureStatus` returns `pressure: null`, `stale: true`, `confidencePct: 0`. `freshWildlifeObservation` returns `undefined`.
4. The field observation block (`observe-alerts.ts`, around the `wildlifeObservation` projection) is only appended when `field.wildlife !== undefined`, so an unscouted field looks like a field with no wildlife model rather than an undiscovered one. The top-level catalogue is always published, so discovery of ids/costs still works.
5. Gap: `get_field_status` returns no wildlife projection; an agent using only that read cannot see controls or pressure.
6. Gap (M-62-1): once a seam exists, `wildlifeFieldFactor` derives damage from hidden `wildlifePressure` even when the observation is stale, and the status read publishes only the aggregate `fieldDamageFactor` / suppressed `observedPressure`, not the per-species hidden draw that sets the loss.
7. Gap (VP-62-2): when the sighting is stale, `get_wildlife_status` builds `recommendations` from `wildlifePressure(seed, clock, field)` (hidden) rather than returning nothing, so `treat` / `netBenefitCents` reflect hidden truth.

## Findings linked

- M-62-1 (Medium): hidden seeded pressure drives damage after scouting with no control.
- VP-62-2 (Medium): stale status leaks hidden pressure through recommendations.

## Status

- Evidence class: `source-verified`; no runtime probe.
- Outcome: orientation works; two disclosures are weaker than the contract claims.

## Implementation update (2026-12-31)

M-62-1 and VP-62-2 are implemented and verified. `get_wildlife_status` reports the settled `fieldDamageFactor` and a per-species `damageBreakdown` / `damageShare` (via `wildlifeDamageBreakdown`) whenever the wildlife seam exists, so the loss is attributable without exposing the raw hidden draw; stale sightings still report null `observedPressure` and omit `recommendations` with a `scout_wildlife` hint. The field observation (`fieldDecisionProjection`) publishes the same `fieldFactor` / `damageShare` / `damageBreakdown`. Regression: `bun test tests/unit/agent-readiness-v6-vertebrate-pest-farmer.test.ts -t "M-62-1"` and `-t "VP-62-2"` pass.
