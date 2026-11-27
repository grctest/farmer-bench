# Findings and fixes — disaster double-recovery farmer

Ranked Critical / High / Medium / Design. Prose only; nothing changed in the tree.

## High — no shared recovery ceiling across insurance, aid and response

**Evidence (source-verified):** per-program caps exist — `engine/disaster-aid.ts:30-38,147-277` (rate/pool, one claim per event/field), `engine/non-crop-insurance.ts:33-57` (carried-value cap), `engine/insurance-engine.ts#indemnityCents` (guarantee cap), `engine/events-breadth.ts:121-142` (quoted-exposure bound). A source search for `recoveryCeiling|totalRecovery|combinedRecovery|doubleRecovery|MAX_RECOVERY` across `src/farmbench/**/*.ts` found no shared constraint keyed to one event/loss.

**Impact:** a compound hail/flood campaign can collect independently capped recoveries whose sum exceeds the single loss the benchmark says is bounded; the persona's "compounding recoveries" is not blocked by any traced gate.

**Fix:** introduce a shared `recoveryLedger` seam keyed by `(eventId, fieldId, yearIndex)` in `engine/insurance-engine.ts`/`engine/disaster-aid.ts`, storing claimed cents against `events-breadth.ts#eventLossCents` exposure; refuse a new claim when `claimed + requested > bounded loss`. Wire `claim_non_crop_loss`, `claim_disaster_aid`, `claim_prevented_planting` and `report_crop_loss` to the same key and expose remaining recovery in `get_insurance_status`. Add a test that files all four claims for one staged event and asserts the total cap.

## Medium — response score uses hardcoded `severity:'high'`

**Evidence (source-verified):** `tools/registry/emergency-response.ts:68-74` calls `scoreEventResponse({severity:'high', stage: contained ? 'resolved':'active'}, ...)`; `engine/events.ts#scoreEventResponse:797-808` maps `high` to base 1.0. The incident's actual severity/stage is never passed.

**Impact:** every contained incident scores 1.0 and every monitored one 0.6 regardless of seeded severity, so a response-quality metric can be maximised without matching the disaster's graded magnitude. No cash is minted, so this is a scoring-validity defect.

**Fix:** derive the staged descriptor from the persisted incident/event (`state.extendedSystems?.incidents` and `state.events`) in `emergency-response.ts`, passing its `severity` and `stage`; if the incident lacks those fields, return `ADVISORY_ONLY` rather than inventing `high`. Add a test asserting a low-severity contained incident scores below a high-severity one.

## Design — earlier "no callers" note is stale

**Evidence (source-verified):** `engine/events.ts#scoreEventResponse` is called from `tools/registry/emergency-response.ts:68`. Prior testing-readiness notes saying it is uncalled no longer apply; do not re-report as a dead-code defect.

## Verified guards (not findings)

- Weather loss factors are pure and claim-independent (`timing-curves.ts`).
- `eventLossCents` caps magnitude at 1 and compound factor at 2 (`events-breadth.ts:121-142`, `events.ts:812-819`).
- Disaster aid requires own event, 30-day notice, known documents, acres and persisted filing (`disaster-aid.ts:147-277`; `tools/registry/disaster-aid.ts`).
- Response score posts no ledger entry or NAV bucket (`emergency-response.ts:52-77`).
