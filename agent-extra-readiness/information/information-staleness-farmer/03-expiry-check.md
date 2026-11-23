# Stage 3 — Expiry check

## Question

Does `infoNotExpired` gate whether a record is still usable, and is it consulted live on the advice/imagery/letters paths?

## Intended contract (docs)

`lat.md/information-programs.md#Information dating:41-43` states plainly that `infoNotExpired` "decides freshness." Read together with `lat.md/crops.md#Precision imagery and decision support:71-73` (fresh readings drive real per-zone irrigation multipliers) and `lat.md/information-programs.md#Advice and rumours:9-11`, the intended contract is that an expired record is unusable and a pre-expiry warning is available before that happens. The prompt's suspected seam is that `infoNotExpired` may only be consulted after expiry.

## What works

- The predicate itself is correct and inclusive of the expiry day: `current*365 + day <= expires*365 + expiresDay` (`src/farmbench/engine/info-state.ts#infoNotExpired:184-192`); the seed-1 probe confirmed true at day 15 and false at day 16 for `expiresDay: 15`.
- It does have live callers, but only in two domains the prompt puts out of scope: `src/farmbench/engine/info-sensors.ts#activeSensors:145-155` (line 150) filters expired sensors, and `src/farmbench/engine/info-subscriptions.ts#activeSubscriptions:124-134` (line 128) filters expired subscriptions. Those filters are consumed by `tools/registry/info-economy.ts:134,381,505` and `tools/registry/info-value.ts:94-95`, so expiry changes fidelity math for sensors/subscriptions.
- Imagery has an equivalent, inline freshness gate: `applyImageryPrescription` rejects when `order.orderedYearIndex !== clock.yearIndex || clock.day > order.validUntilDay` (`imagery.ts:225-230`). The probe observed `PRECONDITION_FAILED` on every day 16–18 for the day-1 order. So an expired imagery record *is* refused for the prescription action.

## What is broken or missing for an AI agent

- **No call to `infoNotExpired` anywhere in imagery, advice or letters.** Live-caller chains are only `activeSensors`/`activeSubscriptions`; grep of `src/farmbench` finds no import of `infoNotExpired` in `imagery.ts`, `info-network.ts`, `info-advice.ts`, `letters.ts` or `consultation.ts`. The documented "decides freshness" contract is not the one these artifacts use; imagery duplicates the comparison with different semantics (same-day ordinal vs `InfoDate`).
- **Expiry is checked only at the moment of use, never as a pre-use warning.** The inline imagery check is a hard rejection after the fact; by the time the agent learns the record is bad, the action is already blocked. There is no branch that says "this expires in N days — refresh now."
- **Expired imagery is never retired.** `orderImagery` caps retained orders at `MAX_IMAGERY_ORDERS = 12` (`imagery.ts:44,116-118`) but the year probe ended with 2 stale orders still present and alerting at day 365. An expired order occupies the cap and keeps emitting a low-severity alert forever.
- **Letters and advice have no expiry predicate at all.** `LetterRecord` has `arrivalDay`/`dueDay` but no `expiresYearIndex`/`expiresDay` (probe `usesInfoStateExpiry: false`); `infoNetwork` holds only `adviceVisits`, `knowledgeFlags`, `rumours` (probe `infoNetworkKeys`), so there is no expiring advice record to check.

## Fix

1. Add `expiresYearIndex`/`expiresDay` to `ImageryOrder` and `LetterRecord` using `addInfoDays`, then gate `applyImageryPrescription` and letter routing with `infoNotExpired({expiresYearIndex, expiresDay}, infoDate(...))` instead of inline comparisons.
2. Have `imageryAlerts`/`lettersAlerts` call the *same* predicate with a lead window, so warning and use-gating share one freshness implementation.
3. Drop or quarantine expired orders in `orderImagery`/night settlement so `MAX_IMAGERY_ORDERS` is not consumed by dead records and alerts stop after a bounded retention period.

## Evidence citations

`src/farmbench/engine/info-state.ts#infoNotExpired:184-192`; `src/farmbench/engine/info-sensors.ts#activeSensors:145-155`; `src/farmbench/engine/info-subscriptions.ts#activeSubscriptions:124-134`; `src/farmbench/engine/imagery.ts#applyImageryPrescription:216-230`, `#orderImagery:104-118`, `#MAX_IMAGERY_ORDERS:44`; `src/farmbench/engine/letters.ts#LetterRecord:74-88`; `--seed 1` probe fields `dating.infoNotExpiredAtExpiry/AfterExpiry`, `imageryTimeline[*].prescriptionCode`, `yearEvidence.daysWithStaleAlert`, `letters.usesInfoStateExpiry`.
