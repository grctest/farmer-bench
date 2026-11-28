# Stage 5 — Nightly losses (seasonal predation)

## Intent

`lat.md/livestock.md` intends nightly predation plus disease mortality to settle by calendar day with real head loss.

## Verified implementation

- `predation.ts:595-714` settles kill/injury events with movement records, using `PREDATOR_PROFILES` kill/injury probabilities (`:628-645`). `source-verified`.
- `predationIntroductionMultiplier` feeds disease mortality in the tick (`livestock-tick.ts:906`). `source-verified`.
- Lost head/value are written through the shared proportional write-down path (`engine/livestock-value.ts#removeHeadAndValue`, referenced by v6 settlement docs). `committed-artifact`.

## Verdict

**Partial.** Losses settle, but there is no `predationLossCents` attribution in observation (grep: zero matches). Finding **F5** (LOW) — the agent cannot verify that guarding paid off in cash terms.

## Fix

Add `predationLossCents` to the herd observation from the settled movement/ledger seam.
