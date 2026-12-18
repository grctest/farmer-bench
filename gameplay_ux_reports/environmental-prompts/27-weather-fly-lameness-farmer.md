# Weather, fly and lameness - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/27-weather-fly-lameness-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, and narrower than the old verdict suggested. The Wool panel does render a per-herd `Fly risk {band}` with a danger tone for `high`, alongside fleece age, clip grade, copper band, deficiencies and condition score (`src/_astro/src/components/game/animals-desk.tsx:1257-1339`), with honest not-published states for missing readings (`:1320-1336`). The notable new finding is a vocabulary collision: the client's "hygiene" surface is `sprayer-hygiene-card.tsx`, which is *pesticide sprayer* cleanout and label pre-flight (`src/_astro/src/components/game/equipment-desk.tsx:51`), not barn hygiene. There is no lameness-pressure meter, no footbath programme or membership list, no shearing relief/expiry preview and no managed-versus-unmanaged recap. `flyRiskBand` travels through the `HerdView` index signature (`src/_elysia/app/src/protocol.ts:3966`) with no typed footbath or lameness projection (`src/_elysia/app/src/sessions/observation.ts:2648-2662`), so the engine owns the missing numbers.

## What the prompt asks for

- Month, heat/wet profile and fly/lameness pressure on the herd card before penalties land.
- Fly-strike and lameness penalties as separate named lines, never one mystery health drop.
- Shearing, footbath and barn hygiene showing relief, cost and duration, each changing herd state when done.
- Heat recovery share from shearing shown so the player sees what it buys in a hot month.
- Body-condition drift attributed to managed or unmanaged pressure, with a trend.
- Season recap comparing a managed and an unmanaged stretch.
- Health card with two pressure meters and threshold ticks, husbandry panel with now/last-done/relief-left rows, footbath dialog with exact membership and programme warning, shearing dialog with relief in days, hygiene band panel and condition strip.
- In-dialog receipts: shearing with fleece/fly relief/expiry, footbath listing every herd opted in, hygiene band before → after.
- Scheduling with a day picker bounded to 30 days and relief stated as days remaining, not a bare date.
- Disabled footbath/shearing options with reasons and a next valid action; a scheduled maintenance chip that says `queued`, not done.
- Keyboard path, icon+text meters with threshold labels, tabular figures, 360 px, 44 px targets and axe-clean.
- Brief Manual forms and AI-cockpit views with pressure, penalty and actions taken, plus rejected reasons.

## Current UX support

Legend: yes = a dedicated, labelled player-facing surface; partial = the value is reachable through a generic row, code or unrelated "hygiene" surface; no = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Fly pressure on herd card | partial | partial | partial | `animals-desk.tsx:1306-1312` `Fly risk {band}` with `high → danger`; no threshold tick or driver. |
| Lameness pressure as separate line | no | no | no | No lameness field in the client; `action-fields.ts:202` has a `lameness_score` input option only. |
| Month heat/wet signal with pressures | no | no | no | `weather-strip.tsx:111-141` heat-dome/spike chips; `play/weather-card.tsx:99-103` rain mm/wind m/s; no month-pressure card. |
| Penalty event with cause/size/herd | no | no | no | `src/_astro/src/game/language.ts` has no fly/lameness penalty code surfaced on the animal card; generic tool receipt `game-ui.tsx:489-490`. |
| Shearing with relief, cost, duration | partial | partial | no | `action-catalog.ts:616-624` "Record shearing as a husbandry duty"; `animals-desk.tsx:1263-1284` fleece age and clip; no relief/expiry preview. |
| Heat recovery share | no | no | no | No such figure on any surface. |
| Footbath programme and membership | no | no | no | `language.ts:518-520` creep codes only; no footbath component or membership picker. |
| Barn hygiene band and cleaning | no | no | no | `sprayer-hygiene-card.tsx` is pesticide sprayer hygiene (`equipment-desk.tsx:51`), a different concept. |
| Condition drift with driver | partial | partial | partial | `animals-desk.tsx:1300-1305` condition score; `farm-board.tsx:266-277` health band; no 30-day trend or attribution. |
| Disabled option with visible reason | partial | n/a | n/a | `animals-desk.tsx:1739-1740` `title={a.reason ?? a.description}`; `language.ts:420` "already sheared" is a code, not a disabled row. |
| Scheduling with bounded day picker | no | no | no | `plan-tray.tsx:15-129` has no maintenance scheduling; no 30-day bound. |
| In-dialog receipts with expiry/membership | no | no | no | Generic `Tool receipt` (`game-ui.tsx:489-490,543-568`). |
| Empty / not-published states | yes | partial | partial | `animals-desk.tsx:1320-1323` no copper/condition/fly reading; `:1327-1332` fleece only on sheep; `:1333-1336` FAMACHA not published. |
| Glossary first-use terms | no | n/a | n/a | `glossary.ts:894-900` is `herd-work day`; no fly-strike, footbath or hygiene-band term. |
| 360 px / 44 px / reduced motion | partial | n/a | n/a | `<section aria-label="Wool and small ruminant">` `:1317`; tabular `:394,754,1314`; buttons 24–36 px (`button.tsx:21-31`); `global.css:216-236`. |
| Season recap managed vs unmanaged | no | no | no | `src/_astro/src/game/season-recap.ts:393-452` weather rows only. |
| Raw ids / codes on player copy | partial | partial | partial | `animals-desk.tsx:1985` herd id; `:1733-1746` raw "Next step: {enablingTool}". |

## Gaps

- **One pressure, not two.** `animals-desk.tsx:1306-1312` shows only `Fly risk {band}`; lameness pressure has no field, no meter and no threshold. The prompt's core distinction — heat months bring flies, wet months bring lame feet — cannot be taught.
- **The band is a row, not a meter.** Fly risk is a `HerdLine` with a danger tone for `high` (`:1306-1312`), not a meter with a threshold label; there is no driver line tying it to month heat.
- **Shearing has no deal.** `action-catalog.ts:616-624` records shearing, and the wool panel shows fleece age and clip grade (`:1263-1284`), but there is no crew/cost/hours preview, no relief in days and no expiry day. `language.ts:420` "already sheared" is a code, not a disabled row with a reason.
- **No footbath.** Membership, solution cost per dip and programme warning are absent; `language.ts:518-520` is about creep temperature, not footbath. The prompt's central misconception — that dipping is a one-herd treatment — has no corrective dialog.
- **No barn hygiene.** The only "hygiene" component is pesticide-sprayer cleanout (`sprayer-hygiene-card.tsx`; `equipment-desk.tsx:51`), which would mislead a player looking for barn hygiene.
- **No condition trend or attribution.** `:1300-1305` is a single condition score; there is no 30-day arrow or managed/unmanaged driver text.
- **No receipts, no scheduling, no recap.** The generic tool receipt cannot list opted-in herds or an expiry day; `plan-tray.tsx` cannot schedule maintenance bounded to 30 days; `season-recap.ts:393-452` has no health chapter.
- **Accessibility.** The fly row has no threshold in its accessible name; buttons are 24–36 px (`button.tsx:21-31`); no 44 px rule on animal cards.

## Proposed UX

- **Add a Health card to the existing Animals desk**, not a new desk. Month and its heat/wet profile in words, then two meters — `Fly pressure` and `Lameness pressure` — each with a threshold tick, a level word and a driver line (`warm month, flies`, `wet month, soft feet`). Extend `MetricGauge` (`game-ui.tsx:138-207`) with a threshold marker and include the level plus threshold in `aria-valuetext`.
- **Husbandry panel.** Rows for Shear, Footbath and Barn clean with `now` status, last done, relief left in days, cost and the button that starts it. Reuse `WorkspaceTabs` (`workspace-tabs.tsx:15-90`) for the Health tab.
- **Shearing dialog.** Herd and crew pickers, cost and hours previewed, and a plain line `Relief for the hot months, not a permanent cure — 60 days left`. The receipt records fleece cleared, fly relief and expiry day.
- **Footbath dialog.** Solution select with cost per dip, and a herd multi-select that defaults to none and lists every herd that will be opted in before Review, with `Opting in starts the whole parasite programme`. Already-opted herds stay in the list disabled with `already opted in — another dip adds no relief` and an offer to review membership. The receipt lists every herd and its relief.
- **Barn hygiene panel.** Current hygiene band, what raised or lowered it, and cleaning cost; the receipt shows band before → after. Do not reuse the pesticide-sprayer hygiene card for this; label it clearly as a different surface.
- **Condition strip.** Body-condition score with a 30-day trend arrow and a note naming the driver (`managed: sheared day 180`, `unmanaged: wet month`).
- **Scheduling and receipts.** A day picker bounded to the next 30 days with relief stated as days remaining; the plan chip says `queued` and keeps the row's `now` status until the work order runs. All three actions end in the existing receipt stage (`action-dialog.tsx:1043-1108`).
- **Recap `Health` block.** Managed versus unmanaged pressure, lame-free days, dips done and condition trend.
- **Primary flow:** Health card → read two meters → shear/footbath/clean → preview membership and relief → confirm → receipt → watch condition → recap.

## Data and server needs

- Project typed `flyPressure`, `lamenessPressure`, `threshold`, `driver` and `reliefDaysRemaining` on the herd view; today only `flyRiskBand` rides the index signature (`protocol.ts:3966`) and `herdWorkDeskView()` has no footbath or lameness fields (`observation.ts:2648-2662`).
- Project a footbath programme view with `solution`, `costPerDip`, `memberHerds`, `alreadyOptedReason` and `programmeWarning`, through `previewDetails` caps (`preview-details.ts:4-8,20-64`).
- Project shearing and hygiene quotes with `costCents`, `crew`, `hours`, `reliefDays`, `expiryDay` and `basis`; keep unit-bearing keys.
- Project a condition trend series with a named driver; keep inside the 14-field record cap (`records.ts:167,216-232`) or as a typed view.
- Add a husbandry decision record so the recap can compare managed and unmanaged stretches.
- Translate `enablingTool` strings into words at the projection boundary; keep raw codes in technical detail only.
- Redaction: herd health data are session data; keep provenance to the allowlist in `src/_elysia/app/src/redact.ts:25-45`.

## Accessibility

- Keyboard path: Health card → husbandry panel → action dialog → confirm, with `useFocusTrap` (`use-focus-trap.ts:7-59`) restoring focus to the meter. Add an unconditional Escape close (`action-dialog.tsx:262-271` handles only dirty forms).
- Pressure and condition use words and icons, not only colour; each meter's accessible name includes its pressure word, value and threshold.
- Body-condition score, cost and hours use tabular figures (`animals-desk.tsx:394,754,1314`); estimates are labelled.
- Reduced motion: meters snap to their values and fly/dust particles are decorative; `global.css:216-236` disables keyframe classes.
- Plain words for fly-strike, footbath, hygiene band and body condition with first-use tooltips; add glossary entries (`glossary.ts` has none).
- 360 px: husbandry rows and dialogs stack in one column with no horizontal overflow, and Shear/Footbath/Clean controls are ≥44 px (current buttons 24–36 px, `button.tsx:21-31`).
- Axe: not run in this static pass. Check the multi-select membership list, disabled reasons in text, meter names and focus return.

## Player mental model and learnability

- **Prerequisites:** hot weather brings flies, wet ground is hard on feet, and clean dry shelter helps.
- **Likely misconception:** dipping the footbath is a one-herd treatment, or relief is permanent. The membership list and relief countdown correct both.
- **First success:** shearing in a hot month and watching the fly meter fall with the relief shown.
- **Teaching order:** month signal → pressure meters → shearing → footbath → hygiene → condition, through one season.
- **Safe practice:** Practice mode with a small herd; actions are previewed and a footbath programme can be reviewed before more herds are added.

## Usability risks

- **Dipping opts more herds into the programme than intended** - prevention: the dialog lists every herd that will be opted in and defaults to none; recovery: the membership panel allows review before the next dip.
- **Penalty blamed on the wrong pressure** - prevention: separate fly and lameness lines with sources; recovery: the event card shows each and links to the herd record.
- **Relief expiry missed** - prevention: a countdown and a warning three days before; recovery: the schedule action is on the card.
- **Condition drop read as random** - prevention: the condition strip names its driver; recovery: history shows managed versus unmanaged periods.
- **Trust risk — a single band with no threshold** - prevention: show both pressures with thresholds and drivers (`animals-desk.tsx:1306-1312` has none) and label estimates; recovery: the receipt and recap reconcile.
- **A herd already in the programme offered again with no explanation** - prevention: keep it disabled with `already opted in — another dip adds no relief` (`entity-options.ts:84-115` is the grouping pattern); recovery: the dialog offers a review instead.
- **A scheduled maintenance looks done** - prevention: the plan chip says `queued` and the husbandry row keeps `now` until the work order runs; recovery: the queue shows the day and a cancel.

## Emotional experience and pacing

- **Before:** seasonal awareness — the calendar says what is coming.
- **During:** purposeful maintenance, with a spike of decision when a penalty is near.
- **After:** quiet satisfaction when condition holds, and an honest reckoning when a month was missed.
- **Peak and ending:** the hot month survived with the herd in good condition is the peak; the year's health recap is the ending. Remove guilt-tripping — show the cost of a miss as a lesson, not a scolding.

## Juice and feedback moments

- **Pressure meter crosses a threshold** (level 1): the meter steps and the threshold label turns to `near`, with the driver named; reduced motion: label changes in place; sound: none.
- **Shearing completes** (level 2): the fleece badge clears and the fly meter eases; reduced motion: badges and final values; sound: soft clippers, opt-in.
- **Wet month ends** (level 3, earned): the recap counts lame-free days and dips done once; reduced motion: static recap; sound: a low steady tone, opt-in.
- **Footbath programme confirmed** (level 2): the membership list settles with every herd named; decision surface stays calm; reduced motion: static list; sound: none.

## Open questions

- Should the pressure meters be one combined herd-health score or always two?
- How long should shearing relief last before it feels like a chore rather than a strategy?
- Is the footbath better taught as a herd action or a farm-wide programme?
- How should barn hygiene be distinguished from the existing pesticide-sprayer hygiene card in navigation?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON, a tool name, an enabling tool string or a herd id.
- [ ] Every expensive or irreversible action has a preview and a confirmation and ends in a receipt.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Fly and lameness pressure appear as separate named lines with their drivers and thresholds.
- [ ] Shearing shows heat and fly relief and how long it lasts before confirmation; the receipt records the expiry day.
- [ ] The footbath dialog lists every herd that will be opted into the programme before it is confirmed.
- [ ] Barn hygiene shows its band and the effect of cleaning, distinct from pesticide sprayer hygiene.
- [ ] A penalty event names its pressure, size and herd; condition drift is attributed to managed or unmanaged pressure.
- [ ] Herd, crew, solution and day are pickers; footbath membership is a multi-select that lists every herd before confirm.
- [ ] A disabled footbath or shearing option states its reason and links to the enabling action; a scheduled chip reads `queued`.
- [ ] At 360 px the Health card and dialogs have no horizontal overflow, controls are 44 px, axe is serious/critical clean, and meters' names include values and thresholds.
- [ ] A test names the behaviour: the footbath confirm lists every opted-in herd and the receipt records each one's relief.

## Core dependencies (out of scope)

- The husbandry penalties, shearing relief, heat recovery share, hygiene effects and condition drift are engine calibration; the UI displays them.
- The nightly herd pass owns pressure, penalties and condition; the UI previews and reports.
- Weather decides the hot and wet months; the UI attributes them.
- Any value the engine does not publish keeps an honest unavailable state rather than a UI estimate.
