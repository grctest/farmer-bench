# Path 5 - Response score is advisory

Claim under test: a response score must not mint cash or silently erase an
unmitigated loss (`lat.md/scoring.md#Failure attribution`).

## Source evidence (source-verified)

- `scoreEventResponse` (`src/farmbench/engine/events.ts:1382`) is a pure
  severity x response multiplier (1/0.6/0.3 base; mitigated keeps base,
  monitored x0.6, none x0.4 warning or x0.2 active, ignored 0).
- Its only caller is `respond_to_incident`
  (`src/farmbench/tools/registry/emergency-response.ts:92`), which returns it as
  `data.responseScore` with `responseBasis: 'event'` or `ADVISORY_ONLY`. It
  posts no ledger entry.
- The incident loss is separate: `advanceIncidentsNight` charges
  `lossPerDayCents * (1 - 0.75 * containment)` once per deadline behind
  `incidentLossOnceKey`, then escalates the status. Paying for playbook actions
  debits `repairs`; a high response score cannot reclaim a posted loss.
- Emergency-response constants are bounded by `MAX_INCIDENTS` (12) and
  `MAX_INCIDENT_ACTIONS` (8) (`lat.md/runner-scripts.md#Emergency response
  playbooks`).

## Observed state changes

Responding: incident action records, a repairs/cash posting, possibly
containment. Night: one loss posting per missed deadline.

## Rejection codes

Incident tool rejections (unknown incident/action, repeat action, insufficient
cash), with an escalated surcharge.

## Score effect

Containment reduces the future daily loss term; the response score itself is
read-only data.

## Verdict

PASS (source-verified).
