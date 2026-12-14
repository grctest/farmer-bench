# Body condition and feed-water reserves - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/66-body-condition-reserve-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Animals desk already has a herd page with a condition gauge, feed and water reserve meters that label estimate versus reported, withdrawal clocks, sale blocks and herd alerts, but there is no condition trend or history, no frozen-water share or reserve quality, no shortage-tier card, no Forage desk, no mortality journal and no herd season comparison.

## What the prompt asks for

- **Read condition honestly:** body-condition score per species and detail level, bounded history, and a trend that starts from real scores and updates each Night.
- **Keep reserves ahead of need:** feed and water cover in days, reserve quality, frozen-water share, and a top-up that lands before the hunger and thirst tiers bite.
- **See a shortfall fairly:** which heads are short, which tier they are in, what production is lost - or an honest "not published".
- **Avert mortality:** a timely top-up must change survival and production on the next Night, and the player must see that it did.
- **Recover:** rebuild reserves, set a forage budget, read cover-day alerts, watch condition rebound.
- **Judge the economics:** watched versus neglected, frozen versus under-fed herds by survival, production, cull condition, inventory, cash and NAV.
- Screens: herd card, Condition screen, Reserves screen, Shortage card, Forage desk, mortality journal, season summary.
- Never hide the quality discount, the frozen share, or that a tier/affected-head readout is unavailable; never fill in a missing engine number.
- Accessibility: keyboard path, icon plus word for condition direction, freeze and shortage, units with tabular figures, sparkline text summary, reduced motion and explained jargon.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Herd card with condition badge and reserve chips | yes | partial | no | Herd board hints (`animals-desk.tsx:944-963`); reserve meters (`:315-353`) |
| Condition screen with score, trend sparkline, history table | partial | partial | no | Condition gauge with BCS detail (`animals-desk.tsx:355-382`; `herd-plan.ts:486-522`); engine trend exists (`livestock-depth.ts:44-79`) but is never shown |
| Reserves screen with quality, frozen share and top-up sheet | partial | partial | no | Reserve meters show days and estimate/reported (`animals-desk.tsx:315-353`); no quality grade, freeze share or top-up preview |
| Shortage card tier ladder with heads and production loss | no | partial | no | Tier engine (`livestock-reserves.ts:429-455`, `:551-565`); the herd projection exposes no tier (`observe.ts:1311-1321`); alerts only |
| Forage desk: budget, cover days, alerts | no | yes | no | `manage_forage` (`registry-work-order-forage.ts:38`); referenced as enabling tool (`storage.ts:158`, `:230`); no Guided surface |
| Mortality journal with cause and value | partial | partial | no | History tab lists linked records (`animals-desk.tsx:745-751`); no mortality view |
| Top-up feed/water with preview | yes | yes | no | Feed and water actions (`action-catalog.ts:215-233`); `ActionDialog` preview (`action-dialog.tsx:249-382`) |
| Warnings: freeze front, water under two days, tier change, condition falling, forage under budget | partial | partial | no | Herd alerts from context alerts (`herd-plan.ts:573-600`); engine reserve alerts (`livestock-reserves.ts:794-810`); no freeze-front or falling-condition warning |
| Season summary comparing herds | no | no | no | Generic season recap (`season-recap.tsx:50`) |
| Trust labels: estimate versus published, unavailable tier state | partial | partial | no | Estimate/Reported badges (`animals-desk.tsx:338-346`); no tier readout exists to label |

Legend: yes = the requirement is fully available in that surface; partial = a named piece is available but the core of the requirement is missing; no = nothing in that surface supports it.

## Gaps

- Condition is a gauge, not a story: the engine keeps a bounded `conditionScoreHistory` (`herd-state.ts:273`), derives a BCS trend (`livestock-depth.ts:44-79`) and reports it from `get_herd_status` (`animal-care.ts:879-881`), but the herd page shows one number.
- `track_condition` exists (`animal-care.ts:904-950`) yet there is no tracking on/off state, no start button and no history table in the UI.
- Reserve meters omit quality grade and the frozen-water share, although the herd projection carries `frozenWaterFraction` (`observe.ts:1311-1321`) and the engine computes quality and usable reserves (`livestock-reserves.ts:297-345`).
- No shortage-tier card: the tier ladder (full, reduced, critical, loss) with affected heads and production loss is engine-side (`livestock-reserves.ts:429-455`, `:551-565`) and is not projected to the herd desk.
- No Forage desk: a budget can be set only by finding the tool in Manual.
- No mortality journal; deaths live as linked records in the History tab.
- No top-up sheet that shows the reserve after the top-up, days gained, quality discount and what happens if the player waits.
- No freeze-front warning beyond generic winter alerts; no "condition fell two scores this week" warning.
- No season summary that separates technical support (survival) from economic viability (cash, NAV).
- Cull quote rows do not show the condition adjustment the engine applies when pricing the herd (`markets.ts:1628-1645`).
- Glossary has no condition-score, cover-days or animal-unit-of-month entry beyond the existing `animal-unit` (`glossary.ts:215`).

## Proposed UX

- **Herd page Home** keeps the condition gauge and reserve rings, but adds a direction arrow with the last-changed date and a one-line "why" ("water is the limit, not feed").
- **Condition panel** (Home, expandable): the current score on its species scale, a 30-day sparkline, a history table with date, score and source, and a tracking-off state with a Start tracking button.
- **Reserves panel** (Feed tab): feed and water rows with kg or L, days of cover, quality grade, freeze share and a Top up sheet that previews kilograms drawn, cash or inventory cost, days after, quality discount and the projected tier if the player waits.
- **Shortage card** (Health tab): a tier ladder (full, reduced, critical, loss) with the affected heads and any production loss; when the engine does not expose tier detail it says "Tier detail unavailable" with the reason and links to Reserves.
- **Forage desk** (a card in the Animals desk): budget input, cover days per forage source and alerts when cover falls under the target.
- **Mortality journal**: a dated list of head lost, cause, movement record and value removed, linked from each herd.
- **Season summary**: herds side by side on survival, production, cull condition, inventory, cash and NAV, with a plain sentence separating technical support from economics.
- **Primary flow:** open a herd -> read the condition arrow and the reserve rings -> top up feed with preview -> confirm -> journal line -> advance the Night -> the trend dot lands and the gauge updates -> a freeze front arrives -> top up water -> the herd survives -> the summary records it.
- Empty state: "No herd is being tracked. Open a herd and start condition tracking - it costs nothing and gives you a daily score and trend." with the Start button.

## Data and server needs

- Project `nutrition.conditionScore`, `feedDaysRemaining`, `waterDaysRemaining` and `frozenWaterFraction` (`observe.ts:1311-1321`) plus reserve quality grades into a typed herd desk slice.
- Expose `conditionScoreHistory` and the derived BCS trend (`livestock-depth.ts:44-79`) with the tracking on/off state from `track_condition` (`animal-care.ts:904-950`).
- Publish per-tier head counts and production loss (or an explicit `unavailable` with a reason) from `tierHeadsNutrition` / `rollupCohortsHungerThirst` (`livestock-reserves.ts:551-717`).
- Forage budget and cover-day readings from the `manage_forage` action (`registry-work-order-forage.ts:38`).
- Mortality movements (head, cause, day, value) from the herd movement records.
- Season comparison aggregates from engine scoring, not UI arithmetic.
- A condition-adjustment line on the cull quote so the quote reconciles with the price the engine used.

## Accessibility

- Keyboard path: herd board -> Herd page -> tabs with arrow keys (already implemented, `animals-desk.tsx:608-626`) -> top-up sheet -> confirm; focus is trapped in the action dialog (`action-dialog.tsx:64`).
- No colour-only status: condition direction, freeze and shortage each carry an icon and a word.
- Units everywhere with tabular figures: kg, days of cover, % frozen, and the condition scale named.
- The condition sparkline has a text summary and a table toggle.
- Reduced motion removes the ring and sparkline animation; the numbers are final. Sound is opt-in.
- 8th-grade copy with first-use explanations for condition score, cover days and AUM-style jargon.

## Player mental model and learnability

- **Prerequisites:** animals need feed and water daily, a short animal loses condition, and a score is a snapshot while a trend is a direction.
- **Likely misconception:** "the trough is full, so the herd is safe." Days of cover, quality and frozen water decide safety; the card must lead with cover days and show the frozen share beside the water level.
- **First success:** topping up before a freeze and seeing the herd survive the Night with no loss.
- **Teaching order:** condition score -> trend -> cover days -> top up -> shortage tier -> forage budget -> compare herds.
- **Safe practice:** practice herd; top-ups are reversible by the next day's consumption; tracking can start and stop freely.

## Usability risks

- **A full trough is read as a safe reserve** - prevention: cover days sit beside kilograms and the shortage card names the day the reserve runs out; recovery: the top-up sheet shows days gained.
- **The condition score is read as today's feed** - prevention: a trend arrow plus a last-changed date; recovery: the history table with dates and sources.
- **Frozen water looks like an empty tank** - prevention: a freeze chip with usable litres; recovery: heat or break ice, or move the herd.
- **Trust risk: a tier readout is silently missing** - prevention: when the engine does not publish worst tier or affected heads, say "Tier detail unavailable" with the reason and link to reserves; never infer a tier from colour or condition.

## Emotional experience and pacing

- **Before:** vigilance - a dry forecast and a herd to keep safe.
- **During:** steady attention, with a real pulse of urgency when the freeze front or a tier change lands.
- **After:** relief when no head is lost; honest gravity, not gamified cheer, when one is.
- **Peak and ending:** surviving the first freeze is the peak; the year-end herd summary is the ending. Remove helplessness: every loss names a cause and what can still be done; remove grind: never repeat an unchanged chore more than it teaches.

## Juice and feedback moments

- **Reserve ring crosses a tier** (level 2): the ring turns amber and a short label changes once; reduced motion: static ring and label; sound: one low tone, opt-in.
- **Condition trend tick** (level 1): a single dot lands on the sparkline after the Night; reduced motion: the dot appears; sound: none.
- **Freeze front arrives** (level 2): a calm frost vignette on the water chip; reduced motion: static chip with icon and text; sound: soft wind, opt-in.
- **Freeze survived recap** (level 3): a short "no losses" card beside the reserve graph; reduced motion: static recap; sound: quiet, no fanfare.

## Open questions

- Should condition be one 1-5 score, or a species-specific scale with weight shown separately?
- How many days of cover is the right default warning threshold before a student learns to set their own?
- Is a mortality loss better taught by a single named animal or by an aggregate head count?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Condition score, trend and bounded history are visible for every tracked herd, with an explicit "not tracked" state.
- [ ] Feed and water cover days are shown with quality and frozen share before a top-up is confirmed.
- [ ] A shortage-tier change names affected heads and production loss, or states that the engine does not publish them.
- [ ] A top-up before a freeze changes the next Night's survival and the journal records it.
- [ ] A forage budget set from the desk reaches the cover-day alert.
- [ ] Condition rebound after intervention is visible in history.
- [ ] Cull value never implies a condition adjustment the engine does not apply.
- [ ] The season summary separates technical support from economic viability.

## Core dependencies (out of scope)

- Body-condition derivation per species and detail level, trend history bounds, reserve coverage math, quality discounts, freeze fraction, sequential allocation, hunger and thirst tiers, and mortality tiers are engine-owned; the UI displays their results.
- Whether standard detail publishes worst tier and affected heads (BC-02), and whether body condition reaches cull value (BC-03), are engine gaps; the UI shows an honest unavailable state until they are closed.
- Forage budget rules and cover-day alerts are engine state; the UI only sets and reads them.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-14-scenario-personas-enterprises.md`): unified sale-gate banner across livestock/milk/flower/grain; herd-work slice; workspace tabs; ~75 code sentences.
- **Still open:**
  - Condition is a gauge, not a story: the engine keeps a bounded `conditionScoreHistory` (`herd-state.ts:273`), derives a BCS trend (`livestock-depth.ts:44-79`) and reports it from `get_herd_status` (`animal-care.ts:879-881`), but the herd page shows one number.
  - `track_condition` exists (`animal-care.ts:904-950`) yet there is no tracking on/off state, no start button and no history table in the UI.
  - Reserve meters omit quality grade and the frozen-water share, although the herd projection carries `frozenWaterFraction` (`observe.ts:1311-1321`) and the engine computes quality and usable reserves (`livestock-reserves.ts:297-345`).
  - No shortage-tier card: the tier ladder (full, reduced, critical, loss) with affected heads and production loss is engine-side (`livestock-reserves.ts:429-455`, `:551-565`) and is not projected to the herd desk.
  - No Forage desk: a budget can be set only by finding the tool in Manual.
  - No mortality journal; deaths live as linked records in the History tab.
  - No top-up sheet that shows the reserve after the top-up, days gained, quality discount and what happens if the player waits.
  - No freeze-front warning beyond generic winter alerts; no "condition fell two scores this week" warning.
  - No season summary that separates technical support (survival) from economic viability (cash, NAV).
  - Cull quote rows do not show the condition adjustment the engine applies when pricing the herd (`markets.ts:1628-1645`).
  - Glossary has no condition-score, cover-days or animal-unit-of-month entry beyond the existing `animal-unit` (`glossary.ts:215`).
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
