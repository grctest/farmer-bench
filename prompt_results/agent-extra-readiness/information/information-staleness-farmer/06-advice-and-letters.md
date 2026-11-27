# Stage 6 — Advice and letters

## Question

Are advice and letters dated and flagged on the same schedule as imagery?

## Intended contract (docs)

`lat.md/information-programs.md#Information dating:39-43` presents one shared date contract for all information artifacts. `lat.md/information-programs.md#Advice and rumours:7-11` says paid advice is shaped by source accuracy, bias and lag; `#Physical letters and light triage:45-49` says letters arrive on seeded postal days and are opened, flagged and routed, with `lettersAlerts` feeding `buildObservation`. The audit lens expects the same pre-expiry flagging + enabling-tool behavior as imagery.

## What works

- Advice lag is computed with the shared helper: `get_advice` sets `observedAt: offsetInfoDays(current, -lagDays)` in its result (`src/farmbench/tools/registry/info-advice.ts:245`). The seed-1 probe with `source:'crop_consultant'` (lag 1, day 18) returned `observedAt: {yearIndex:0, day:17}` — correct for an in-year lag.
- Letters are bounded and seeded: `receiveLetters` draws arrivals on the `mail.arrival` stream within a 0–7 day window and computes `dueDay = arrivalDay + template.dueDays` capped at 365 (`src/farmbench/engine/letters.ts:145-197`). The probe received 3 letters (arrival days 20/21/23).
- `manage_mail` exposes receive/list/open/flag/route through one tool (`tools/registry/letters.ts:22-127`), and `lettersAlerts` is spread into `buildObservation` (`observe.ts:952`).
- Consultations *do* use the dating contract: `requestConsultation` sets its reply day via `addInfoDays` (`consultation.ts:193-196`), and `consultationAlerts` feeds observation (`observe.ts:956`). This is the one sibling artifact that follows `lat.md/information-programs.md#Professional consultations:51-54` correctly.

## What is broken or missing for an AI agent

- **Advice has no expiring stored record.** After a paid visit, `infoNetwork` holds only `adviceVisits`, `knowledgeFlags`, `rumours` (probe `infoNetworkKeys`); there is no `adviceRecords` list, no `expiresYearIndex`/`expiresDay`, and no `adviceAlerts`. `observedAt` is a one-shot response field, not state, so the agent cannot ask "which advice has aged out?" and no helper can flag it. The `stalenessMultiplier = 1 + lagDays*0.15` in `info-advice.ts:166,183` prices *lag at purchase* rather than aging over time.
- **Every briefing rumour's `stale` flag is structurally false.** `RumourItem.stale = observedDay - claimDay > 2` (`info-network.ts:203-227`), but `get_observation` calls `seededBriefingRumours(seed, yearIndex, day)` with no `claimDay` (`tools/registry/observe.ts:266-270`), so the default `claimDay = observedDay` (`info-network.ts:253`) makes the difference zero. The probe returned all seven flags `false`. A documented staleness signal that can never be true is advisory-only, not a flag.
- **Letters bypass `info-state.ts`.** `LetterRecord` carries `arrivalYearIndex`/`arrivalDay`/`dueDay` as raw numbers (`letters.ts:74-88`); probe `usesInfoStateExpiry: false`. There is no `expiresYearIndex`/`expiresDay`, no `infoNotExpired` check, and no pre-due alert.
- **Letter alerts escalate only at or after the due date.** `lettersAlerts` (`letters.ts:310-331`) fires from arrival with `severity:'medium'`, and upgrades to `'high'` only when `now >= dueDay`. The seed-1 walk for `LETTER-0-18-0` (arrival 23, due 26) showed `alert: null` at day 18, `medium` at day 23, `high` at days 26 and 27. There is no "due in N days" pre-expiry warning.
- **Letter alerts name no enabling tool.** Message is `Unrouted letter: ${subject}` (`letters.ts:325`), with no `requires`/`enablingTool`; and the routing outcome is intent-only (`dispatched: null`) even when `matchesRequired: true`, because `tools/registry/letters.ts:107` omits the dispatcher.
- **The letter's required action is not callable.** `LETTER_TEMPLATES.lab_report.requiredAction = 'test_forage'` (`letters.ts:21`), but no `test_forage` tool is registered; testing is `manage_forage {action:'test'}`. So the named lever is unusable even in principle.

## Fix

1. Store paid advice as a bounded dated record with `observedAt: InfoDate` and `expiresAt = addInfoDays(observedAt, validityDays)`, gate it with `infoNotExpired`, and add `adviceAlerts` to the observation with a pre-expiry `requires: 'get_advice'` lever.
2. Pass a real `claimDay` to `seededBriefingRumours` from seeded history so `stale` can become true, and surface a `stale` count in `buildObservation`.
3. Convert `LetterRecord` to `InfoDate`-based `arrivalAt`/`dueAt`/`expiresAt`, emit an alert when `daysUntilDue <= 3` (before expiry) with `requires: <template.requiredAction>`, and change `lab_report.requiredAction` to a registered tool id while injecting the dispatcher in `tools/registry/letters.ts:107`.

## Evidence citations

`src/farmbench/engine/info-state.ts#addInfoDays:166-176`; `src/farmbench/tools/registry/info-advice.ts:245`, `:166,183`; `src/farmbench/engine/info-network.ts#RumourItem:181-194`, `#rumourItem:203-227`, `#seededBriefingRumours:249-260`; `src/farmbench/tools/registry/observe.ts:266-270`; `src/farmbench/engine/letters.ts#LETTER_TEMPLATES:16-57`, `#LetterRecord:74-88`, `#receiveLetters:145-197`, `#lettersAlerts:310-331`; `src/farmbench/engine/consultation.ts:193-196`; `--seed 1` probe fields `advice`, `letters.letterTimeline`, `letters.routing`.
