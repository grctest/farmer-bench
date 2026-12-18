# Owner hours income - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/interaction/04-owner-hours-income-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The shared budget is real and explained: the Owner's day card prints used/cap/limit hours, a sustainable-hour badge, a workload word and the sentence "Off-farm wages, custom work and farm chores all draw from this one owner-hour budget" (`src/_astro/src/components/game/people-desk.tsx:720-794`), and the server projects owner hours, overtime, stress and a wellbeing band (`src/_elysia/app/src/sessions/observation.ts:5627-5664`). The Side income card shows the season cap, offers and quick actions (`src/_astro/src/components/game/people-desk.tsx:796-895`). What is missing is the entire settlement story: no 12-hour dial split into chores/off-farm/free, no phase cap bar, no preview with gross, cap, net and hours before/after, no evidence checklist for custom work, and no receipt that splits paid from capped amounts and cites a ledger line.

## What the prompt asks for

- **One shared hour budget:** wages and custom work draw from the same published allowance as chores.
- **Honest settlement:** accepted hours and rate settle once at the quoted price into the right ledger line.
- **Refuse, don't overdraw:** asking for more hours than remain is refused in plain language and posts no income.
- **Custom work needs proof:** a completed, machine-bound job and the hour bound apply before settlement.
- **Caps visible:** phase and season caps truncate income through the ledger and tell the caller how much was capped.
- **Fatigue is workload:** the owner status shows workload and hours, not a private-life story.
- **Surfaces:** Owner's day card, Side income panel, custom-job board, settlement receipt, journal line.
- **Feedback:** preview shows gross, cap, net and chores squeezed; receipt shows hours, cash, cap and ledger line.
- **Accessibility:** dial text equivalent, band word + icon, tabular money/hours, 360 px cards, 44 px Preview/Accept.
- **Progression:** wage shift -> hour conflict -> custom job -> evidence -> caps.

## Current UX support

Legend: **yes** = the surface carries the requirement; **partial** = a fragment or raw data exists; **no** = absent. "AI cockpit" = what the agent can call or read through tools and `TurnContext`.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Owner hours used, left and cap | partial | partial | partial | Owner's day card prints used/cap, left and sustainable/hard-limit badges (`src/_astro/src/components/game/people-desk.tsx:732-745`); the server publishes `ownerHoursUsed`, `ownerHoursBudget`, `ownerHoursCap` (`src/_elysia/app/src/sessions/observation.ts:5636-5643`) |
| Shared budget sentence | yes | partial | partial | "Off-farm wages, custom work and farm chores all draw from this one owner-hour budget" (`src/_astro/src/components/game/people-desk.tsx:771-776`) |
| 12-hour dial split into chores/off-farm/free | no | no | no | A `DayRingGauge` exists (`src/_astro/src/components/game/people-desk.tsx:770`) but has no segment labels for chores, off-farm and free hours |
| Workload band as word + icon | partial | no | partial | "Workload {fatigueBand}" badge (`src/_astro/src/components/game/people-desk.tsx:746-750`; bands in `src/_astro/src/game/crew-plan.ts:901-906`) |
| Side income offers with pay and hours | partial | partial | partial | Offers show id, licence badge, rate and units (`src/_astro/src/components/game/people-desk.tsx:838-861`); `CustomHireOfferView` has no hours field (`src/_elysia/app/src/protocol.ts:1482-1489`) |
| Phase and season cap bars | no | no | no | The card prints one "season cap left" figure (`src/_astro/src/components/game/people-desk.tsx:824-829`); `capCents` is a single nullable value (`src/_elysia/app/src/protocol.ts:1499-1500`) |
| Preview: gross, cap, net, hours before/after | no | no | no | The generic Review stage shows tool inputs (`src/_astro/src/components/game/action-dialog.tsx:474-506`); no income preview block exists |
| Hour conflict refusal with no income | partial | no | partial | Tool availability carries a `reason` shown as a title on disabled buttons (`src/_astro/src/components/game/people-desk.tsx:751-762`); no dedicated conflict copy or amount field |
| Custom-work evidence checklist | no | no | no | `accept_custom_job` only has `completed` and `daysLate` fields (`src/_astro/src/game/action-fields.ts:1021-1024`); no machine-bound proof view |
| Settlement receipt splitting paid/capped | no | no | no | The receipt stage renders generic settled details (`src/_astro/src/components/game/action-dialog.tsx:984-1012, 1043-1090`) |
| Ledger line cited on receipt | no | no | no | Settlement receipts exist for grain (`src/_elysia/app/src/protocol.ts:1456-1474`), not for ancillary income |
| "Side income" plain copy instead of "ancillary" | yes | partial | partial | The panel is titled "Side income" (`src/_astro/src/components/game/people-desk.tsx:816`) and the catalog says "Record side income" (`src/_astro/src/game/action-catalog.ts:1312-1315`) |
| Bounded hours input | partial | partial | partial | A generic `hours` field has `min: 0, step: 0.5` (`src/_astro/src/game/action-fields.ts:694`); no remaining-hour maximum |
| Empty state | yes | no | no | "No off-farm hours today. Your owner hours are all in the farm." (`src/_astro/src/components/game/people-desk.tsx:833-836`) |
| 360 px and 44 px targets | no | no | no | Offer buttons use `size="sm"` and `h-6` (`src/_astro/src/components/game/people-desk.tsx:850-859`); no card layout is defined |

## Gaps

- **[Critical] No settlement preview or receipt.** The prompt's core loop - preview gross/cap/net and hours before/after, then receipt with hours, cash, cap and ledger line - has no surface. `CustomHireOfferView` carries rate, units and licence only (`protocol.ts:1482-1489`), and `result.details` is reduced to top-level primitives (`action-dialog.tsx:984-1012`).
- **[Critical] Custom work has no proof surface.** `accept_custom_job` exposes a boolean `completed` and `daysLate` (`action-fields.ts:1021-1024`); nothing shows a completed, machine-bound job, its status or an evidence checklist before payment.
- **[High] Only one cap is published.** `CustomHireDeskView.capCents` is a single remaining seasonal figure (`protocol.ts:1496-1502`), so the phase cap bar and the "paid $180 of $300 - phase cap reached" copy cannot be built.
- **[High] The dial is not a budget splitter.** The `DayRingGauge` (`people-desk.tsx:770`) has no chores/off-farm/free segments, and the server's owner fields (`ownerHoursUsed`, `ownerHoursBudget`, `ownerHoursCap`, `overtimeHours`: `observation.ts:5636-5647`) are not broken down by activity.
- **[High] No hours-conflict message.** Disabled tool actions expose a `reason` as a title attribute (`people-desk.tsx:751-762`), not as visible text beside the control; the prompt needs "This needs 10 hours but only 4 remain. Nothing was paid."
- **[Medium] Fatigue is partly a private-life model.** The server projects `stress`, `sleepDebt`, `restDayRecommended` and a `wellbeingBand` (`observation.ts:5657-5664`), while the card shows only the workload band (`people-desk.tsx:746-750`). The prompt wants a workload signal, not a life story - the extra fields should stay off the player surface.
- **[Medium] The custom-hire board is duplicated.** `CustomHireBoard` (`src/_astro/src/components/game/market-depth.tsx:928-995`) and `SideIncomeCard` (`people-desk.tsx:796-895`) both show the same offers with different labels, which splits the player's mental model.
- **[Medium] Small targets.** Offer and quick-action buttons are `size="sm"` with `h-6` (`people-desk.tsx:850-859, 865-890`), below 44 px.

## Proposed UX

- **Owner's day card with a segmented dial.** Reuse the existing card (`people-desk.tsx:720-794`) but split the ring into chores, off-farm work and free hours with text labels and the existing text equivalent ("Used 8, left 4, of 12"). Keep "Workload Steady" as a word + icon, from the published band (`crew-plan.ts:901-906`); do not surface stress, sleep debt or rest-day fields.
- **Side income panel with cap meters.** Replace the single cap figure (`people-desk.tsx:824-829`) with phase and season bars, each carrying used, remaining and a dominance marker, all from engine values. A hairline "strike status" badge appears only after the student has seen a genuine rejection.
- **Offer rows with hours and clipped pay.** Extend each offer row (`people-desk.tsx:838-861`) with derived owner hours (published by the engine), gross pay and "cap would pay $120 of $200" when the cap bites. Keep the licence badge as a word.
- **Preview before accept.** Reuse ActionDialog's Review stage (`action-dialog.tsx:474-506`) with an income block: hours before/after, gross, cap applied, net and the chores that will be uncovered. Accept is enabled only when the deal is visible.
- **Hour conflict copy.** When the tool is unavailable, print the reason under the button in plain words with tomorrow's dial preview and a "Trim chores" link, not a title tooltip.
- **Custom-job detail and evidence checklist.** A drawer behind "Quote a custom job" shows the job, derived hours, rate, deadline, buyer standing and a checklist of required evidence, each item with a status word. Accept stays disabled with the missing item named.
- **Settlement receipt.** Extend the receipt stage (`action-dialog.tsx:1043-1090`) with hours booked, rate, gross, cap, net, ledger line and chores-hours impact; a capped payment is neutral in tone and says "paid $X, capped $Y".
- **One surface for offers.** Fold `CustomHireBoard` (`market-depth.tsx:928-995`) into the Side income panel so a student does not see two versions; keep the Market desk as a link.

## Data and server needs

- Keep `CustomHireDeskView` (`protocol.ts:1496-1502`) as the source; extend it with `phaseCapCents`, `phaseUsedCents`, `seasonCapCents`, `seasonUsedCents`, a strike/status word and an `offers[].ownerHours`, `offers[].deadlineDay`, `offers[].buyerStanding` and `offers[].evidenceRequired[]`.
- Owner hour breakdown needs `hoursByActivity` (chores, off-farm, free) from the engine; today only totals are published (`observation.ts:5636-5647`).
- A conflict result needs `requestedHours`, `remainingHours` and `postedCents: 0` on the tool's rejected envelope; the client must not infer a refusal from a missing field.
- The receipt needs `grossCents`, `cappedCents`, `netCents`, `hoursBooked`, `ledgerLineId` and `choresUncovered` in settled details; `receiptLinesFromDetails` currently reads top-level primitives (`action-dialog.tsx:984-1012`).
- Custom-work proof needs a machine-bound job view with `completedDay`, `machineId` and `evidenceStatus`. Only `completed`/`daysLate` are published in the form (`action-fields.ts:1021-1024`).
- Keep stress, sleep debt and rest-day recommendation off the player surface; the prompt explicitly scopes fatigue to workload (`observation.ts:5657-5664`).
- Redaction: worker and ledger ids are internal; show the ledger reference as a copyable short code and the worker by name.

## Accessibility

- The hours dial has a text equivalent above it ("Used 8, left 4, of 12"); the existing card already emits one (`people-desk.tsx:771-776`) - keep it verbatim.
- Workload bands carry a word and icon, never colour alone; today the badge is a word only (`people-desk.tsx:746-750`), which is acceptable but should include an icon for redundancy.
- Money and hours use tabular figures with units; capped amounts show both paid and unpaid parts. Today money uses `money()` inside a tabular strip (`people-desk.tsx:819-831`).
- Keyboard: the offer list is a table with an Accept action and the preview is announced before the confirm button. Today offers are `li` elements with small buttons (`people-desk.tsx:838-861`).
- Reduced motion: the dial snaps to its new value, no spinning needle; juice stays at level 1-2 in Guided Farm and below in Manual/AI (`src/_astro/src/game/juice.ts:6-16`).
- Plain copy: "ancillary income" is not shown; the panel and catalog already say "Side income" (`people-desk.tsx:816`; `action-catalog.ts:1312-1315`).
- At 360 px the dial keeps its text equivalent above it, offers become cards, and Preview/Accept are 44 px targets. The current `h-6` buttons (`people-desk.tsx:853`) fail this. Axe cleanliness is `unverified static` until run.
- Names match visible content: "Accept 6 h shift - $240" and a disabled state says "No owner hours left" rather than going blank.

## Player mental model and learnability

- **Prerequisites:** the student knows the owner is also a worker with finite hours; the shared-budget sentence teaches it (`people-desk.tsx:771-776`).
- **Likely misconception:** off-farm work is "free money" done at night. The dial and the pre-filled hours are the correction; today the offer rows show no hours (`people-desk.tsx:838-861`).
- **First success:** taking a short shift, seeing the cash post and watching the chores list adapt.
- **Teaching order:** owner hours -> wage shift -> hour conflict -> custom job -> evidence -> caps.
- **Safe practice:** the practice flag at session start (`src/_astro/src/islands/PlayScreen.tsx:501-507`) can host a short shift; no such scenario exists.

## Usability risks

- **Side income assumed unlimited** - prevention: the shared dial and pre-filled hours in the form; recovery: the conflict message and tomorrow's preview. The dial exists but has no segments (`people-desk.tsx:770`).
- **A capped payment reads as a failed one** - prevention: "paid $X, capped $Y" in a neutral tone; recovery: the history entry keeps both parts. Today no receipt splits them.
- **Custom work pays without proof** - prevention: evidence checklist before Accept; recovery: a link to the completed job. Only a boolean exists (`action-fields.ts:1021-1024`).
- **Trust risk: the dial disagrees with the tool's reported hours** - prevention: one engine status feeds both (`observation.ts:5636-5647`); recovery: a tooltip with last update and breakdown.
- **Accept disabled with an invisible reason** - prevention: reason under the button, not a title attribute; recovery: the job stays listed. Today `title={statusAction.reason}` is used (`people-desk.tsx:757`).
- **A missing hours value reads as zero** - prevention: "unavailable", never 0; recovery: the tooltip's last update time.

## Emotional experience and pacing

- **Before:** mild temptation - side money is easy to imagine; the dial keeps it honest.
- **During:** the arithmetic of a day, made pleasant by a clear dial; decisions stay at level 1 (`juice.ts:6-16`).
- **After:** either extra cash or the honest cost of a tired owner, with no shame in a cap.
- **Peak and ending:** the peak is a custom job settling on time with full pay; the ending is the evening check where the player chooses to stop. Remove the feeling of being punished by an invisible rule.

## Juice and feedback moments

- **Shift settled** (level 2): the cash line posts and the hours dial moves with the amount in words; reduced motion: dial snaps, cash fades in; sound: soft register click, opt-in.
- **Hour conflict** (level 1): the remaining-hours field pulses once with the shortfall; reduced motion: static amber field with the sentence; sound: none.
- **Cap reached** (level 2): the cap bar fills exactly and the receipt splits paid and capped; reduced motion: static split; sound: one low note, opt-in.

## Open questions

- Is a 12-hour owner day legible to students, or should hours be shown as a fraction of a workday? The server publishes a hard cap and a sustainable budget (`observation.ts:5639-5643`).
- Should off-farm work be offered daily or only in certain phases and seasons? Offers are a flat list today (`people-desk.tsx:838-861`).
- How should the game distinguish owner workload from hired-worker injury without confusion? Worker fatigue is modelled in `crew-plan.ts:901-906`, owner wellbeing in `observation.ts:5657-5664`.
- Does a single Side income panel replace the Market desk's custom-hire board cleanly (`market-depth.tsx:928-995`)?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name. **Partial** - "Side income" copy is clean, but offer rows show raw `offerId` (`people-desk.tsx:844`).
- [ ] Every expensive or irreversible action has a preview and confirmation. **Unmet** - no income preview block (`action-dialog.tsx:474-506` is generic).
- [ ] The result is visible in the journal/inbox and inspectable. **Unmet** - no income receipt or journal line.
- [ ] A request beyond remaining owner hours is refused with a plain reason and posts no income. **Partial** - tool reason exists as a tooltip (`people-desk.tsx:757`), not visible text.
- [ ] Accepted hours and rate settle once; the receipt shows hours, gross, cap and net. **Unmet**.
- [ ] A capped payment is reported as paid-with-cap, never a rejection. **Unmet**.
- [ ] Custom work without completed, machine-bound evidence is refused and says what is missing. **Unmet** - only a boolean (`action-fields.ts:1021-1024`).
- [ ] The preview shows hours left before/after, gross, cap and net. **Unmet**.
- [ ] The receipt splits paid and capped amounts and cites the ledger line. **Unmet**.
- [ ] The dial's text equivalent and the tool's reported hours agree. **Partial** - text equivalent exists (`people-desk.tsx:771-776`), no tool breakdown.
- [ ] The custom-job acceptance shows the evidence checklist before the accept control. **Unmet**.
- [ ] No raw offer id or tool name on a player surface. **Unmet** - `offer.offerId` printed (`people-desk.tsx:844`).
- [ ] At 360 px offers become cards and targets are 44 px. **Unmet** - `h-6` buttons (`people-desk.tsx:853`).
- [ ] A test would fail if a request beyond remaining hours posted income. **Unmet on the client** - no joined view to assert against.

## Core dependencies (out of scope)

- Owner-hour bands, conflict checks and cap arithmetic are engine-owned; the UI displays them and never recomputes them (`observation.ts:5636-5647`).
- Ledger posting for wage and custom-work income is engine authority; the receipt mirrors it.
- Worker injury and illness remain the hired-labor system's concern (`crew-plan.ts:901-906`); the owner card does not model them.
- The phase cap and evidence rules must be published by the engine; today only one seasonal cap and a boolean are available (`protocol.ts:1499-1500`; `action-fields.ts:1021-1024`).
- Any value the engine does not publish keeps an honest "unavailable" state rather than a UI estimate.
