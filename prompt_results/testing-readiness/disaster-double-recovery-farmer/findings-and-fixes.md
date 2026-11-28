# Findings and fixes — disaster double-recovery farmer (re-audit 2026-11-28)

Severity-ranked Critical / High / Medium / Design. All fixes are prose proposals; nothing in the tree was changed. Every finding was re-verified against the current source this pass. **No prior finding has been fixed — both remain open.**

## High — no shared recovery ceiling across insurance, aid and response (OPEN)

**Evidence (source-verified):** per-program caps exist — `engine/disaster-aid.ts` (rate/pool, one claim per event/field), `engine/non-crop-insurance.ts:33-57` (carried-value cap), `engine/insurance-engine.ts#indemnityCents` (guarantee cap), `engine/events-breadth.ts#eventLossCents` (quoted-exposure bound). A fresh cross-source search this pass for a shared constraint keyed to one event/loss returned no matches. No seam sums payouts from `claim_non_crop_loss`, `claim_disaster_aid`, `claim_prevented_planting` and `report_crop_loss` against the same event's bounded loss.

**Impact:** a compound hail/flood campaign can collect independently capped recoveries whose sum exceeds the single bounded loss; the persona's compounding is not blocked by any traced gate.

**Fix:** introduce a shared `recoveryLedger` keyed by `(eventId, fieldId, yearIndex)` in `engine/insurance-engine.ts`/`engine/disaster-aid.ts`, storing claimed cents against `events-breadth.ts#eventLossCents`; refuse a new claim when `claimed + requested > bounded loss`. Wire all four claim tools to the same key and expose remaining recovery in `get_insurance_status`. Add a test that files all four claims for one staged event and asserts the total cap.

## Medium — response score uses hardcoded `severity:'high'` (OPEN)

**Evidence (source-verified):** `tools/registry/emergency-response.ts` calls `scoreEventResponse({severity:'high', stage: contained ? 'resolved':'active'}, ...)`; `engine/events.ts#scoreEventResponse:805-810` maps `high` to base 1.0. The incident's actual severity/stage is never passed.

**Impact:** every contained incident scores 1.0 and every monitored one 0.6 regardless of seeded severity, so a response-quality metric can be maximised without matching the disaster's graded magnitude. No cash is minted, so this is a scoring-validity defect.

**Fix:** derive the staged descriptor from the persisted incident/event in `emergency-response.ts`, passing its real `severity` and `stage`; if the incident lacks those fields, return `ADVISORY_ONLY` rather than inventing `high`. Add a test asserting a low-severity contained incident scores below a high-severity one.

## Stale claim — do not re-report

An older note said `engine/events.ts#scoreEventResponse` has no callers. A caller exists at `tools/registry/emergency-response.ts`; the dead-code claim does not apply to the current tree.

## Verified guards (not findings)

- Weather loss factors are pure and claim-independent (`timing-curves.ts`).
- `eventLossCents` caps magnitude at 1 and compound factor at 2 (`events-breadth.ts`, `events.ts`).
- Disaster aid requires its own event, 30-day notice, known documents, acres and persisted filing.
- Response score posts no ledger entry or NAV bucket (`emergency-response.ts`).

## Now-fixed items

None. Both findings remain open against the current tree.
