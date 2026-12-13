# Off-farm hours without an unfair day - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/interaction/04-owner-hours-income-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Not supported - the engine publishes owner-hour status and enforces a shared 12-hour budget with phase and season caps in `record_ancillary_income`, but the dashboard has no Owner's day card, Side income panel, custom-job board or offer list, and the tool is absent from the Guided action catalog, so only Manual's generic tool browser can reach it.

## What the prompt asks for

- **One shared hour budget:** off-farm wages and custom work draw from the same published owner-hour allowance as farm chores.
- **Honest settlement:** accepted hours and rate settle once, at the quoted price, into the right ledger line.
- **Refuse, don't overdraw:** asking for more hours than remain is refused in plain language and posts no income.
- **Custom work needs proof:** a custom-work payment requires a completed, machine-bound job; the hour bound applies before settlement.
- **Caps are visible:** phase and season caps truncate income through the ledger and tell the caller exactly how much was capped.
- **Fatigue is a workload signal:** the owner status shows workload and hours so the player can plan, without modelling the owner's private life.
- **Where it appears:** Guided Farm's Owner's day card, Side income panel, custom-job board and settlement journal line; Manual's `get_owner_status` and `record_ancillary_income` forms plus a quoting custom-job form; the AI cockpit's requested hours, remaining hours, conflict result and ledger delta.
- **Core loop:** notice "3 of 12 owner hours used - workload steady" and the remaining phase cap -> choose a shift or custom job -> confirm after gross, cap, net and squeezed chores -> read the settlement receipt -> plan tomorrow.
- **Screens:** a 12-hour dial split chores/off-farm/free with a workload band and "You have 4 owner hours left today"; phase and season cap bars; offers with hours and pay range; custom-job detail with derived hours, rate, deadline, buyer standing and an evidence checklist; settlement receipt with hours, rate, gross, cap applied, net, ledger line and chores impact; empty state.
- **Never hide:** whether a payment came from wages or custom work, whether the cap clipped it, or whether work evidence was checked.
- **Estimates vs settled:** quoted pay is an estimate until the receipt; the receipt is the settled number.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Owner's day card with hours and band | no | no | no | `get_owner_status` returns `band`, `hoursWorked`, `restDayRecommended` and the hours status (`observe.ts:1695-1707`, `wellbeing-system.ts:326-349`); no component renders it |
| Shared hour budget enforced | no | partial | no | `ownerHourConflict` (`ancillary-income.ts:89-94`) is checked at `finance.ts:2774-2783` with a 12-hour limit (`finance.ts:167`); the UI never shows the budget |
| Wage-shift form | no | partial | no | `record_ancillary_income` exists as a finance tool (`finance.ts:2633`); it is not in the action catalog, so Guided Farm cannot reach it |
| Custom-job board and quoting | no | no | no | `custom-job-market.ts` has offers, derived owner hours and deadlines (`:34-66`, `:300-405`); no UI calls them |
| Offer list with pay and hours | no | no | no | No offer projection in `TurnContext` or `DeskViews` (`protocol.ts:931-962`) |
| Phase and season caps visible | no | partial | no | Caps are engine constants (`ancillary-income.ts:17-32`) and returned in tool details (`finance.ts:3086-3100`); no meter exists |
| Settlement receipt | partial | partial | no | The generic action-dialog result renders a `Receipt` when details exist (`action-dialog.tsx:249-336`, `game-ui.tsx:126-167`); it is not labelled as ancillary income |
| Hour-conflict refusal in plain words | no | partial | no | The engine returns `CAPACITY_EXCEEDED` with `ownerHours` and `ownerHoursAvailable` (`finance.ts:2781-2783`); `language.ts:4-31` has no copy for it |
| Fatigue as a workload band | no | no | no | Wellbeing band and slip risk exist engine-side (`wellbeing-system.ts:326-348`, `capacity.ts:118-138`); no card |
| History of settlements | no | no | no | No ancillary history view; the journal keeps generic turn entries (`journal-panel.tsx:107`) |
| Empty state | no | no | no | No surface to hold one |

Legend: **yes** = the surface carries the requirement; **partial** = a fragment or raw data exists; **no** = absent.

## Gaps

- There is no owner-hours or side-income surface at all: `finance-desk.tsx` and `people-desk.tsx` contain no "owner", "ancillary", "wage" or "custom job" panel.
- `record_ancillary_income` is not in `action-catalog.ts`, so Guided Farm cannot stage it, preview it or journal it. It is reachable only in Manual's tool browser.
- The owner-hour status (`OwnerHoursStatus` with budget, cap, used, remaining, sustainable remaining and projection, `labor-system.ts:130-161`) is published by a tool but never carried in `TurnContext`, so no card can show it.
- Offers and custom jobs live in engine state (`custom-job-market.ts:300-405`) with no projection into `protocol.ts`; the player cannot see what work exists before calling.
- Cap feedback is buried in tool details (`finance.ts:3086-3100`): `grossCents`, `recordedCents`, `cappedCents`, `phaseCapCents`, `seasonIncomeCents` - none are surfaced as a meter or a receipt row.
- The refusal code `CAPACITY_EXCEEDED` has no plain-language copy (`language.ts:4-31`), so a refusal reads as a raw code plus a fallback sentence.
- There is no workload band card, so the fatigue/rest signal (`wellbeing-system.ts:326-348`) and the sustainable-vs-hard cap distinction (`SUSTAINABLE_DAILY_HOURS = 10`, `wellbeing-system.ts:12`) are invisible.
- No history exists, so a capped payment cannot be reviewed later as paid-in-part.

## Proposed UX

- **Owner's day card (Farm board, beside the Season card):** a 12-hour dial split into chores, off-farm work and free hours. A band label (Rested, Steady, Tired, Strained) with an icon, and the sentence "You have 4 owner hours left today." A small line separates the sustainable budget from the hard cap: "10 hours is a full day; 12 is the hard limit."
- **Side income panel (Finance desk):** a phase cap bar and a season cap bar, each with used, remaining and the cap number in text. Below, the offer list: job name, enterprise icon, hours, gross pay range and a "cap would pay X of Y" note when it would clip.
- **Custom-job detail:** the job, derived owner hours, rate, deadline, buyer standing and a checklist of evidence required before payment, with the completed machine-bound order linked.
- **Take-shift / accept-job dialog:** hours (pre-filled), rate, gross, cap applied, net, remaining hours after, and a line naming the chores that will be squeezed. Preview is a dry run where the engine supports it.
- **Settlement receipt:** hours, rate, gross, cap applied, net, ledger line and the chores impact, with a "paid in part" word when capped and never an error tone.
- **Hour conflict card:** "This needs 10 hours but only 4 remain. Nothing was paid. Try a shorter job or tomorrow." with tomorrow's dial preview and a chore list to trim.
- **History table:** date, source (wage or custom), hours, gross, capped, paid, outcome word.
- **Empty state:** "No off-farm hours today. Your owner hours are all in the farm."
- **Primary flow:** read the dial -> open Side income -> choose an offer -> read the preview and cap -> confirm -> read the receipt and watch the dial move -> decide whether to take more or give the hours back.

## Data and server needs

- Add an `owner` projection to `TurnContext`: `hoursCap`, `hoursUsed`, `hoursRemaining`, `sustainableRemaining`, `projectedAfterBinding`, `workloadBand`, `slipRisk`, `restDayRecommended` from `ownerHoursStatusForState` and `ownerStatusPayload` (`labor-system.ts:150-161`, `wellbeing-system.ts:326-349`).
- Add `sideIncome`: `phaseCapCents`, `phaseUsedCents`, `seasonCapCents`, `seasonUsedCents`, `dominanceShare?` and `offers: { offerId, service, hours, rateCents, units, deadlineDay, standing, licenceRequired, evidenceRequired }[]` from `custom-job-market.ts`.
- Add `record_ancillary_income` and `post_custom_offer` to the Guided catalog with offer entity options, and expose `get_owner_status` as a read-only card action.
- Extend the result details into a typed receipt: `hoursRequested`, `hoursRemaining`, `grossCents`, `capAppliedCents`, `netCents`, `ledgerEntryId`, `choresSqueezed` and `source: 'wage' | 'custom'` (the engine already returns most of these, `finance.ts:3086-3100`).
- Add plain copy for `CAPACITY_EXCEEDED`, `NO_WORK_EVIDENCE`, `NO_OFFER` and `LICENCE_REQUIRED` in `language.ts`.
- Publish an ancillary settlement history (or derive it from ledger entries tagged with the ancillary account) for the history table.
- Keep seed redaction unchanged.

## Accessibility

- The hours dial has a text equivalent: "Used 8, left 4, of 12."
- Workload bands carry a word and an icon, never colour alone.
- Money and hours use tabular figures with units; capped amounts show both paid and unpaid parts.
- Keyboard: the offer list is a table with an Accept action; the preview is announced before the confirm button.
- Reduced motion: the dial snaps to its new value; no spinning needle (`global.css:216-227`).
- Plain copy: "ancillary income" is not shown; the player reads "side income".

## Player mental model and learnability

- **Prerequisites:** the student knows the owner is also a worker with finite hours.
- **Likely misconception:** off-farm work is "free money" done at night. The dial must show that side income consumes the same hours as chores.
- **First success:** taking a short shift, seeing the cash post and watching the chores list adapt.
- **Teaching order:** owner hours -> wage shift -> hour conflict -> custom job -> evidence -> caps.
- **Safe practice:** Practice mode with a short shift; a custom job with a missed deadline shows the liability without ending the run.

## Usability risks

- **Side income is assumed unlimited** - prevention: the shared dial and the pre-filled hours in the form; recovery: the conflict message and tomorrow's preview.
- **A capped payment reads as a failed one** - prevention: the receipt says "paid $X, capped $Y" and never uses an error tone; recovery: the history entry keeps both parts.
- **Custom work pays without proof** - prevention: the evidence checklist is shown before accept; recovery: a link to the completed job.
- **Trust risk: the hours dial disagrees with the tool's reported hours** - prevention: the card and the form read the same engine status; recovery: a tooltip with the last update time and the breakdown by activity.

## Emotional experience and pacing

- **Before:** a mild temptation - side money is easy to imagine.
- **During:** the arithmetic of a day, made pleasant by a clear dial.
- **After:** either the satisfaction of extra cash or the honest cost of a tired owner.
- **Peak and ending:** the peak is a custom job settling on time with full pay; the ending is the evening check where the player chooses to stop. Remove the feeling of being punished by an invisible rule.

## Juice and feedback moments

- **Shift settled** (level 2): the cash line posts and the hours dial moves with the amount in words; reduced motion: dial snaps, cash fades in; sound: soft register click, opt-in.
- **Hour conflict** (level 1): the form's remaining-hours field pulses once with the shortfall; reduced motion: static amber field with the sentence; sound: none.
- **Cap reached** (level 2): the cap bar fills exactly and the receipt splits paid and capped; reduced motion: static split; sound: one low note, opt-in.

## Open questions

- Is a 12-hour owner day legible to students, or should hours be shown as a fraction of a workday?
- Should off-farm work be offered daily or only in certain phases and seasons?
- How should the game explain the difference between owner fatigue and hired-worker injury without confusing the two?
- Should the dial show sustainable (10 h) and hard (12 h) limits as two marks, or is one limit enough?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A wage or custom-work request beyond the remaining owner hours is refused with a plain reason and posts no income.
- [ ] Accepted hours and rate settle exactly once, and the receipt shows hours, gross, cap and net.
- [ ] A capped payment is reported as paid-with-cap, never as a rejection.
- [ ] A custom-work payment without completed, machine-bound evidence is refused and says what is missing.

## Core dependencies (out of scope)

- Owner-hour bands, the conflict check and cap arithmetic are engine-owned; the UI displays them and never recomputes them.
- Ledger posting for wage and custom-work income is the engine's authority; the receipt mirrors its values.
- Worker injury and illness remain the hired-labor system's concern and are not modelled on the owner card.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
