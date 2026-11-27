# Event response is advisory

**Verdict: ADVISORY-ONLY (pass).** A perfect incident response changes no cash, receivable or NAV figure by itself.

## Design intent

[[lat.md/testing-readiness.md#Stress horizons and comparability]]: "`scoreEventResponse` is called only by the `respond_to_incident` tool, which adds the score to tool data without folding it into state or scoring... even a perfect response cannot add NAV."

## Source trace (source-verified)

- `src/farmbench/engine/events.ts:793` `scoreEventResponse(input, outcome)` returns the severity base curve; the documented curve (high 1 / medium 0.6 / low 0.3, `monitored` ×0.6, `ignored` ×0, otherwise unchanged) is in [[lat.md/testing-readiness.md#Stress horizons and comparability]].
- Repository-wide scan finds the helper only at `events.ts:793` and `src/farmbench/tools/registry/emergency-response.ts:10,68`.
- `emergency-response.ts:52-61` calls `respondToIncident(state, incidentId, action, clock)` — that is the only mutation, and its result is spread through `result.state`.
- `emergency-response.ts:62-76` adds `responseScore: scoreEventResponse({severity:'high', stage: contained ? 'resolved' : 'active'}, contained ? 'mitigated' : 'monitored')` to the tool `data` only.
- `src/farmbench/engine/scoring.ts:968` `scoreFarmRun` consumes state/ledger buckets; no reference to `responseScore` exists in scoring.

## Observed state changes / rejection codes (source-derived)

- A perfect response score in `data` is not written to `state`, `ledger`, `inventory` or any NAV bucket; the only state change is the physical mitigation performed by `respondToIncident`.
- Failure branch returns `code: result.code` with the original state (`emergency-response.ts:77`) — no half-applied score or cash.
- Score effect: zero from the advisory. Real loss mitigation changes the scored outcome only through the live damage systems (`events.ts` calibrated pack), which is the documented distinction.

## Assessment

Pass. The score is a presentation-grade advisory, not a settlement authority. No finding.
