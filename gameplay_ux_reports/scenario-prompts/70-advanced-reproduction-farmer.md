# Advanced reproduction - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/70-advanced-reproduction-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the breeding tab reads open/bred status, calving due and lactation, and sync-protocol and embryo-transfer verbs exist with protocol choices, but there is no breeding board, AI countdown, protocol card with interval/AI day/fee, transfer pair sheet, failure follow-up or season comparison; worse, the care wizard tells the player a protocol resolves "on the next Night" while the engine waits 7/10/14 days.

## What the prompt asks for

- **See the breeding board:** breedable species, age and condition, open status, pending AI, transfers in flight and the next action per herd.
- **Book protocols honestly:** one paid protocol per herd - ovsynch, presynch or cosynch - with the interval, AI date and cost visible before payment.
- **Resolve timed AI:** on the published 7/10/14-day date at Night, with a seeded outcome and the reasons it could fail.
- **Transfer embryos:** a compatible donor and an open recipient, the cost and success chance, and the record on both herds.
- **Follow alerts:** pending and overdue AI, failed conception and the follow-up that enables recovery.
- **Carry to calving:** the same gestation and birth path once, with colostrum reserves.
- **Judge economics:** assisted, failed, repeated and omitted protocols compared by conceptions, births, head, fees, cash and NAV.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Breeding board with open, pending AI, bred and transfers | partial | partial | no | Breeding tab (`animals-desk.tsx:1980-1987`), `reproTimeline` (`herd-plan.ts:365-399`) and lifecycle (`:559-595`); `advancedReproduction` is not projected on `HerdView` (`protocol.ts:3459-3491`), only its alerts (`observe-views.ts:5079`) |
| Protocol options with interval, AI day and fee | partial | partial | no | Verb (`action-catalog.ts:489-497`); protocol labels (`action-fields.ts:810-818`); the engine publishes 7/10/14 days and $260-$380 (`advanced-reproduction.ts:52-71`); the dialog shows no interval, date or fee |
| One open protocol per herd, stated before booking | no | no | no | Engine caps records and refuses a second open protocol (`advanced-reproduction.ts:178-184`); nothing in the UI says so |
| AI countdown with exact day and chance band | no | no | no | The protocol record carries `aiDay`/`aiYearIndex` (`advanced-reproduction.ts:194-203`) but is not projected; the chance is computed at resolution (`:280-298`) |
| Seeded outcome with reasons | no | partial | no | The generic receipt shows the outcome code (`action-dialog.tsx:942-949`); the seeded draw and weather chance are engine-side (`advanced-reproduction.ts:285-298`); no reason is shown |
| Failed AI offers repeat and check | no | no | no | Alerts exist (`advanced-reproduction.ts:484-527`) but land in the generic alert list; no repeat card |
| Transfer pair sheet with fee, success band and both herds | partial | partial | no | Verb with donor input (`action-catalog.ts:499-507`); no donor/recipient entity alias (`entity-options.ts:159-209`); $2,500 fee and 50% base success (`advanced-reproduction.ts:77-80`); the record is written on the recipient only (`:412-449`) |
| Calving handoff exactly once | partial | partial | no | Calving due in the timeline (`herd-plan.ts:385-393`); a forecast-only scheduled row on success (`advanced-reproduction.ts:455-477`) |
| Year-end protocol labelled instead of compressed | no | no | no | `aiYearIndex` rolls into the next year (`advanced-reproduction.ts:190-203`); no label anywhere |
| Season summary separating technical support from economics | no | no | no | `season-recap.ts:163-177` has a herd-value row only |

Legend: yes = a named dashboard surface fully covers it; partial = a named piece covers part of it; no = nothing in the dashboard covers it.

## Gaps

- **The "next Night" copy is wrong.** The care wizard warns "the protocol is paid up front and resolves on the next Night" (`season-plan.ts:322-326`) and the tool description repeats it (`registry/advanced-reproduction.ts:26`), but the engine sets `aiDay = start + daysToAi` (`advanced-reproduction.ts:190-200`) and only resolves when `now >= due` (`:266-272`). A player who expects a tomorrow outcome is misled for a week or two.
- No breeding board: the breeding tab shows status, days bred, calving due and lactation (`herd-plan.ts:365-399`) but no pending AI, transfers in flight or per-herd next action.
- Protocol options are bare labels: the dialog cannot show 7/10/14 days, the AI date, the fee or the efficacy (`advanced-reproduction.ts:52-71`).
- The one-protocol rule and the per-herd record cap are only engine refusals (`advanced-reproduction.ts:178-184`); nothing warns before payment.
- There is no AI countdown card and no chance band; the chance is only computed at Night and never shown as an estimate.
- A failed AI is not explained and has no repeat/check actions; the alert says "call get_advanced_reproduction_status" (`advanced-reproduction.ts:515-523`), which is a tool name, not a player action.
- The transfer sheet does not restrict the donor and recipient to valid owned herds in labelled pickers; `donorHerdId` and `recipientHerdId` have no entity options (`entity-options.ts:159-209`), and the provider schema omission is patched in `input-schema-fallbacks.ts:255-268` (AR-01).
- The transfer record is written on the recipient only (`advanced-reproduction.ts:412-449`), while the prompt asks for it on both herd records.
- No transfer success band, no donor genetics summary and no fee line before commitment.
- A year-end protocol is silently rolled into the next year (`advanced-reproduction.ts:190-203`, AR-02); the prompt asks for "will resolve after the year ends".
- No season comparison of protocols by conceptions, births, fees or cash.

## Proposed UX

- **Breeding board (Breeding tab):** herd rows with a status pill (Open, AI pending day N, Bred day N, Calving day N), species, age/condition gate, transfers in flight, and one primary action; sort by AI date then id.
- **Protocol card:** three rows - Ovsynch (10 days, $320), Presynch (14 days, $260), Cosynch (7 days, $380) - each with the AI date written as "Day 122, in 4 days" and an efficacy hint; a disabled row names its reason (already bred, one protocol open, not breedable).
- **Review stage:** herd, protocol, fee, exact AI day, one-protocol rule, expected conception band labelled "(estimate)", and cash after; Back returns to the same herd and option.
- **AI countdown card:** the recorded AI day, days remaining, the expected conception band, and a "what can still change it" note (weather, efficacy, condition).
- **Alerts strip:** pending, overdue and failed AI, each with a reason and a follow-up; a failed AI offers "Book again" and "Check the herd".
- **Transfer sheet:** donor picker over compatible owned herds and recipient picker over open herds, the fee, a success band labelled "(estimate)", and a confirm that names both herds.
- **In-dialog receipt:** seal, herd or pair, fee, AI day or transfer record, and when the outcome will be known.
- **Calving handoff card:** gestation countdown and the birth record, with colostrum reserves after the birth.
- **Empty state:** "No herd is in a protocol. Choose an open herd to book one - it costs a fee and resolves on a set day."
- **Primary flow:** board -> herd -> protocol -> review -> confirm -> countdown -> Night outcome -> repeat or calve.

## Data and server needs

- Project `herd.advancedReproduction` (protocols with protocol id, start day, AI day and year, completed/succeeded; transfers with donor, recipient, day, success) onto `HerdView` (`protocol.ts:3459-3491`), or add a dedicated `breeding` desk view.
- Add `donorHerdId` and `recipientHerdId` aliases to the `herdId` entity-option family (`entity-options.ts:159-209`) and repair the provider schema omission (AR-01, `input-schema-fallbacks.ts:255-268`).
- Publish the conception chance band per protocol (base x weather x efficacy) so the card can label it an estimate; the engine already computes it at resolution (`advanced-reproduction.ts:280-298`).
- Return the AI day and fee in the booking result (`advanced-reproduction.ts:226`) and label a year-end protocol (AR-02) instead of silently rolling `aiYearIndex`.
- Record the embryo transfer on both herd records, or state plainly that only the recipient carries it (`advanced-reproduction.ts:412-449`).
- Keep protocol intervals, conception probability, gestation and fee settlement engine-owned; the UI never invents a date or a chance.

## Accessibility

- Keyboard path: Breeding tab -> herd -> protocol option -> review -> confirm, with focus trapped and restored (`action-dialog.tsx:137`, `:225-228`).
- Status is never colour-only: open, pending, bred and failed each carry an icon and a word.
- Dates and days together ("Day 122, in 4 days") in tabular figures; the chance band is text ("40-55% (estimate)").
- Reduced motion removes the countdown pulse; sound is opt-in (`juice.ts:6-21`).
- 8th-grade copy: sync protocol, timed AI and embryo transfer explained on first use.
- At 360 px the protocol card and transfer sheet stack in one column with 44 px rows, no horizontal overflow, and a sticky confirm.
- Axe serious/critical clean; the chance band's accessible name includes "(estimate)" and the AI day is announced as a day number.

## Player mental model and learnability

- **Prerequisites:** a herd must be open and healthy to conceive; a protocol schedules the AI; conception is not certain.
- **Likely misconception:** "Booked means bred tomorrow." The AI resolves on a set day, possibly more than a week later, and can fail. The countdown must show the exact day and the band, and the first failure must be explained, not punished silently.
- **First success:** booking a protocol and seeing the AI countdown begin.
- **Teaching order:** open status, a protocol, the countdown, a failed outcome and a repeat, then transfer, then calving.
- **Safe practice:** practice herd; a protocol is a one-time non-reversible fee, so it is confirmed; the board previews fee and date before booking.

## Usability risks

- **A protocol is booked on a herd that is not breedable** - prevention: the herd pill shows age and condition gates before the card opens; recovery: the refusal names the missing gate.
- **The player expects AI tomorrow** - prevention: the countdown card leads with the exact day; recovery: an alert explains a delayed resolution.
- **A transfer is recorded on only one herd** - prevention: the confirm names both donor and recipient; recovery: both herd histories show the transfer.
- **Trust risk: the fee is charged but nothing resolves** - prevention: the board tracks the AI day and flags overdue; recovery: the alert links to the herd and the follow-up.
- **A year-end protocol is silently compressed** - prevention: the option is disabled with "will resolve after the year ends"; recovery: the card links to the countdown explanation.
- **A missing conception estimate reads as 0%** - prevention: "chance not published" when the engine has no band; recovery: the countdown explains the seeded outcome and its factors.

## Emotional experience and pacing

- **Before:** focused planning - a calendar and a herd to move.
- **During:** a held breath as the AI day approaches, then a careful transfer decision.
- **After:** a quiet win at conception, a sting at failure with a clear next step.
- **Peak and ending:** the first confirmed conception is the peak; the calving handoff closes the arc. Remove the sense of gambling: every outcome shows what went in and what could change next time.

## Juice and feedback moments

- **Protocol booked** (level 2): the herd row gains an AI-day chip that slides into the timeline; reduced motion: chip appears; sound: a soft stamp, opt-in.
- **AI resolves conceived** (level 3): the status pill flips to bred with one warm pulse; reduced motion: static flip; sound: one soft bell, opt-in.
- **AI resolves failed** (level 1): the pill returns to open with a plain reason and a "Book again" action; reduced motion: static; sound: none.
- **Embryo transfer recorded** (level 2): both herd cards show the transfer line together; reduced motion: static; sound: none.

## Open questions

- Should the AI day be a calendar date, a day number, or both, for a student learning the phase clock?
- Is embryo transfer better unlocked early as a toy or late as a reward?
- How much of the conception chance should be a band versus a single number?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Only one incomplete protocol can exist per herd, and the card says so before booking.
- [ ] The AI date is shown exactly, and resolution is never implied to happen the next Night.
- [ ] A failed AI offers a repeat and a check, and the failure is explained.
- [ ] Embryo transfer restricts donors and recipients to valid owned herds and records on both.
- [ ] An assisted conception reaches calving through the same birth record exactly once.
- [ ] A year-end protocol that cannot resolve inside the year is labelled as such.
- [ ] The season summary separates technical support from economic viability.
- [ ] No raw tool name, JSON or herd id appears on the sheets; every herd is a labelled choice.
- [ ] Each protocol option shows its interval, AI day and fee, and a disabled option carries its visible reason.
- [ ] The AI day is exact, the chance band is labelled "(estimate)", and an unpublished band reads "not published", never 0%.
- [ ] The confirm shows fee, date or pair, the one-protocol rule and the chance before commitment, and ends in an in-dialog receipt.
- [ ] At 360 px both sheets have no horizontal overflow and 44 px targets, axe is serious/critical clean, and Escape returns focus to the breeding board.

## Core dependencies (out of scope)

- Protocol definitions and intervals, AI-date rollover, conception probability, weather and efficacy inputs, embryo-transfer success, gestation and birth processing, and fee settlement are engine-owned (`advanced-reproduction.ts:52-333`); the UI displays their results.
- The provider schemas omitting `protocolId`/`donorHerdId`/`recipientHerdId` (AR-01) and the day-365 AI clamp (AR-02) are engine issues; the UI must not paper over them by guessing argument names or hiding a compressed protocol.
- Breeding windows, age and condition gates are engine authority (`livestock-breeding.ts:42-70`).
