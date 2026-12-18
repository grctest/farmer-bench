# Heat-dome extreme - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/13-heat-dome-extreme-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported on arming, not on odds, preparation or impact. The Weather strip is unusually explicit: it shows `heat dome armed / not armed`, `hot streak N/required` and `trigger N°C`, plus a heat-spike probability band with min/max uplift and active months, and a "Not published" line when arming or spike probability is missing (`src/_astro/src/components/game/weather-strip.tsx:85-101,123-147,185-189`). The season recap carries `Heat dome: Armed/Not armed · N hot day streak` (`src/_astro/src/game/season-recap.ts:440-451`). The glossary defines Flood window and Ditch but not heat dome (`src/_astro/src/game/glossary.ts:324-335`). What is absent is the prompt's core: no return interval, no magnitude band or probability range, no preparation dialog with costed shade/water steppers, no impact report naming affected entities and losses, no compound note, and no honest "preparation was not wasted" outcome when the dome does not fire. The Disaster desk's response recap is advisory only — a score /100 that never mints cash (`src/_astro/src/components/game/disaster-desk.tsx:158-224`) — so it cannot carry a preparation receipt.

## What the prompt asks for

- Dome outlook: trigger band, return interval ("about 1 in 7 years"), magnitude band as a probability range.
- Planting/work windows planned against the outlook, with uncertainty explicit.
- An arming tracker counting consecutive hot days toward the trigger each day.
- Impact report mapping magnitude bands to named effects and attributed losses per entity.
- Compound events naming every contributing hazard without a precise multiplier.
- Season recap showing dome cost and whether planning paid, including a no-fire season with residual readiness value.
- A preparation dialog with field/stock/water pickers, bounded unit-labelled steppers defaulted to current need, and an in-dialog receipt with `Do another`.
- Return-interval explainer and disabled preparation options with written reasons.
- Honest probability ranges, `not published` states, calm 360 px one-column layout, 44 px chips, axe clean.
- Manual climate forms and an AI cockpit event view with trigger state, magnitude, interval and calls.

## Current UX support

Legend: yes = dedicated labelled surface; partial = via a generic chip/score; no = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Dome armed / hot streak / trigger | partial | partial | partial | `src/_astro/src/components/game/weather-strip.tsx:123-137` shows armed state, `hot streak N/N`, trigger °C; `src/_astro/src/game/season-recap.ts:440-451`. |
| Trigger band / magnitude band | no | no | no | Only a single `triggerTempC` number is shown (`weather-strip.tsx:133-135`); no magnitude band or range. |
| Return interval / "about 1 in 7" | no | no | no | No return-interval value in any frontend view. |
| Heat-spike probability band | partial | partial | partial | `spikeProbabilityBand` with `probabilityPct`, `minUpliftC`, `maxUpliftC`, `activeMonths` (`weather-strip.tsx:138-147`); not labelled a return interval. |
| Arming tracker day chips | partial | partial | partial | A single `hot streak N/N` chip (`weather-strip.tsx:128-132`); no per-day chips or days-remaining text. |
| Planting preview dome shading | no | no | no | No planting-date preview (`src/_astro/src/components/game/action-dialog.tsx:477-524`). |
| Preparation dialog / readiness | no | no | no | No shade/water preparation action; `action-catalog.ts:1549-1567` has incident/flood actions only. |
| Impact report per entity | no | no | no | `DisasterEventCard` shows affected systems, not per-field/herd/crew losses (`src/_astro/src/components/game/disaster-desk.tsx:68-156`). |
| Compound note | partial | partial | partial | `compoundFactor` appears as `compound ×N` in the event hint (`disaster-desk.tsx:86`); no named contributing hazards. |
| Season recap cost vs planning | no | no | no | `season-recap.ts:440-451` shows armed state only; no cost or planning verdict. |
| No-fire season residual value | no | no | no | No preparation record exists to carry residual readiness. |
| Unpublished states | partial | partial | partial | Weather strip "Not published" line (`weather-strip.tsx:185-189`); `NotPublished` and a Recovery ledger absent reason (`disaster-desk.tsx:139-146`). |
| Units / 360 px / 44 px / axe | partial | n/a | n/a | °C shown; chips are `text-[10px]`, buttons 24-36 px (`src/_astro/src/components/ui/button.tsx:21-31`). |

## Gaps

- **Odds are a single number at best.** The spike chip prints a bare `probabilityPct` (`weather-strip.tsx:138-147`) and no return-interval explainer; the prompt forbids a settled single number for a probability.
- **Magnitude is a trigger temperature, not a band.** `triggerTempC` is one number (`weather-strip.tsx:133-135`); there is no magnitude band with a probability range.
- **Arming has no daily tracker.** Only a cumulative `hot streak N/N` chip exists (`weather-strip.tsx:128-132`); no day chips, no "if the next 2 are hot" sentence.
- **No preparation path.** There is no shade/water work order or readiness state; the nearest verbs are `respond-incident` and `protect-flood-assets` (`src/_astro/src/game/action-catalog.ts:1549-1567`), which are flood-oriented.
- **Impact is advisory.** `ResponseRecap` reports a containment rate and a score /100 and explicitly says no payment and no loss removed (`src/_astro/src/components/game/disaster-desk.tsx:158-224`), so per-entity losses cannot be read.
- **Compound is a factor word, not named hazards.** `compound ×N` (`disaster-desk.tsx:86`) is not the prompt's "name every contributing hazard".
- **No recap lesson.** `season-recap.ts:440-451` only reports armed state; no cost, no planning verdict, no no-fire residual.
- **Raw tool names in player copy.** Disaster cards print `view.enablingTool` and `source.enablingTool` (`disaster-desk.tsx:59,240,280`) — the pattern to avoid in the new card.

## Proposed UX

- **Extreme heat card in the Weather strip, no new desk.** A calm amber card: `Extreme heat possible this season: about 1 in 7 at this severity`, trigger band (`5+ days above the heat threshold`) as a range, magnitude band as a range, and a one-line return-interval explainer: "Return interval means how often a season this hot is expected, not how long until the next one." Replace the bare spike percent with a range + "about 1 in 7" + an estimate tag.
- **Arming tracker.** A row of day chips, each hot day filled, with `3 of 5 hot days - if the next 2 are hot, the dome arms` and the forecast band beside it. Under reduced motion, chips fill without pulse (`src/_astro/src/game/juice.ts:4-16`).
- **Preparation dialog from the heat card.** Field preselected and shown by name and acres; shade stock and water source pickers listing what the farm has; bounded steppers with units (e.g. `Water per day · 200-2,000 gal`, whole numbers) defaulted to current need. Show cost, expected benefit labelled *estimate* and the honest chance the dome may not fire. Disabled options stay listed with reasons (`shade already deployed here`, `no water source connected`) rather than vanishing. End on an in-dialog receipt with fields prepared, shade/water booked, cost and readiness before→after, plus `Do another` / `Done` (`src/_astro/src/components/game/action-dialog.tsx:1043-1102`).
- **Impact report in the Disaster desk.** Replace the advisory score emphasis with per-entity rows: affected field/herd/crew, band applied, loss as a number, and a compound note naming every hazard. Keep the score secondary and never treat it as cash.
- **No-fire outcome.** When the streak ends early, the receipt and recap say `The hot streak ended at 3 days. Preparation was not wasted - shade stays ready for the next one.`
- **Season recap `Extreme heat` panel** with dome cost and a plain planning verdict, including no-fire seasons.
- **Empty state:** `No extreme heat this season so far. The outlook updates as the regime is drawn.`
- **Primary flow:** Weather strip → heat card → arming tracker → preparation → receipt → impact report → recap.
- **Reused building blocks and mode treatment:** the weather strip for the outlook and arming tracker, the existing action dialog with field/stock/water-source pickers and bounded steppers for preparation, `NotPublished` for an unpublished impact band, the plan queue and crew panel for heat-safety duties, the journal/inbox for the event and receipt lines, Records for past seasons, the Disaster desk for the impact report and the season recap for cost versus planning. Guided Farm gets the outlook/preparation flow at level 2 (the single arming wave at level 3, once); Manual stays brief with climate and field-status forms at level 1; the AI cockpit shows trigger state, magnitude band, return interval and the calls that acted on them in its event view/log (`src/_astro/src/components/ai/live-output.tsx:71-99`) at level 0-1. Suggestions may flag preparation but never spend shade or water automatically.

## Data and server needs

- Publish a dome outlook with trigger band, return interval, magnitude band and probability range, each with a `published` flag; do not derive odds in the client (`src/_elysia/app/src/sessions/observation.ts:17-77`).
- Publish a per-day arming history so the client can draw chips rather than a single cumulative count.
- Publish preparation options (shade stock, water sources) with bounds, costs and expected benefits, and a readiness state that persists into the receipt and recap.
- Publish an impact report keyed by entity with band, loss and every contributing hazard; keep `compoundFactor` as a secondary hint (`src/_astro/src/components/game/disaster-desk.tsx:86`).
- Add dome cost and planning verdict rows to the recap (`src/_astro/src/game/season-recap.ts:440-451`).
- Keep seed redaction (`src/_elysia/app/src/sessions/preview-details.ts:8,30`) and publish display names; remove raw `enablingTool` strings from copy.

## Accessibility

- Keyboard path: Weather strip → heat card → arming tracker → preparation dialog → impact report; focus/trap in `src/_astro/src/components/game/action-dialog.tsx:282-285` and `src/_astro/src/hooks/use-focus-trap.ts:54-57`.
- Bands carry a text range and severity word; no colour-only heat map; temperatures °C with tabular figures; probabilities written as "about 1 in 7" beside any percent.
- Reduced motion: arming chips fill without pulse and impact numbers snap (`src/_astro/src/styles/global.css:216-218,263-264`).
- 360 px: card, tracker and dialog in one column with no overflow; chips and steppers at least 44 px — current buttons are 24-36 px (`src/_astro/src/components/ui/button.tsx:21-31`).
- Axe serious/critical clean with the preparation dialog open; accessible name matches "Prepare for extreme heat"; capacity and cost changes announced in words, not only as a bar.
- Add glossary entries for Return interval, Magnitude band and Heat dome.

## Player mental model and learnability

- **Prerequisites:** heat hurts crops, animals and people; some seasons are hotter than others.
- **Likely misconception:** a 1-in-7 event is due this year, or the dome is certain once it is hot. The return-interval explainer and arming tracker correct both.
- **First success:** watching arming chips fill and understanding exactly why the dome did or did not fire.
- **Teaching order:** outlook → arming → impact on one entity → preparation → compound note → recap.
- **Safe practice:** practice mode with a guaranteed dome to see the whole arc once without risking the real season.

## Usability risks

- **Return interval read as a countdown** - prevention: explainer beside the number, wording "about 1 in 7 seasons"; recovery: recap shows seasons drawn so far.
- **Preparation skipped as "probably won't happen"** - prevention: show impact-band cost beside preparation cost; recovery: residual readiness after a no-fire season.
- **Magnitude band read as a precise forecast** - prevention: range, label, no single certain peak; recovery: impact report uses settled values.
- **Compound loss misattributed to the dome** - prevention: impact report names every hazard; recovery: journal keeps events separate.
- **Trust risk: probability shown as settled** - prevention: always a range with "about 1 in 7" and an estimate tag; recovery: impact report and recap use settled values.
- **Preparation option disabled with no reason** - prevention: keep it listed with the reason written out; recovery: link to the missing step.

## Emotional experience and pacing

- **Before:** a low rumble of anticipation — something big might come, and there is time.
- **During:** rising attention as chips fill, then a sharp, fair hit when impact lands.
- **After:** exhausted but informed — the report is readable and the loss explained.
- **Peak and ending:** the day the dome arms; the ending is the impact report. Remove spectacle: no screen shake, no klaxon, no fake drama for a probabilistic event.

## Juice and feedback moments

- **Arming chip fills** (level 2): one chip settles with a small warm glow and the days-remaining text ticks; reduced motion: chip/text swap; sound: none.
- **Dome arms** (level 3, earned, once): a single wide amber wave crosses the weather strip and the event badge appears; reduced motion: badge with a 200 ms highlight; sound: one low sustained note, opt-in.
- **Impact report settles** (level 2): each entity's loss line appears in order; reduced motion: all at once; sound: none.
- **Season recap** (level 1): cost and verdict appear quietly.
- No celebration when the dome does not fire; the dome arms at most once (`src/_astro/src/game/juice.ts:4-16`).

## Open questions

- Does a rare event teach better through a guaranteed practice dome or waiting for a real one?
- Should the arming tracker be visible all summer or only when the outlook says possible?
- How does a player judge whether preparation was worth it when the dome never fires?
- Is the return-interval concept worth teaching in year one?

## Acceptance criteria

- [ ] A student completes the core task without JSON or a tool name.
- [ ] Every expensive action has a preview and confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Outlook shows trigger band, return interval and magnitude band as a labelled probability range.
- [ ] Arming tracker shows consecutive hot days toward the trigger each day.
- [ ] Impact report names each affected entity and attributes its loss to the settled band.
- [ ] A season without a dome is reported honestly with residual readiness.
- [ ] Compound events name every contributing hazard.
- [ ] Preparation ends in an in-dialog receipt with fields, cost and readiness before→after, and `Do another`.
- [ ] Pickers use readable labels, bounded unit-labelled steppers defaulted to current need, no raw ids.
- [ ] Disabled preparation options keep a written reason; probability is a labelled range everywhere.
- [ ] At 360 px the card has no overflow, dialog is axe serious/critical clean and Escape returns focus.
- [ ] A test names the behaviour: no dome still shows the preparation's residual readiness on the receipt.

## Core dependencies (out of scope)

- Whether the dome arms, its magnitude band and annual probability are engine/calibration decisions; the UI displays them.
- Compounding with overlapping events is engine behavior; the UI may show components but must not invent a multiplier.
- Whether the regime injects multi-day temperatures into daily weather is engine behavior; the UI must not draw a dome the weather did not produce.
- Disaster assistance and settlement remain engine authority.
