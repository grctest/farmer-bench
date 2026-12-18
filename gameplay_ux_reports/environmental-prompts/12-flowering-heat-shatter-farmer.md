# Flowering heat and shatter - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/12-flowering-heat-shatter-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported on weather hazard signalling, not on the two-loss teaching loop. The Weather strip publishes a heat-spike probability band with min/max uplift and active months, plus spray/harvest/outdoor work-window verdicts and a 7-day temperature band (`src/_astro/src/components/game/weather-strip.tsx:138-169,43-68`), and the glossary defines GDD and Vernalization (`src/_astro/src/game/glossary.ts:44-58`). But there is no anthesis estimate or stage ladder with a flowering marker, no date preview that moves flowering relative to a hot window, no separate heat-at-flowering and late-dryness shatter cards, no irrigation-at-flowering or harvest-priority decision with costed effect, and no harvest summary attributing two losses. Crop development is a single `gddFraction` percent chip (`src/_astro/src/game/crop-plan.ts:113-121`), and `work-window.ts` knows a `shatter` window kind without exposing it as a risk to the player (`src/_astro/src/game/work-window.ts:3`). The prompt's first success — sliding a hot window off the flowering date — has no surface.

## What the prompt asks for

- Predicted anthesis date from GDD with a heat/dryness outlook beside it, as a labelled range.
- A planting-date preview moving anthesis into or out of a hot window, with honest uncertainty.
- Two separate losses: heat at flowering cutting grain set, and late dryness shattering ripe grain.
- Actions while it matters: irrigate, prioritize harvest, or accept a reduced stand, each costed.
- Harvest and sale ticket reconciling grain set survived vs shattered, attributed to the event.
- No invented counterfactual when the engine cannot produce one.
- A flowering watch card, stage ladder with anthesis marker, heat/shatter alert cards and empty state.
- Irrigation and harvest-priority receipts pairing cost with estimated effect.
- Honest unavailable states for stage projections and heat outlook; °C/percent/bushels units, 360 px, 44 px, axe clean.
- Manual field/climate forms and an AI cockpit view of stage, heat and harvest-outlook reads.

## Current UX support

Legend: yes = dedicated labelled surface; partial = via a generic chip/strip; no = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Anthesis estimate / range | no | no | no | No anthesis value is read; only `gddFraction` percent (`src/_astro/src/game/crop-plan.ts:113-121`). |
| Stage ladder with flowering marker | no | no | no | `FieldTile.stage` is one word (`src/_astro/src/game/view-model.ts:175-176`); `growth-stage.ts` supplies bands, not a ladder. |
| Heat outlook across anthesis | partial | partial | partial | `heat spike {pct}% · +min-max °C · months …` in the weather strip (`src/_astro/src/components/game/weather-strip.tsx:138-147`); 7-day temperature bands (`:43-66`). |
| Planting-date anthesis preview | no | no | no | Action-dialog preview is generic (`src/_astro/src/components/game/action-dialog.tsx:477-524`). |
| Heat-at-flowering grain-set loss | no | no | no | No grain-set factor in the frontend; `attributeLosses` sums generic loss percentages (`src/_astro/src/game/harvest-attribution.ts:239-289`). |
| Late-dryness shatter loss | partial | partial | partial | `work-window.ts:3` lists a `shatter` window kind; `WorkWindowStrip` can draw it (`src/_astro/src/components/game/work-window-strip.tsx:15-71`), but no risk meter or loss line exists. |
| Irrigate at flowering | partial | partial | partial | An irrigation wizard exists (`src/_astro/src/components/game/irrigation-pass-wizard.tsx:1-24`) but is not bound to flowering or a heat decision. |
| Harvest priority / trade-off | no | no | no | Harvest action exists in the catalog but no timing trade-off card (`src/_astro/src/game/action-catalog.ts`). |
| Harvest two-loss summary | no | no | no | `lot-quality.ts:119-147` shows grade/test weight/dockage, not heat vs shatter attribution. |
| Sale ticket with settled grade | partial | partial | partial | Grain sale wizard shows grade and an estimate note (`src/_astro/src/components/game/grain-sale-wizard.tsx:161`); no heat/shatter line. |
| Honor no-counterfactual | partial | partial | partial | Recap has no counterfactual machinery (`src/_astro/src/game/season-recap.ts:393-452`); nothing invented, but nothing paired either. |
| Unavailable projection | partial | partial | partial | Weather strip has a "Not published" line (`weather-strip.tsx:185-189`); `NotPublished` component (`src/_astro/src/components/common/game-ui.tsx:209-219`). |
| Units / named entities / 360 px | partial | partial | partial | °C and mm labelled in weather cells; raw ids on field rows (`field-desk.tsx:1219`); buttons 24-36 px (`src/_astro/src/components/ui/button.tsx:21-31`). |

## Gaps

- **Flowering has no date.** Anthesis is nowhere in the frontend; GDD is a percent chip (`src/_astro/src/game/crop-plan.ts:113-121`), so a heat window cannot be placed against a sensitive stage.
- **The two losses are not distinguished.** `work-window.ts:3` names `shatter` as a window kind and `WorkWindowStrip` can draw it (`work-window-strip.tsx:15-71`), but there is no grain-set loss card, no shatter meter and no separate receipt line.
- **No costed decision at flowering.** The irrigation wizard is a general water surface (`irrigation-pass-wizard.tsx:1-24`) with no heat-exposure reduction or flowering binding; there is no harvest-priority verb with a trade-off.
- **No harvest reconciliation.** `lot-quality.ts:119-147` and `grain-sale-wizard.tsx:161` present settled grade and dockage but no attribution of bushels to heat vs shatter.
- **Heat uncertainty is present but unbound.** The spike band is a farm-level chip (`weather-strip.tsx:138-147`) with no field or stage, so "across anthesis" cannot be evaluated.
- **Glossary gaps.** No anthesis, grain set, shatter or flowering-heat entry; GDD and Vernalization exist (`src/_astro/src/game/glossary.ts:44-58`).
- **Raw tool names pattern.** Other cards print `enablingTool` verbatim (`src/_astro/src/components/game/winter-wheat-card.tsx:304,324-327`; `src/_astro/src/components/game/disaster-desk.tsx:240,280`); the new cards must not follow it.

## Proposed UX

- **Flowering watch card on the Crop desk, no new desk.** `Anthesis Jun 28 – Jul 2 (estimated)` as a range, a 7-day heat strip with a text line per day, a dryness index and a shatter meter that appears only once the crop dries. The range carries "estimated" in its accessible name; no single confident date.
- **Stage ladder with anthesis marker.** Reuse `WorkWindowStrip` grammar (`src/_astro/src/components/game/work-window-strip.tsx:15-71`) for the stage ladder: reached/current/projected/locked states with a bracketed projected date when estimated.
- **Planting preview in the plant dialog.** A small sow→anthesis→harvest timeline with the hot window shaded as an estimate; moving the date shifts anthesis and the gate status. Once emerged, the preview says "next season" — it cannot rescue this season's stand.
- **Two separate alert cards.** *Heat at flowering*: the hot day, grain-set loss in percent and bushels, and two honest verbs — irrigate or accept and harvest. *Shatter*: dryness level, standing bushels at risk and a harvest-priority verb with the trade-off (`shatter saved` vs `grain not yet filled`). Neither card carries a recommended button.
- **Irrigate / harvest-priority dialogs** with cost and water charge, expected reduction in heat exposure or shatter saved, both labelled estimates. Each ends in an in-dialog receipt pairing cost with effect, kept beside the accepted estimate until dismissed (`src/_astro/src/components/game/action-dialog.tsx:1043-1102`).
- **Harvest summary** with one line each: grain set, heat-attributed loss, shatter-attributed loss, final bushels and grade. Sale ticket names the settled grade, not an invented number.
- **Empty state:** `No flowering yet. The heat watch opens when the crop reaches stem extension.`
- **Primary flow:** Crop desk → flowering watch → stage ladder → planting preview (if not emerged) → heat alert → irrigate/harvest decision → receipt → harvest summary → sale.
- **Reused building blocks and mode treatment:** the weather strip for the heat outlook, `WorkWindowStrip` grammar for the stage ladder and harvest window, `MetricGauge` for the shatter meter with an `estimate` tag, `NotPublished` for an unavailable anthesis projection, the irrigation-pass wizard and harvest action dialog with field/machine/lot pickers, the plan queue and crew panel for harvest-priority orders, the journal/inbox for event lines, Records for past windows, the grain sale wizard for the settled ticket and the season recap for the two-loss lesson. Guided Farm gets the watch/decision flow at level 2; Manual stays brief with field-status and climate forms at level 1; the AI cockpit shows the stage, heat and harvest-outlook reads with their deltas in its log (`src/_astro/src/components/ai/live-output.tsx:71-99`) at level 0-1. Suggestions may flag a hot window but never irrigate or harvest on the player's behalf.

## Data and server needs

- Publish an anthesis estimate as a range with an `estimate` flag and a stage ladder with projected dates (`src/_elysia/app/src/sessions/observation.ts:17-77`).
- Publish a heat-at-flowering factor with maximum temperature, day and grain-set loss, and a separate shatter factor keyed to dryness — never fold them into one generic loss percentage.
- Publish an irrigation-at-flowering effect (expected heat-exposure reduction) and a harvest-priority trade-off (shatter saved vs unfilled grain), both labelled estimates in the preview and receipt.
- Add heat and shatter lines to the harvest lots and the sale ticket so `attributeLosses` can attribute by field (`src/_astro/src/game/harvest-attribution.ts:239-289`).
- Keep seed redaction (`src/_elysia/app/src/sessions/preview-details.ts:8,30`) and publish field/machine/lot display names; do not copy the raw `enablingTool` pattern from other cards.
- Where the engine cannot produce a counterfactual planting, publish an explicit `not run` state rather than an estimate.

## Accessibility

- Keyboard path: stage ladder → flowering card → irrigate/harvest dialog → confirm → harvest summary; focus/trap in `src/_astro/src/components/game/action-dialog.tsx:282-285` and `src/_astro/src/hooks/use-focus-trap.ts:54-57`.
- Temperatures, losses and bushels with units and tabular figures; estimates visually distinct from settled (`src/_astro/src/components/common/game-ui.tsx:180-187`).
- Heat and shatter severity use icon + text; the heat strip has a text description per day; anthesis range's accessible name includes "estimated".
- Reduced motion: grain-set count snaps and heat strip does not animate (`src/_astro/src/styles/global.css:216-218,263-264`).
- 360 px: flowering card keeps range and strip in one column; two-loss lines stack; 44 px buttons — current buttons are 24-36 px (`src/_astro/src/components/ui/button.tsx:21-31`).
- Axe serious/critical clean with the flowering and irrigate dialogs open; scan the new heat strip's text equivalent.
- Add glossary entries for Anthesis, Grain set and Shatter.

## Player mental model and learnability

- **Prerequisites:** weather can hurt a crop at different times and harvest timing matters.
- **Likely misconception:** heat and dryness are the same problem, or a later harvest is always bigger. Separate cards and a paired trade-off correct both.
- **First success:** reading the anthesis estimate and moving a planting date in the preview to slide the hot window off flowering.
- **Teaching order:** stage/anthesis → heat at flowering → grain-set loss → late dryness → shatter → harvest trade-off → reconciliation.
- **Safe practice:** preview free to change; practice mode lets the player watch a heat event with no cash consequence.

## Usability risks

- **Anthesis read as exact** - prevention: always a range with "estimated"; recovery: stage ladder shows the actual stage when it arrives.
- **Heat and shatter conflated** - prevention: separate cards and separate receipt lines; recovery: harvest summary attributes each.
- **A planting-date fix expected to rescue this season** - prevention: preview says "next season" once emerged; recovery: this season's cards offer irrigate or harvest.
- **Irrigation assumed free** - prevention: dialog shows cost and water charge before Confirm; recovery: ledger receipt.
- **Disabled Irrigate with no visible reason** - prevention: with no water right left keep the button with `no water left - next allocation day 5`; recovery: harvest-priority path remains offered.
- **Missing shatter read as no risk** - prevention: `shatter estimate unavailable` on the meter; recovery: harvest summary reports what settled.

## Emotional experience and pacing

- **Before:** focused anticipation — the crop is healthy and the clock is running.
- **During:** a squeeze of tension when the heat outlook turns warm across the anthesis estimate, then relief or resolve after the decision.
- **After:** fairness — "I irrigated and it helped" or "I accepted the loss and understood why" — both legible.
- **Peak and ending:** the hot day landing near flowering; the ending is the harvest summary. Remove dread: no flashing red, no implied inevitability.

## Juice and feedback moments

- **Anthesis estimate tightens** (level 1): range narrows as GDD accrues and the marker eases; reduced motion: final range; sound: none.
- **Heat day lands at flowering** (level 2): hot-day chip fills, grain-set meter drops to settled value, one journal line appears; reduced motion: 150 ms highlight; sound: one low warm tone, opt-in.
- **Harvest reconciliation** (level 2): heat and shatter lines settle in order; reduced motion: both at once; sound: none.
- **Shatter warning** (level 1): meter crosses into risk with a text label, not an alarm.
- Decision surfaces stay at level 1 (`src/_astro/src/game/juice.ts:4-16`); no celebration on a loss.

## Open questions

- Is a range on anthesis understandable without a stats lesson, or does one date with "estimate" teach better?
- Should the heat alert interrupt the day or wait for the next planning moment?
- Can the heat-vs-shatter distinction be learned from cards alone, or does it need a short walkthrough?
- Is there enough settled data for a recap that compares planting windows honestly?

## Acceptance criteria

- [ ] A student completes the core task without JSON or a tool name.
- [ ] Every expensive action has a preview and confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Anthesis is a labelled range with "estimated", never a single certain date.
- [ ] Heat at flowering and late-dryness shatter appear as separate losses with separate causes/remedies.
- [ ] Harvest summary attributes each loss and reconciles bushels and grade.
- [ ] Irrigation and harvest priority show cost and expected effect before Confirm, each ending in a receipt.
- [ ] Forecast heat carries uncertainty and an unavailable projection says so.
- [ ] No raw tool name, JSON or field id appears; fields, machines and lots are named.
- [ ] Anthesis is a labelled range, temperatures °C, losses percent and bushels, estimates distinct.
- [ ] A disabled action states its reason and Escape closes each dialog back to the card.
- [ ] At 360 px cards stack with no overflow, controls are 44 px and axe is serious/critical clean.
- [ ] A test names the behaviour: heat at flowering posts grain-set loss and late dryness posts shatter, each attributed separately at harvest.

## Core dependencies (out of scope)

- Flowering stage identification, the stage-specific heat factor and the shatter curve are engine calibration; the UI displays them and does not recompute them.
- Whether anthesis heat kill is applied to the stand and carried to harvest is engine behavior.
- Grain heat thresholds and whether they are reachable on a given seed are engine/calibration questions; the UI must not invent a heat event.
- Harvest yield and grade settlement remain engine authority; the UI attributes, it does not calculate.
