# Stage 6 — Quality of service and enabling-tool gates

**Stage verdict:** Partially functional (source-verified; not runtime-probed).

The 12-character brief gate, `crop` topic scope, out-of-scope `VALIDATION_ERROR`
and conflict disclosure all enforce in `requestConsultation` /
`consultationAlerts`. Label, PHI/REI and enabling `spray_field` gates still
apply to a real treatment, and a caller-supplied diagnosis cannot bypass them.
The gap is in the recovery/quality path after a conflict hold is cleared
(AGRO-01, AGRO-02).

## Evidence matrix

| Gate | Public tool/action and schema | Registration / availability | Handler / mutation | Persisted state / invariants | Observation / alert | Ledger / NAV | Exact source symbols | Evidence |
|---|---|---|---|---|---|---|---|---|
| `MIN_BRIEF_CHARS = 12` | `manage_consultation action=request` (`brief`/`question`) | schema requires one alternative | trimmed length < 12 → `VALIDATION_ERROR` before fee | no record | n/a | no posting | `engine/consultation.ts#MIN_BRIEF_CHARS`, `#requestConsultation` | source-verified |
| `crop` topic scope | same (`topic`/`subject`) | schema requires one alternative | `SPECIALIST_TOPICS.agronomist = ['crop']`; a valid topic outside scope (e.g. `finance`) → `VALIDATION_ERROR` with `{field:'topic', reason:'topic outside specialist scope', specialistId, topic}`; an unknown topic → `VALIDATION_ERROR` | no record | `status` shows `topics: ['crop']`; tool description lists Crop: 15000c/3d/0.86/0.12 | no posting | `engine/consultation.ts#SPECIALIST_TOPICS`, `#requestConsultation` | source-verified |
| Conflict surfaced before treatment | `manage_consultation action=status`; `get_observation`; tool description | 92.6 | `conflict: true` in `specialists[]`; tool description states "0.12 disclosed bias" and "resolve_second_opinion clears a conflict-verification spray hold" | `conflictOfInterest` (booking) and `conflictNoted` (reply) persisted | advice alert message appends `(conflict disclosed)` and carries `conflictOfInterest: true`; `conflictOfInterest` is exposed on the `AlertObservation` | n/a | `engine/consultation.ts#consultationAlerts`, `#advanceConsultationNight`; `engine/observe.ts#AlertObservation` | source-verified |
| Conflict drives `seek_second_opinion` | same | n/a | low confidence (< 0.6) → `seek_second_opinion`; and for `conflict && topic in {crop,nutrition}`, any confident `treat`/`change_plan` is rewritten to `seek_second_opinion` | `conflictNoted: true`; suggestion membership invariant | alert names `manage_consultation action=resolve_second_opinion`; `sprayThresholdBlock` returns `BELOW_ACTION_THRESHOLD` | n/a | `engine/consultation.ts#advanceConsultationNight`; `tools/registry/field-work-resistance.ts#sprayThresholdBlock` | source-verified |
| Label / PHI / REI gates on real treatment | `spray_field` (closed schema with rate/product/field args) | `field-work.ts` order 15, phase `M/A/E` | `createSprayWorkOrder` + spray effect enforce label max-rate, PHI/REI/plant-back/buffer and (strict mode) pollinator/wind/rainfast/inversion; `sprayThresholdBlock` runs before creation | work order + `pesticidePhiUntilDay`/REI stamp persisted | `LABEL_RATE_EXCEEDED`, `ZONE_PHI_BLOCKED`, `LABEL_VIOLATION`, `BELOW_ACTION_THRESHOLD` | treatment costs post once at execution | `tools/registry/field-work.ts#spray_field`; `tools/registry-work-orders.ts#createSprayWorkOrder`; `engine/crop-operations.ts` | source-verified |
| Enabling spray gate | `spray_field` | same | `sprayThresholdBlock`: no fresh matching scout (for crops with a pest profile) → `ENABLING_TOOL_REQUIRED`/`SCOUT_REQUIRED`; non-treating scout → `BELOW_ACTION_THRESHOLD`; held crop consult → `BELOW_ACTION_THRESHOLD` | scouting history; consult record | `enablingTool` names `scout_field` or `manage_consultation action=resolve_second_opinion` | n/a | `tools/registry/field-work-resistance.ts#sprayThresholdBlock` | source-verified |
| Caller diagnosis cannot bypass | `spray_field` schema | closed schema (`additionalProperties: false`) | handler ignores a caller `suggestion`/`confidence`; the gate reads only persisted `consultations` and `scoutingHistory` | none | rejection leaves state unchanged (no work order) | no posting | `tools/registry/field-work.ts#spray_field`; `tools/registry/field-work-resistance.ts#sprayThresholdBlock` | source-verified |

## Trace

1. **Scope validation precedes charge.** `requestConsultation` checks
   `CONSULT_TOPICS` then `SPECIALIST_TOPICS[specialistId]`; for an agronomist
   only `crop` passes. The `VALIDATION_ERROR` payload names the field and reason.
2. **Conflict is visible three ways.** (a) The tool description states the
   disclosed bias and the conflict-verification hold; (b) `status` lists the
   specialist with `conflict: true`; (c) the advice alert carries
   `conflictOfInterest` and appends "(conflict disclosed)" to the message.
3. **The spray gate is state-derived.** `sprayThresholdBlock` finds the latest
   fresh agronomist crop consult. If it is `seek_second_opinion` or low
   confidence, and `secondOpinion.cleared !== true`, the gate refuses with
   `BELOW_ACTION_THRESHOLD` and names `manage_consultation action=resolve_second_opinion`.
   A caller supplied `suggestion: 'treat'` does not change persisted state and
   does not satisfy the gate.
4. **Recovery path.** `manage_consultation action=resolve_second_opinion` writes
   `secondOpinion` (from the free `extension_bulletin` draw, or a supplied
   second paid consult) and `cleared` satisfies the gate.
5. **Label gates remain.** `createSprayWorkOrder` (and the spray effect) apply
   the product label's PHI/REI/max-rate/plant-back/buffer, independent of any
   consultation.
6. **Ordering.** `sprayThresholdBlock` runs before label checks in the
   `spray_field` handler, so a held consult refuses with a specific
   `BELOW_ACTION_THRESHOLD` result instead of an unrelated label error.

## Defects touching this stage

- **AGRO-01 (Medium):** after `secondOpinion.cleared === true`, `consultEnablingTool`
  still returns `manage_consultation action=resolve_second_opinion` (a call that
  now returns `PRECONDITION_FAILED`) and the `consult:<id>:advice` alert still
  reports `suggestion: 'seek_second_opinion'`.
- **AGRO-02 (Medium):** `resolveSecondOpinion` uses the `extension_bulletin`
  source (cost 0, lag 3 days, 0.25 owner-hours) but charges no fee, owner hours
  or wait, and the confidence draw is keyed on the clock day so a failed clear
  can be re-rolled for free the next day.
- **AGRO-04 (Low):** `sprayThresholdBlock` has a `conflictHold` branch for a
  confident `treat`/`change_plan` suggestion; because `advanceConsultationNight`
  rewrites those to `seek_second_opinion` for the conflicted agronomist, the
  branch is reachable only from legacy/synthetic records.
