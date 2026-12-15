# Off-farm hours without an unfair day - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/interaction/04-owner-hours-income-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Owner's day card and Side income panel exist and already say that wages, custom work and chores share one budget, but the dial is a single ring, the ancillary form checks a flat 12-hour constant rather than the farm's remaining hours, and there is no preview, cap bar, split receipt or history.

## What the prompt asks for

- **One shared hour budget:** off-farm wages and custom work draw from the same published owner-hour allowance as farm chores.
- **Honest settlement:** accepted hours and rate settle once, at the quoted price, into the right ledger line.
- **Refuse, don't overdraw:** asking for more hours than remain is refused in plain language and posts no income.
- **Custom work needs proof:** payment requires a completed, machine-bound job; the hour bound applies before settlement.
- **Caps are visible:** phase and season caps truncate income through the ledger and tell the caller exactly how much was capped.
- **Fatigue is a workload signal:** the owner status shows workload and hours so the player can plan, without modelling the owner's private life.
- **Where it appears:** the Owner's day card, the Side income panel, the custom-job board and the journal; Manual's `get_owner_status` and `record_ancillary_income` forms plus a quoting custom-job form; the AI cockpit's requested hours, remaining hours, conflict result and ledger delta.
- **Core loop:** read hours used/left and the phase cap -> choose a shift or job with hours pre-filled -> preview gross, cap, net and chores squeezed -> read the settlement receipt -> plan the next day.
- **Never hide:** whether a payment came from wages or custom work, whether the cap clipped it, or whether work evidence was checked.
- **Estimates vs settled:** quoted pay is an estimate until the receipt; the receipt is the settled number.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Owner hours used, left, workload | yes | yes | partial | Owner's day card shows used of cap, left, sustainable badge, workload band and the day ring (`people-desk.tsx:708-795`); ring data from published fields only (`crew-plan.ts:906-948`); the cockpit has the job log, not a farm card |
| Dial split into chores / off-farm / free | no | no | no | One ring with used fraction and a 10-hour tick (`people-desk.tsx:183-251`, `crew-plan.ts:925-948`); no per-activity breakdown |
| Side income hours + season room | partial | partial | partial | Side income panel shows buyer standing and season cap left (`people-desk.tsx:820-833`) from `customHire` (`protocol.ts:1376-1395`); phase cap is not shown |
| Phase and season cap bars | no | no | no | No bar or meter exists; only a sentence with the season remainder (`people-desk.tsx:826-831`) |
| Offers show pay, hours and cap clip | partial | partial | partial | Offer rows show id, licence badge, rate and units (`people-desk.tsx:839-864`); no hours and no clipped amount |
| Wage form pre-fills hours | partial | partial | no | `record_ancillary_income` curated fields are only daysLate and completed (`action-fields.ts:989-992`); offFarmHours and wageCentsPerHour come from the catalog (`action-catalog.ts:1308-1315`); nothing pre-fills the remaining hours |
| Preview: gross, cap, net, hours before/after, chores squeezed | no | no | no | `actionSummaryLines` has no ancillary case (`action-summary.ts:470-487`); the generic dry-run shows the raw result (`action-dialog.tsx:467-506`) |
| Hour conflict refusal with plain reason | partial | partial | partial | Engine returns `CAPACITY_EXCEEDED` with ownerHours and available (`finance.ts:2888-2897`); `language.ts:162-163` says "This needs more owner hours than remain today. Nothing was paid."; the form does not show remaining hours |
| Settlement receipt: hours, gross, cap, net, ledger line | partial | partial | partial | Journal receipt (`journal-panel.tsx:192-251`) and the generic settlement ticket (`settlement-preview.ts:62-92`, `175-217`); no cap wording and no ledger line id |
| Capped payment shown as paid-with-cap | partial | partial | partial | The result carries `grossCents`, `recordedCents`, `cappedCents` (`finance.ts:3050-3058`), but the ticket labels them generically and may treat them as credit lines (`settlement-preview.ts:37-45`, `140-147`) |
| Custom work evidence checklist before accept | partial | partial | partial | `NO_WORK_EVIDENCE` message (`language.ts:164-165`) and `enablingTool: harvest_field` in the refusal; no checklist is shown before the call |
| Licence requirement visible | partial | partial | partial | Offer badge "licence required" (`people-desk.tsx:846-848`); `LICENCE_REQUIRED` copy (`language.ts:179-180`) |
| Already accepted, no double pay | yes | yes | partial | Engine refuses a replay (`finance.ts:2960-2975`); `ALREADY_ACCEPTED` copy (`language.ts:168-169`) |
| History table | no | no | no | No history of paid / paid-in-part / refused calls exists in the UI |
| Trim chores to return hours | no | no | no | No chore-trim action is surfaced (the tool exists in the engine's labour system, not in `action-catalog.ts`) |
| Fatigue recovery summary | partial | partial | no | Workload band badge (`people-desk.tsx:747-751`); no recovery summary at Night |

Legend: **yes** = the surface carries the requirement; **partial** = a fragment or raw field exists; **no** = absent.

## Gaps

- **The shared-budget promise is only copy.** The Owner's day card says wages, custom work and chores draw from one budget (`people-desk.tsx:772-777`), but the ancillary tool checks `OWNER_ANCILLARY_HOURS_AVAILABLE = 12` (`finance.ts:171-172`, `2888-2893`) rather than `ownerHoursForState` (`capacity.ts:567-596`), and custom jobs use another 12-hour constant (`custom-job-market.ts:35`, `380-390`). The card and the form can therefore disagree about the same day.
- **The Side income panel is in People, not Finance.** The prompt places it in the Finance desk; `FinanceDesk` has no side-income panel (`finance-desk.tsx:1029-1984`), while `SideIncomeCard` sits beside the Owner's day card in People (`people-desk.tsx:1551-1563`).
- **No cap visibility.** Only the season remainder is shown (`people-desk.tsx:826-831`); the engine has per-phase caps of $60/$90/$45/$30 and a $40,000 season ceiling (`ancillary-income.ts:16-42`), and the result reports `phaseCapCents`, `remainingPhaseCapCents`, `seasonCapCents` and `remainingSeasonCapCents` (`finance.ts:3050-3058`), none of which is surfaced before or after a call.
- **No preview.** The form never shows gross, the cap applied, net, hours left before and after, or the chores that will be uncovered; the summary switch has no ancillary branch (`action-summary.ts:470-487`).
- **The receipt is generic.** The ticket does not say "paid X of Y - capped", does not distinguish a cap from a refusal, and does not cite a ledger line id; `cappedCents` can render as a credit row (`settlement-preview.ts:37-45`, `140-147`).
- **No history and no reconciliation.** Nothing lists paid, paid-in-part or refused calls, so the player cannot audit the cap.
- **No evidence checklist.** The refusal names the missing harvest order only after the call (`language.ts:164-165`); the offer row shows a licence badge but not the evidence a custom job needs.
- **No chore-trim path.** The player is told "try a shorter job or tomorrow" (`language.ts:162-163`) with no way to free hours from the card.
- **The workload band is a badge, not a plan.** There is no next-rest hint and no Night recovery line (`people-desk.tsx:747-751`).

## Proposed UX

- **Owner's day card (Finance desk, above Obligations):** a 12-hour dial split into chores, off-farm work and free hours, with a workload band word and icon (rested, steady, tired, strained) and one sentence: "You have 4 owner hours left today." A text equivalent sits directly under the dial ("Used 8, left 4, of 12").
- **Trim chores action:** a small list of owner chores with hours, multi-select, and "Return 2 h to the day" applied live against the published ring.
- **Side income panel (Finance desk, moved from People):** a phase cap bar and a season cap bar with used, remaining and a tick where the dominance guard begins; the offer list shows job name, hours, gross and "cap would pay $120 of $200"; a strike-status disclosure sits under the caps.
- **Settlement preview in the form:** gross, cap applied, posted, hours left before -> after, and the chores left uncovered, before Accept or Take is enabled.
- **Settlement receipt:** hours, rate, gross, cap, posted, net, the ledger line id, and the chores-hours impact; a capped result uses a neutral tone and the words "paid in part - the rest is not carried".
- **History table:** date, offer, hours, gross, capped, posted and an outcome word (Paid, Paid in part, Refused), filterable.
- **Custom-job detail:** the job, derived owner hours, rate, deadline, buyer standing and a checklist of the evidence required, with a link to the completed machine-bound harvest order.
- **Empty state:** "No off-farm hours today. Your owner hours are all in the farm."
- **Primary flow:** read the dial and caps -> pick a shift or job -> read the preview -> take it -> read the receipt -> check history.

## Data and server needs

- Publish the owner-hour breakdown by activity (chores, off-farm, custom, milking, other owner-only work) rather than a single used number (`capacity.ts:567-596` already computes the parts).
- Reconcile the ancillary hour check against the farm's remaining owner hours instead of the fixed 12 (`finance.ts:171-172`, `2888-2893`; `custom-job-market.ts:35`); this is engine work, but the UI must not promise a shared budget until it is true.
- Publish phase cap, phase used/remaining, season cap, season used/remaining and the dominance share threshold on the observation, not only in the tool result (`ancillary-income.ts:16-42`, `finance.ts:3050-3058`).
- Add ledger line ids and a settlement history slice (paid, paid-in-part, refused with code) to the session view.
- Pre-fill `offFarmHours` from the remaining hours and show `ownerHours` in the summary; add the ancillary branch to `actionSummaryLines` (`action-summary.ts:449-489`).
- Surface a chore-trim action from the owner-hour tools.
- Map `CAPACITY_EXCEEDED`, `NO_WORK_EVIDENCE`, `NO_OFFER`, `LICENCE_REQUIRED` and `ALREADY_ACCEPTED` to inline field copy, not only journal codes (`language.ts:160-180`).

## Accessibility

- The hours dial has a text equivalent: "Used 8, left 4, of 12".
- Workload bands carry a word and an icon, never colour alone.
- Money and hours use tabular figures with units; capped amounts show both paid and unpaid parts.
- Keyboard: the offer list is a table with an accept action; the preview is announced before the confirm button.
- Reduced motion: the dial snaps to its new value; no spinning needle.
- Plain copy: "ancillary income" is not shown; the player reads "side income".
- 360 px: the dial keeps its text equivalent above it, offers become cards, and Preview and Accept are 44 px targets.
- Names match visible content: the accept button reads "Accept 6 h shift - $240", and a disabled state says "No owner hours left" instead of going blank.

## Player mental model and learnability

- **Prerequisites:** the student knows the owner is also a worker with finite hours.
- **Likely misconception:** off-farm work is "free money" done at night; the dial must show that side income consumes the same hours as chores.
- **First success:** taking a short shift, seeing the cash post, and watching the chores list adapt.
- **Teaching order:** owner hours -> wage shift -> hour conflict -> custom job -> evidence -> caps.
- **Safe practice:** Practice mode with a short shift; a custom job with a missed deadline shows the liability without ending the run.

## Usability risks

- **Side income is assumed unlimited** - prevention: the shared dial and pre-filled hours; recovery: the conflict message and tomorrow's preview.
- **A capped payment reads as a failure** - prevention: the receipt says "paid $X, capped $Y" in a neutral tone; recovery: the history entry keeps both parts.
- **Custom work pays without proof** - prevention: the evidence checklist before accept; recovery: a link to the completed job.
- **The dial disagrees with the tool's reported hours** - prevention: the card and the form read the same engine status; recovery: a tooltip with the last update time and the breakdown by activity.
- **Accept is disabled with an invisible reason** - prevention: the reason ("needs a completed harvest order") sits under the button with a link; recovery: the job stays listed.
- **A missing hours value reads as zero** - prevention: "unavailable" rather than 0; recovery: the tooltip's last update time.

## Emotional experience and pacing

- **Before:** a mild temptation - side money is easy to imagine.
- **During:** the arithmetic of a day, made pleasant by a clear dial.
- **After:** either the satisfaction of extra cash or the honest cost of a tired owner.
- **Peak and ending:** the peak is a custom job settling on time with full pay; the ending is the evening check where the player chooses to stop. Remove the feeling of being punished by an invisible rule.

## Juice and feedback moments

- **Shift settled** (level 2): the cash line posts and the dial moves with the amount in words; reduced motion: dial snaps, cash fades in; sound: soft register click, opt-in.
- **Hour conflict** (level 1): the remaining-hours field pulses once with the shortfall; reduced motion: static amber field with the sentence; sound: none.
- **Cap reached** (level 2): the cap bar fills exactly and the receipt splits paid and capped; reduced motion: static split; sound: one low note, opt-in.

## Open questions

- Is a 12-hour owner day legible to students, or should hours be shown as a fraction of a workday?
- Should off-farm work be offered daily or only in certain phases and seasons?
- How should the game explain the difference between owner fatigue and hired-worker injury without confusing the two?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A wage or custom-work request beyond the remaining owner hours is refused with a plain reason and posts no income.
- [ ] Accepted hours and rate settle exactly once, and the receipt shows hours, gross, cap and net.
- [ ] A capped payment is reported as paid-with-cap, never as a rejection.
- [ ] A custom-work payment without completed, machine-bound evidence is refused and says what is missing.
- [ ] The preview shows hours left before and after, gross, cap and net before the shift is accepted.
- [ ] The settlement receipt splits paid and capped amounts and cites the ledger line.
- [ ] The hours dial's text equivalent and the tool's reported hours agree, or the difference is explained.
- [ ] The custom-job acceptance shows the evidence checklist before the accept control.
- [ ] A test would fail if a request beyond the remaining owner hours posted income.

## Core dependencies (out of scope)

- Owner-hour bands, the conflict check and cap arithmetic are engine-owned (`ancillary-income.ts:44-93`, `capacity.ts:567-596`); the UI displays them and never recomputes them.
- Ledger posting for wage and custom-work income is the engine's authority; the receipt mirrors its values.
- Reconciling the fixed 12-hour check with the farm's real remaining hours is an engine change, not a frontend fix.
- Worker injury and illness remain the hired-labor system's concern and are not modelled on the owner card.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
