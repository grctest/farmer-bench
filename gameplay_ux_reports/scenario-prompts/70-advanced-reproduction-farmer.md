# Advanced reproduction - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/70-advanced-reproduction-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The current catalog has both guided verbs — "Schedule a sync protocol" over `schedule_sync_protocol` with `protocolId`, and "Transfer an embryo" over `transfer_embryo` with `donorHerdId` (`src/_astro/src/game/action-catalog.ts:492-511`) — and the protocol options are labelled Ovsynch / Presynch / Cosynch (`src/_astro/src/game/action-fields.ts:837-845`). The engine publishes protocol definitions, an AI day, alerts and a seeded conception path (`src/farmbench/engine/advanced-reproduction.ts:51-79`, `:196-200`, `:485-519`). What the dashboard does **not** publish is a breeding board, an AI countdown card, a chance band, a transfer pair picker over owned herds, an alerts strip naming overdue AI, or a calving handoff card. Herd cards only say "No breeding, calving or lactation dates reported" (`src/_astro/src/components/game/animals-desk.tsx:701-735`). The player can book a protocol, but cannot see when it resolves or whether it succeeded beyond the generic receipt.

## What the prompt asks for

- **Breeding board:** breedable species, age, condition, open status, pending AI, transfers in flight and next action per herd.
- **Book protocols honestly:** one paid protocol per herd (ovsynch/presynch/co_synch) with interval, AI date and cost visible before payment.
- **Resolve timed AI:** on the published 7/10/14-day date at Night, not automatically the next Night, with a seeded result and reasons it could fail.
- **Transfer embryos:** compatible donor and open recipient, cost and success chance, record on both herds.
- **Follow alerts:** pending and overdue AI, failed conception and an enabling recovery follow-up.
- **Carry to calving:** assisted conceptions enter the same gestation/birth path once, with live births and colostrum.
- **Judge economics:** assisted, failed, repeated and omitted protocols compared by conceptions, births, productive head, fees, cash and NAV within the year.
- **Deal on one screen:** confirm repeats fee, AI day/transfer pair, one-protocol rule and chance band; Back keeps the herd and option.
- **Receipt:** booking and transfer stay in the sheet as a receipt with fee, AI day/transfer record and when the outcome will be known.
- **Year-end honesty:** a protocol clamped to day 365 is shown as "will resolve after the year ends", not silently compressed.
- **No invented values:** a missing chance band reads "not published", never 0%.
- **Accessibility:** keyboard board -> herd -> option -> confirm, no colour-only status, dates plus days, 360 px sheets, axe-clean.

## Current UX support

Legend: yes = a named current surface fully covers it; partial = a named piece covers part of it; no = nothing in the dashboard covers it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Sync protocol & embryo-transfer verbs | yes | yes | partial | `action-catalog.ts:492-511`; `season-plan.ts:39` groups them as reproduction |
| Three labelled protocol options | yes | yes | no | `action-fields.ts:837-845` options Ovsynch/Presynch/Cosynch |
| Engine protocol definitions, cost, interval | partial | yes | partial | Engine `SYNC_PROTOCOLS`, `EMBRYO_TRANSFER_COST` (`advanced-reproduction.ts:51-79`); not projected to the desk |
| Breeding board with open/bred/pending AI | no | partial | no | Herd cards show "No breeding, calving or lactation stage reported" (`animals-desk.tsx:735`); `herd-plan.ts:558-575` reads breeding status only |
| AI countdown with exact day | no | partial | partial | Engine calculates `aiDay` (`advanced-reproduction.ts:196-200`) and alerts (`:485-519`); no countdown card |
| One-protocol-per-herd rule on the face | no | partial | no | `language.ts:276` ("herd is not in a breeding state") is post-refusal; no pre-commit gate row |
| Conception chance band labelled estimate | no | partial | no | Engine uses `syncProtocolConception` (`advanced-reproduction.ts:281-289`); no band in preview |
| Donor/recipient pickers over owned herds | no | partial | no | `herdId` alias exists (`entity-options.ts:159-169`) but `donorHerdId`/`recipientHerdId` do not |
| Failed AI offers book-again/check | no | partial | no | No alerts strip on the board; engine alert copy is a tool readout only |
| Calving handoff card | partial | partial | no | `action-catalog.ts:460-475` has colostrum and assist-birth verbs; no handoff card from an assisted conception |
| Season economics comparison | no | no | no | `season-recap.ts:210-213` has only herd-value and NAV rows |
| In-dialog receipt | yes | yes | no | `ReceiptStage` (`action-dialog.tsx:1043-1112`) with seal and tool receipt |
| Review stage preserving selection on Back | partial | yes | no | Action dialog stage machine at `action-dialog.tsx:255-285`; no bespoke reproduction review |
| Year-end clamp disclosed | no | partial | no | Engine note only; no front-end label (AR-02 in prompt) |
| Keyboard/360 px foundation | yes | yes | partial | Focus trap `action-dialog.tsx:166`, bottom sheet `:307-316`, Cmd+Enter `:272-281` |

## Gaps

- **No breeding board.** The Animals desk reads breeding status only to decide whether to show a timeline (`herd-plan.ts:558-575`); empty states at `animals-desk.tsx:701-735` admit no breeding/calving dates. There is no row with open/bred/pending AI and a primary action.
- **No AI countdown.** The engine computes an exact `aiDay` (`advanced-reproduction.ts:196-200`) and publishes overdue alerts (`:485-519`), but neither reaches a card. The misconception "booked means bred tomorrow" cannot be corrected.
- **No chance band or cost preview.** `syncProtocolConception` is engine-owned (`:281-289`); the action dialog preview (`action-dialog.tsx:1043-1112`) shows tool calls, not an interval/fee/chance deal.
- **No transfer pair picker.** `donorHerdId` is an `extraInput` (`action-catalog.ts:510`) with no alias in `entity-options.ts:159-169`; a player cannot choose two named owned herds and see the record on both.
- **No one-protocol rule on the face.** The refusal copy `language.ts:276` comes after a failed attempt; the option row cannot say "already bred" or "one protocol open" before commitment.
- **No alerts strip or failed-AI recovery.** Engine alert copy is a tool readout (`advanced-reproduction.ts:519`); the board has no "book again / check the herd" action.
- **No calving handoff.** Colostrum and assist-birth verbs exist (`action-catalog.ts:460-475`) but are not linked from a conception record, so the "exactly once" acceptance criterion cannot be verified in the UI.
- **No season comparison.** `season-recap.ts:210-213` separates NAV and herd value, not technical support vs economic viability of protocols.
- **Year-end clamp hidden.** AR-02 is an engine issue; the UI currently has no "will resolve after the year ends" label.
- **Missing chance reads as zero.** No front-end "not published" pattern is applied to the protocol card, unlike `dairy-plan.ts:434-441` and `herd-plan.ts:855-880`.

## Proposed UX

Reuse the Office dialog shell (`office-dialog.tsx:264-293`), the action dialog and receipt (`action-dialog.tsx:1043-1112`), the entity-picker alias layer (`entity-options.ts:159-169`) and the existing `herdId` options (`:177`); add no new desk.

- **Breeding board** on the Animals tab: herd rows with a status pill (open, AI pending on day N, bred, calving), condition, and a primary action. Source from `herd-plan.ts:558-575` plus a published reproduction projection.
- **Protocol card:** three options (Ovsynch / Presynch / Cosynch, `action-fields.ts:837-845`) each showing interval, AI day and fee; a disabled option names why ("already bred", "one protocol open") on its face. A year-end option reads "will resolve after the year ends" (AR-02) rather than being silently clamped.
- **AI countdown card:** the recorded AI day, days remaining, an expected conception band labelled "(estimate)", and a "what can still change it" note (weather, efficacy, condition). Dates shown as both day number and "in N days".
- **Transfer sheet:** donor picker limited to compatible owned herds, recipient picker limited to open recipients, fee and success band under the pair; confirm names both herds. Add `donorHerdId`/`recipientHerdId` aliases mirroring `herdId` at `entity-options.ts:159-169`.
- **Alerts strip:** each alert with its reason and enabling follow-up; a failed AI offers "book again" and "check the herd". Read the engine's overdue alerts (`advanced-reproduction.ts:485-519`).
- **Calving handoff card:** on conception, link to gestation countdown and the existing colostrum/assist-birth verbs (`action-catalog.ts:460-475`).
- **Review stage:** fee, AI day or transfer pair, one-protocol rule and chance band on one screen; Back returns to the same herd and option. The action dialog already supports staged input and dirty-Escape (`action-dialog.tsx:255-285`).
- **Receipt:** seal, herd or pair, fee, AI day or transfer record, and when the outcome will be known; dismissed by the player.
- **Season summary:** separate technical support (conceptions, births, productive head) from economic viability (fees, cash, NAV) using the recap pattern in `season-recap.ts:210-213`.
- **Empty state:** "No herd is in a protocol. Choose an open herd to book one - it costs a fee and resolves on a set day."

## Data and server needs

- Publish a reproduction projection onto each herd: open/bred status, pending protocol with `protocolId`, `aiDay`, fee, one-protocol flag, transfers in flight and a short history. The engine already holds these (`advanced-reproduction.ts:196-200`, `:395-449`).
- Publish a chance band (or explicitly omit it) so the card can say "chance not published" instead of 0%, following the honest-absence pattern in `dairy-plan.ts:434-441`.
- Add `donorHerdId`/`recipientHerdId` aliases in `buildEntityOptions` (`entity-options.ts:159-211`) so both pickers use named owned herds.
- Extend `PreviewResult.details` with interval, AI day, fee, one-protocol rule and chance band; the server flattener `preview-details.ts:4-8` caps keys/depth and strips `seed`, so keep it compact.
- Publish the overdue/failed alert rows with reasons and enabling tools (`advanced-reproduction.ts:485-519`), and theNight resolution delta for the receipt.
- Keep protocol definitions, AI-date rollover, conception probability, weather/efficacy inputs, embryo-transfer success and gestation/birth engine-owned; the UI displays results and never invents an outcome.
- The provider schema omissions (AR-01: `protocolId`/`donorHerdId`/`recipientHerdId`) and day-365 clamp (AR-02) are engine issues; the UI must not guess argument names or hide a compressed protocol.
- Redaction: no seed, model key or operator token in previews (`preview-details.ts:8`, `:30`); genetics/reference ids are farm data and should be name-first.

## Accessibility

- Keyboard: board -> herd -> protocol option -> confirm; focus trapped and restored (`action-dialog.tsx:166`), dirty Escape handled (`:262-271`), Ctrl/Cmd+Enter confirms at preview (`:272-281`).
- No colour-only status: open, pending, bred and failed each carry an icon and a word.
- Dates and days both shown ("Day 122, in 4 days") with tabular figures.
- The chance band is text ("40-55% (estimate)"), never a colour alone; its accessible name includes "(estimate)".
- Reduced motion removes countdown animation; sound is opt-in (`juice.ts:5-15`, Guided default 2 / milestone 3 at `:11-15`).
- 8th-grade copy; synch protocol, timed AI and embryo transfer explained on first use.
- At 360 px both sheets stack in one column with no horizontal overflow and 44 px targets.
- Axe serious/critical clean; the AI day is announced as a day number.

## Player mental model and learnability

- **Prerequisites:** a herd must be open and healthy to conceive; a protocol schedules the AI; conception is not certain.
- **Likely misconception:** "Booked means bred tomorrow." The AI resolves on a set day, possibly more than a week later, and can fail. The countdown card shows the exact day and failure band, and the first failed AI is explained, not silently punished.
- **First success:** booking a protocol and seeing the AI countdown begin.
- **Teaching order:** open status -> a protocol -> the countdown -> a failed outcome and repeat -> transfer -> calving handoff.
- **Safe practice:** practice herd; a protocol is a one-time fee, confirmed after preview; the board previews fee/date before booking.

## Usability risks

- **Protocol booked on a non-breedable herd** - prevention: herd pill shows age/condition gates before the card opens; recovery: refusal names the missing gate (`language.ts:276`).
- **Player expects AI tomorrow** - prevention: countdown leads with the exact day; recovery: an alert explains a delayed resolution (`advanced-reproduction.ts:519`).
- **Transfer recorded on only one herd** - prevention: confirm names donor and recipient; recovery: both herd histories show the transfer.
- **Trust risk: fee charged but nothing resolves** - prevention: board tracks the AI day and flags overdue; recovery: alert links to herd and follow-up.
- **Year-end protocol silently compressed** - prevention: option disabled with "will resolve after the year ends" on its face (AR-02); recovery: card links to the countdown explanation.
- **Missing chance reads as 0%** - prevention: "chance not published", never 0%; recovery: countdown explains the seeded outcome and factors.
- **Disabled protocol with no visible reason** - prevention: each option row carries its failing gate; recovery: row links to the breeding board explanation.

## Emotional experience and pacing

- **Before:** focused planning - a calendar and a herd to move.
- **During:** a held breath as the AI day approaches, then a careful transfer decision; decision surface at level 1 (`juice.ts:11-15`).
- **After:** a quiet win at conception, a sting at failure with a clear next step.
- **Peak and ending:** the first confirmed conception is the peak; the calving handoff closes the arc. Remove the sense of gambling: every outcome shows what went in and what could change next time.

## Juice and feedback moments

- **Protocol booked** (level 2): the herd row gains an AI-day chip that slides into the timeline; reduced motion: chip appears; sound: a soft stamp, opt-in.
- **AI resolves conceived** (level 3, earned): status pill flips to bred with a single warm pulse; reduced motion: static flip; sound: one soft bell, opt-in.
- **AI resolves failed** (level 1): pill turns to open with a plain reason and "book again"; reduced motion: static; sound: none.
- **Embryo transfer recorded** (level 2): both herd cards show the transfer line together; reduced motion: static; sound: none.

## Open questions

- Should the AI day be a calendar date, a day number, or both, for a student learning the phase clock?
- Is embryo transfer better unlocked early as a toy or late as a reward?
- How much of the conception chance should be a band versus a single number?

## Acceptance criteria

- [ ] A student can book and follow a protocol without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result appears in the journal/inbox and can be inspected.
- [ ] Only one incomplete protocol can exist per herd, and the card says so before booking.
- [ ] The AI date is exact and resolution is never implied to happen the next Night.
- [ ] A failed AI offers a repeat and a check, and the failure is explained.
- [ ] Embryo transfer restricts donors/recipients to valid owned herds and records on both.
- [ ] An assisted conception reaches calving through the same birth record exactly once.
- [ ] A year-end protocol that cannot resolve inside the year is labelled as such.
- [ ] The season summary separates technical support from economic viability.
- [ ] No raw tool name, JSON or herd id appears on the sheets; herds come from labelled pickers.
- [ ] Each option shows interval, AI day and fee; a disabled option carries its visible reason.
- [ ] The AI day is exact, the chance band is labelled "(estimate)", and an unpublished band reads "not published", never 0%.
- [ ] The confirm shows fee, date/pair, one-protocol rule and chance, and ends in an in-dialog receipt.
- [ ] At 360 px both sheets have no horizontal overflow and 44 px targets; Escape closes with focus back on the board; axe clean.

## Core dependencies (out of scope)

- Protocol definitions and intervals, AI-date rollover, conception probability, weather/efficacy inputs, embryo-transfer success, gestation/birth processing and fee settlement are engine-owned (`src/farmbench/engine/advanced-reproduction.ts`); the UI displays their results.
- The provider schemas omitting `protocolId`/`donorHerdId`/`recipientHerdId` (AR-01) and the day-365 AI clamp (AR-02) are engine issues; the UI must not paper over them by guessing argument names or hiding a compressed protocol. No engine, scoring or catalog change is proposed.
