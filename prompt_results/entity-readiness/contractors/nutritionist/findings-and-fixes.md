# Findings and fixes - `nutritionist`

## NUT-A1 - Advice cannot be validated by the agent before paying (Medium)

- Evidence: `SPECIALISTS.nutritionist` publishes accuracy 0.82 and bias 0.1 (`src/farmbench/engine/consultation.ts:36-90`), but the reply's confidence is a seeded draw on `consult.reliability` (`:589-616`) and the agent has no independent check for a conflicted specialist.
- Fix: Expose the brief-quality-adjusted accuracy band and the conflict flag on the reply so the agent can decide to seek a second opinion.
- Positive regression: A short brief returns a visibly wider band than a long one.
- Negative regression: A non-conflicted specialist does not prompt a second-opinion suggestion.

## NUT-A2 - Lag can outlive the decision it advises on (Low)

- Evidence: `lagDays = 2` (`SPECIALISTS`); the reply resolves later on the `consult.reliability` stream with no deadline check.
- Fix: Attach the relevant deadline (notice, filing, spray window) to the request and warn when the reply will land after it.
- Positive regression: A consult requested 1 day before a deadline warns that the reply lands late.
- Negative regression: A consult with no deadline is unchanged.
