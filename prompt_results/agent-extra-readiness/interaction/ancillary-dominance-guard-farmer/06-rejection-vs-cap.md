# Stage 6 — Rejection vs cap

Is a genuine rejection distinguished from a cap, so a cap does not increment a strike counter?

## Intent (docs)

`lat.md/error-model.md`: rejected actions and three-strike lockouts are surfaced explicitly.

## Source-verified

- Cap exhaustion returns `code:'OK'` with `recordedCents: 0` and `dominanceBlocked: true` plus `phaseCapCents`, `remainingPhaseCapCents`, `remainingSeasonCapCents` (`finance.ts:2210-2227`, `:2354-2378`). No rejection code is used. **[source-verified]**
- Because the code is `OK`, `runner/dispatcher.ts` does not treat it as a failed call, so no strike is added. **[source-verified]**

## Verdict

**Works on strikes; fails on explicitness.** A capped call is not misclassified as a rejection (the suspected lockout trap does not occur), but it is indistinguishable by code from a settled call — the agent must parse `recordedCents` (F2).
