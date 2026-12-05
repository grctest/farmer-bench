# 61.1 Orientation
Agent must discover pest guilds, pressure, active releases, persistence remaining, next tool from public reads.

| tool/schema | registration | handler | mutation | Night caller | state | observation | ledger/NAV | file:symbol | evidence | gate |
|---|---|---|---|---|---|---|---|---|---|---|
| `get_observation` (catalogues.beneficials), `scout_field`→beneficialReleases, `get_field_status` | observe `*`; field_work scout | `buildObservation`; scout handler in field-work.ts:707-899 | read-only (scout appends history, no fee in that path) | n/a | `field.beneficials[]` | profiles + active view w/ targets, daysRemaining, suppression, enablingTool | none | `observe.ts:317`, `observe-alerts.ts:3016`, `beneficials.ts#activeBeneficialReleaseView` | source-verified | Partial |

Trace: TOOL_REGISTRY (`registry.ts#TOOL_REGISTRY`) → providerVisible (non-placeholder) → `scout_field` handler calls `fieldPestQuality(..., beneficialFieldFactor(field,clock,profile?.id), ...)` at field-work.ts:719 and publishes `activeBeneficialReleaseView` at :899. `buildObservation` publishes static catalogue (id/targets/efficacy/cost/persistence, enablingTool) at observe.ts:318-325 and per-field active releases at observe-alerts.ts:3016.
Defects: (a) scout suppression uses single profile's guild; when profile undefined it falls back to `beneficialFieldFactor(field,clock,undefined)` = strongest efficacy of *any* active release regardless of crop relevance (beneficials.ts:268-288) — can advertise a win for a non-target guild. (b) Pest pressure itself is noisy scout components (field-work.ts:784-807, ±12%×noise) — discoverable, not hidden constant. (c) Greenhouse counter (`greenhouseClimate.beneficialReleases`) is shown as a bare number (greenhouse.ts:204, observe-views.ts:2300) with no expiry — see L-61-2.
Verdict: **Partial** — discoverable, but scout-path factor can misstate target suppression.
