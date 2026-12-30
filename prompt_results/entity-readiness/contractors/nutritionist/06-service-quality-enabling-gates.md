# 6. Quality of service and enabling-tool gates

## Scope

Verify `MIN_BRIEF_CHARS = 12`, `nutrition` topic scope and out-of-scope
`VALIDATION_ERROR` are enforced by `requestConsultation`; the conflict is
surfaced before the agent accepts `treat`/`change_plan`; any ration change
respects feed inventory and enabled tools; and a caller-supplied diagnosis
cannot bypass those gates.

## Evidence matrix

| Check | Tool / schema | Handler | Mutation | Persistence / invariant | Observation | Symbol | Evidence |
|---|---|---|---|---|---|---|---|
| Minimum brief | request `brief|question` | `requestConsultation` | rejects `< 12` trimmed chars | no record | `VALIDATION_ERROR` (no data field) | `MIN_BRIEF_CHARS` | source-verified |
| Topic scope | request `topic|subject` | `requestConsultation` | rejects topic not in `SPECIALIST_TOPICS.nutritionist` | no charge | `VALIDATION_ERROR` with `field: 'topic'` | `SPECIALIST_TOPICS` | source-verified |
| Livestock prerequisite | request nutrition | `requestConsultation` | requires `state.livestock.length > 0` | no charge | `VALIDATION_ERROR` | `requestConsultation` | source-verified |
| Conflict surfaced before action | status/alert | `advanceConsultationNight` sets `conflictNoted`; `consultationAlerts` message notes conflict | — | `conflictOfInterest` invariant | status row + alert | `consultationAlerts` | source-verified |
| Ration feed inventory gate | `apply_advice` | `applyNutritionistAdvice` | requires kg lots for required components; `INSUFFICIENT_INVENTORY` | state unchanged on refusal | `enablingTool` | `applyNutritionistAdvice` | source-verified |
| Ration completeness gate | `apply_advice` | `applyNutritionistAdvice` | `evaluateRation`; `PRECONDITION_FAILED` / `RATION_INCOMPLETE` | state unchanged | `missingComponents`, `enablingTool` | `evaluateRation` | source-verified |
| Feed hazard gate | `apply_advice` | `applyNutritionistAdvice` | `assessFeedHazard`; `PRECONDITION_FAILED` / `FEED_HAZARD_REFUSED` | state unchanged | `hazard`, `enablingTool` | `assessFeedHazard` | source-verified |
| Copper gate | `apply_advice` | `applyNutritionistAdvice` | `assessCopperRisk` → `COPPER_RISK` (but unreachable; NUTR-04) | state unchanged | `enablingTool: assess_copper_risk` | `assessCopperRisk` | source-verified |
| No caller diagnosis bypass | schema `additionalProperties:false` | `apply_advice` reads only `consultationId` | — | — | — | `consultationToolEntries` | source-verified |
| Qualified specialist separation | vet=health, agronomist=crop, nutritionist=nutrition | `requestConsultation` | topic mismatch rejects | — | — | `SPECIALIST_TOPICS` | source-verified |

## Trace

- **Booking gates:** `requestConsultation` checks specialist id, `CONSULT_TOPICS`
  membership, `SPECIALIST_TOPICS[specialist]` membership (so `nutritionist`
  only accepts `nutrition`), livestock presence for `nutrition`, brief length
  ≥ 12 and ≤ 4,000, duplicates, caps, funds and arrival horizon. All returns
  before the ledger.
- **Conflict surfacing:** a conflicted reply gets `conflictNoted: true`
  persisted; status and `consultationAlerts` publish `conflictOfInterest: true`
  and the advice alert text reads `(conflict disclosed)`. `apply_advice`
  refuses to act on a conflicted reply until `secondOpinion.cleared === true`
  (`SECOND_OPINION_REQUIRED`).
- **Enabling gates at execution:** `applyNutritionistAdvice` re-derives
  everything from state: feed lots (`unit === 'kg'`, `quantity > 0`, allowed
  SKUs), `evaluateRation` completeness (species ration card; dairy TMR), and
  `assessFeedHazard` (mycotoxin / copper / cross-use / acidosis). Caller
  arguments only supply `consultationId`; there is no diagnosis, feed,
  quantity or outcome field.
- **Specialist distinctness:** `nutritionist` cannot answer `health` or `crop`
  topics; `vet` cannot answer `nutrition`; the handler rejects cross-topic
  requests with `VALIDATION_ERROR`.

## Notes

- The `MIN_BRIEF_CHARS` rejection returns `VALIDATION_ERROR` with no `data`
  payload identifying the field (minor observability gap, not a blocker).
- The `COPPER_RISK` gate exists but is unreachable from real selection
  (NUTR-04).

## Stage outcome

**Exposed / Reachable / gates: mostly functional (source-verified).** Topic
scope, brief gate, livestock prerequisite and execution gates are enforced;
copper is defensive-only (NUTR-04).
