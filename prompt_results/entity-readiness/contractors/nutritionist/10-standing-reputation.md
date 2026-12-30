# 10. Standing and reputation consequences

## Scope

Verify counterparty standing is persisted state read and updated by the
consultation; the 0.82/0.10 model is applied consistently; the conflict flag is
durable and observable rather than caller-supplied; the `consult.reliability`
stream reflects the recorded outcome; and a second-opinion path exists when the
conflict is disclosed.

## Evidence matrix

| Check | Tool / schema | Handler | Mutation | Persistence / invariant | Observation | Symbol | Evidence |
|---|---|---|---|---|---|---|---|
| Counterparty key | `COUNTERPARTY.nutritionist` | reputation graph | seeded at opening (`Object.values(COUNTERPARTY)`) | `state.reputation.counterparties` | status `nutritionistStanding` | `reputation.ts#COUNTERPARTY` | source-verified |
| Booking +1 | request | `requestConsultation` | `adjustReputation(+1, 'consultation booked')` | bounded 0..100 | status/band | `requestConsultation` | source-verified |
| Reply delta | reply | `advanceConsultationNight` | `+1` actionable, `-1` for `seek_second_opinion` | persisted | status | `advanceConsultationNight` | source-verified |
| Cancel reversal | cancel | `cancelConsultation` | `-1` for nutritionist | persisted | notice | `cancelConsultation` | source-verified |
| Fee multiplier from standing | request | `reputationServiceFeeMultiplier(score)` | fee scales 0.95..1.05 | neutral 50 → 1.0 | `nutritionistStanding.price` | `reputation.ts#reputationServiceFeeMultiplier` | source-verified |
| Band / trusted threshold | status | `reputationBand(score)` | — | — | band via `nutritionistConsultStanding` | `reputation.ts#REPUTATION_TRUSTED_MIN_SCORE` | source-verified |
| Conflict durable | request/reply | from `SPECIALISTS` | — | `assertConsultationState` equality | status `conflictOfInterest`/`conflictNoted` | `consultation.ts#requestConsultation` | source-verified |
| `consult.reliability` stream | reply | `uniform(seed, 'consult.reliability', clock.day, 'reply:'+id, 0)` | confidence/suggestion | — | status confidence | `advanceConsultationNight` | source-verified |
| Second-opinion path | `manage_consultation action=resolve_second_opinion` | `resolveSecondOpinion` | writes `secondOpinion` | validated by `isValidSecondOpinion` | status/alert `secondOpinion` | `resolveSecondOpinion` | source-verified |

## Trace

- **Seeding:** `buildStartingState` calls `createReputationState` with
  `Object.values(COUNTERPARTY)`, so `nutritionist` begins at score 50.
- **Updates:** booking adds `+1`; reply settlement adds `+1` for an actionable
  reply (and `-1` for `seek_second_opinion`, so a conflicted `seek_second_opinion`
  reply nets zero for that consult); cancellation subtracts the booking `+1`.
  Scores are clamped `[0,100]` by `clampScore`.
- **Pricing link:** `requestConsultation` uses
  `reputationServiceFeeMultiplier(getReputationScore(state,
  COUNTERPARTY.nutritionist))` → `1.0` at 50, `0.95` at 100, `1.05` at 0.
  `nutritionistConsultStanding` returns `{score, band, price, terms}` in status.
- **Conflict durability:** the flag is written from the catalog at booking and
  is required by `assertConsultationState` to equal
  `SPECIALISTS[id].conflict`; it is never read from tool arguments.
  `conflictNoted` is a separate durable boolean set at reply time.
- **Stream:** the confidence/suggestion draw is addressed by
  `'consult.reliability'` with day and record id, so it is deterministic per
  seed and day and is not caller-controlled.
- **Second opinion:** `resolveSecondOpinion` may reconcile a second paid consult
  or use the free `extension_bulletin` source with a clearance bar; it records
  `sourceId`, `confidence`, `cleared`, optional `sourceIds`/`reconciled`.
  (After clearing, the suggestion is unchanged — NUTR-01.)

## Notes

- Because the nutritionist is always conflicted, its confident `treat`/`change`
  draws always reduce to `seek_second_opinion` and net zero standing movement;
  only non-conflict-downgraded (`investigate`/`no_action`) replies yield `+1`.
- The fee multiplier is applied but not disclosed in the description
  (NUTR-06).

## Stage outcome

**Standing / reputation: mostly functional (source-verified).** Persisted
standing, bounded deltas, banded readout and the stream are live; the
follow-on action after a cleared second opinion is blocked by NUTR-01.
