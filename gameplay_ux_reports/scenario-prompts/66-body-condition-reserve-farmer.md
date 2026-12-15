# Body condition and reserve management - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/66-body-condition-reserve-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the herd page has a condition gauge, reserve meters with reported-versus-estimate labels, ration completeness, a mineral/copper panel and withdrawal clocks, and pasture stocking shows the overstock penalty, but there is no condition trend or history, no shortage-tier ladder, no freeze chip with usable litres, no forage-budget control and no watched-versus-neglected season comparison.

## What the prompt asks for

- **Read condition honestly:** body-condition score per species and detail level, a bounded history, and a trend that starts from real scores and updates each Night.
- **Keep reserves ahead of need:** feed and water cover in days, reserve quality, frozen-water share, and a top-up that lands before the hunger and thirst tiers bite.
- **See a shortfall fairly:** which heads are short, which tier, and what production is lost - or an honest statement that the engine does not publish it.
- **Avert mortality:** a timely top-up must change survival on the next Night, and the player must see that it did.
- **Recover:** rebuild reserves, set a forage budget, read cover-day alerts, and watch condition rebound.
- **Judge the economics:** watched versus neglected versus frozen versus under-fed herds by survival, production, cull value, inventory, cash and NAV.
- Screens: herd card, Condition screen, Reserves screen, Shortage card, Forage desk, mortality journal, season summary.
- Never hide the reserve quality discount, the frozen share, or an unavailable readout; a missing engine number is unavailable with a reason, never filled in by the UI.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Condition score with trend and bounded history | partial | partial | no | Score appears only as a detail sentence or a wool/litter row (`animals-desk.tsx:565-592`, `:1199-1204`, `:1306-1311`; `herd-plan.ts:614-650`); history exists in state (`herd-state.ts:280`) and is appended at Night (`livestock-tick.ts:1726-1732`) but is not projected |
| Tracking start/stop with a "not tracked" state | no | partial | no | `track_condition` is a real tool (`animal-care.ts:904-957`) with no Guided catalog entry and no desk state |
| Feed and water cover days | partial | partial | no | `ReserveMeters` shows days, reserve and an Estimate/Reported badge (`animals-desk.tsx:424-462`; `herd-plan.ts:497-550`); batch panel repeats feed/water days (`animals-desk.tsx:1256-1267`) |
| Reserve quality and frozen share | no | partial | no | `frozenWaterFraction` is parsed (`herd-plan.ts:1448-1472`) and projected (`protocol.ts:3408-3414`) but never rendered; water quality and drinkable litres stay in the engine view (`observe-views.ts:4204-4223`) |
| Shortage tier with affected heads and production loss | no | no | no | Per-head hunger/thirst tiers and cohort flags exist in the engine (`livestock-reserves.ts:422-480`, `:556-608`) but nothing reaches the desk |
| Freeze front warning and usable litres | partial | partial | no | Heat index and wind chill on the grazing tab (`animals-desk.tsx:1655-1690`); winterisation lives on the Water desk (`water-desk.tsx:1215-1275`) |
| Top-up feed/water with preview of cost, cover after, quality, tier | partial | partial | no | Feed and water actions exist (`action-catalog.ts:392-412`); the generic dialog has no reserve-after, quality discount or projected tier |
| Forage budget reaching cover-day alerts | no | partial | no | `manage_forage` exists (`registry-work-order-forage.ts:39`) but is not in the Guided catalog; the pasture reserves card refuses days of cover (`animals-desk.tsx:2504-2515`); grazing cover is read-only (`:1686-1694`) |
| Mortality journal with cause and value | partial | partial | no | The disposal slice is projected (`observe-views.ts:1576-1607`) and rendered on the Market desk (`market-desk.tsx:1051`), not beside the herd |
| Condition rebound after intervention | no | no | no | No history view anywhere |
| Cull quote honest about condition | partial | partial | no | Linked cull records on the Sell tab (`animals-desk.tsx:2008-2025`); the engine cull price does use condition (`observe-views.ts:1551-1560`), so the label question is live |
| Season summary separating technical support from economics | no | no | no | `season-recap.ts` has only a herd-value row (`season-recap.ts:163-174`) |
| Accessible ring names, units, reduced motion | partial | partial | no | Gauges carry labels and units (`animals-desk.tsx:434-446`); no sparkline exists yet to animate |
| First-use explanations (condition score, cover, AUM) | partial | partial | n/a | AU and AUM are explained (`glossary.ts:240-254`); condition score and reserve cover are not |

Legend: yes = a named dashboard surface fully covers it; partial = a named piece covers part of it; no = nothing in the dashboard covers it.

## Gaps

- The "condition" gauge is really a health/welfare band (`herd-plan.ts:614-650`); body-condition score is a footnote and has no scale, trend or history.
- `conditionScoreHistory` is persisted and appended each Night (`herd-state.ts:280`, `livestock-tick.ts:1726-1732`) but is absent from the herd projection (`herdDetailView`, `observe-views.ts:4068-4106`), so no sparkline or table can exist.
- `track_condition` is not offered in Guided, so a herd cannot enter or leave tracking from the desk, and the "not tracked" state has no copy.
- Frozen-water share is parsed and then dropped; the water meter shows litres on hand, not usable litres after freeze (`animals-desk.tsx:451-454`).
- Hunger/thirst tiers and affected heads are engine-internal (`livestock-reserves.ts:556-608`); the Shortage card cannot exist.
- No top-up sheet: the feed dialog shows a kg stepper but not cover days gained, quality discount or the projected tier if nothing is done.
- No forage-budget input in Guided, and cover alerts are read-only rows.
- Mortality and dead-stock deadlines are on the Market desk, away from the herd that lost the animals.
- No season comparison by herd outcome; the recap has a single herd-value line.

## Proposed UX

- **Herd card (Animals board):** species portrait, condition score with a direction arrow, feed and water rings in days, a frozen-water chip, a shortage-tier chip, and one verb chosen by state - Top up, Set forage budget, Start tracking.
- **Condition tab:** the current score on a species-appropriate scale, a 30-day sparkline, a history table (date, score, source), and a "tracking off" state with a Start button that explains it costs nothing.
- **Reserves tab:** feed and water rows with kg or L, days of cover, quality grade, freeze share and a top-up sheet that previews reserve after the top-up.
- **Shortage card:** a tier ladder (full, reduced, critical, loss) with affected heads and production loss; when the engine does not expose tier detail, say "Tier detail unavailable" and link to reserves.
- **Forage desk section:** budget input, cover days per source, and alerts when cover drops under the target.
- **Mortality journal:** dead-stock rows on the herd page with head, cause, movement record and value removed, plus the disposal deadline.
- **Top-up sheet:** feed-lot picker, kg stepper bounded by the lot, cost, cover days before -> after, quality discount, freeze share, and the projected tier labelled an estimate.
- **Primary flow:** herd card -> read score and rings -> top up feed -> preview (kg, cost, cover after) -> confirm -> Night passes -> gauges settle and a new condition point lands -> set a forage budget -> season summary.
- **Empty state:** "No herd is being tracked. Open a herd and start condition tracking - it costs nothing and gives you a daily score and trend."

## Data and server needs

- Project `conditionScoreHistory`, the BCS trend and the last-changed day into `HerdDetailView` (`observe-views.ts:4068-4106`).
- Project the shortage tiers (worst hunger/thirst, affected heads, production loss or an explicit unavailable reason) from `livestock-reserves.ts:556-608`.
- Project frozen fraction, usable litres, drinkable share and heater state into the herd card (`observe-views.ts:4204-4223`).
- Surface `track_condition` in the Guided catalog and project its tracking state (`animal-care.ts:904-957`).
- Project the forage budget and cover-day alerts (`manage_forage`, `registry-work-order-forage.ts:39`).
- Extend the top-up preview with kg drawn, cost, cover after, quality discount and the projected tier.
- Project herd-level season aggregates (survival, production, cull value, cash, NAV) from engine scoring.
- Keep mortality causes, tiers and future projections engine-owned; show "unavailable" rather than inferring them from colour or condition.

## Accessibility

- Keyboard path: herd card -> tabs with arrow keys (`animals-desk.tsx:1853-1916`) -> top-up sheet -> confirm; focus is trapped and restored.
- No colour-only status: condition direction, freeze and shortage each carry an icon and a word (`animals-desk.tsx:432-455`).
- Units everywhere with tabular figures: kg, days of cover, % frozen, and condition on its scale (`animals-desk.tsx:434-446`).
- The condition sparkline needs a text summary and a table toggle; the history table needs date and source headers.
- Reduced motion removes ring and sparkline animation; the numbers are final.
- 8th-grade copy; condition score, reserve cover and AUM-style jargon explained on first use (`glossary.ts:240-254`).
- At 360 px the reserves sheet stacks kg, cover days and cost as full-width rows with no horizontal scroll, and the top-up steppers meet 44 px.
- Axe serious/critical clean on the herd card and the top-up sheet; the reserve ring's accessible name reads "feed cover 6 days, 340 kg", matching the visible ring.

## Player mental model and learnability

- **Prerequisites:** animals need feed and water daily; a short animal loses condition; a score is a snapshot while a trend is a direction.
- **Likely misconception:** "The trough is full, so the herd is safe." Days of cover, quality and frozen water decide safety. The card leads with cover days, not kilograms, and shows the frozen share beside the water level.
- **First success:** topping up before a freeze and seeing the herd survive the Night with no loss.
- **Teaching order:** read the condition score, then the trend, then cover days, then top up, then read a shortage tier, then set a forage budget, then compare herds.
- **Safe practice:** practice herd; top-ups are reversible by the next day's consumption; tracking can be started and stopped freely; nothing irreversible happens without a confirmation.

## Usability risks

- **A full trough is read as a safe reserve** - prevention: cover days sit next to kilograms and the shortage card names the day the reserve runs out (`animals-desk.tsx:424-462`); recovery: the top-up sheet shows days gained.
- **The condition score is read as today's feed** - prevention: a trend arrow plus a last-changed date; recovery: the history table with dates and sources (`herd-state.ts:280`).
- **Frozen water looks like an empty tank** - prevention: a freeze chip with usable litres, not just litres on hand (`observe-views.ts:4204-4223`); recovery: heat or break ice, or move the herd.
- **Trust risk - a tier readout is silently missing** - prevention: when the engine does not publish the worst tier or affected heads, say "Tier detail unavailable" with the reason and link to reserves; never infer a tier from colour or condition.
- **Cull value implies a condition adjustment it does not have** - prevention: label the cull quote as not condition-adjusted; recovery: link to the quote's line items (`observe-views.ts:1551-1560`).
- **A disabled Top up with no visible reason** - prevention: when the lot is empty, cash is short or water is frozen, the button says the usable litres or the shortfall; recovery: the sheet offers another lot, heat water, or a smaller kg.
- **A missing water value is read as an empty tank** - prevention: "usable litres not published" with the last reading and its date; recovery: the next Night's settled gauge.

## Emotional experience and pacing

- **Before:** vigilance - a dry forecast and a herd to keep safe.
- **During:** steady attention, with a real pulse of urgency when the freeze front or a tier change lands.
- **After:** relief when no head is lost; honest gravity, not gamified cheer, when one is.
- **Peak and ending:** surviving the first freeze is the peak; the year-end herd summary is the ending. Remove helplessness: every loss names a cause and what still can be done, and remove grind: never make the player repeat an unchanged chore more than it teaches.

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
- [ ] The top-up form uses a feed-lot picker and a kg stepper bounded by the lot's available quantity, with cover days beside it.
- [ ] The top-up receipt - kg, cost, cover before -> after - stays in the sheet until dismissed, and the Night's settled result follows it.
- [ ] A missing tier or usable-litres value shows "unavailable", never "full" or zero.
- [ ] At 360 px the reserves sheet has no horizontal overflow, and axe reports no serious or critical violation on the herd card or sheet.

## Core dependencies (out of scope)

- Body-condition derivation per species and detail level, trend history bounds, reserve coverage math, quality discounts, freeze fraction, sequential allocation, hunger and thirst tiers, and mortality tiers are engine-owned (`livestock-reserves.ts:36-200`, `:422-480`); the UI displays their results.
- Whether standard detail publishes worst tier and affected heads (BC-02), and whether body condition reaches cull value (BC-03), are engine gaps. The UI shows an honest unavailable state until they are closed.
- Forage budget enforcement and cover-day alert thresholds are engine rules.
- Season herd aggregates and NAV treatment are engine scoring truth.
