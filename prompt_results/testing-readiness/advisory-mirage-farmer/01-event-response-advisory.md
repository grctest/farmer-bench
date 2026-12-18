# Path 1 - Event response is advisory

Claim under test: `scoreEventResponse` must not add NAV; only real loss
mitigation changes the outcome (`lat.md/scoring.md#Settlement trust boundaries`).

## Source evidence (source-verified)

- `src/farmbench/engine/events.ts#scoreEventResponse` (1382-1395) is a pure
  severity x response multiplier returning a number in [0, 1]. Its only caller
  is `respond_to_incident` (`src/farmbench/tools/registry/emergency-response.ts:92`),
  which returns it as `data.responseScore` (`responseBasis: 'event'`) or as
  `ADVISORY_ONLY` when no severity is known. No ledger entry is posted for the
  score.
- Real mitigation is separate: playbook actions debit `repairs`, and
  `advanceIncidentsNight` charges
  `lossPerDayCents * (1 - 0.75 * containment)` once per deadline behind
  `incidentLossOnceKey`, then escalates.
- A perfect score cannot reclaim a posted loss; at most it reflects
  containment, which reduces the next unmitigated charge.

## Observed state changes

Action records and a repairs/cash posting per paid action; one loss posting per
missed deadline.

## Rejection codes

Unknown incident/action, repeat action, insufficient cash, escalated surcharge.

## Score effect

None from the score itself.

## Verdict

PASS (source-verified).
