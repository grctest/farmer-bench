# Body condition and reserve - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/66-body-condition-reserve-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the herd page is now a real condition-and-reserve read: a ConditionGauge, ReserveMeters with "Estimate"/"Reported" badges and danger/warning day tones, tabs with full arrow-key navigation, a RationCard, a MineralsPanel, withdrawal clocks, a sale gate and a reproduction timeline (`src/_astro/src/components/game/animals-desk.tsx:527-565`, `668-693`, `805-961`, `1920-2099`). The server publishes exactly `conditionScore`, `feedDaysRemaining`, `waterDaysRemaining` and `frozenWaterFraction` per herd (`src/_elysia/app/src/protocol.ts:3883-3889`), and `herd-plan.ts` has pure readers for reserve meters, condition band, mineral and ration (`herd-plan.ts:499`, `616`, `1430`, `1505`). What is missing is the *watch-and-intervene* loop: no condition trend sparkline with bounded history, no explicit start/stop tracking control, no shortage tier ladder, no top-up sheet with a lot picker/kg stepper and a persistent receipt, no forage-budget desk (pasture "Days of cover" is explicitly not published, `animals-desk.tsx:2599-2602`), and no season summary separating technical support from economic viability. The strongest new finding is that the honesty scaffolding already exists - reserve meters label estimates and the pasture card declines to compute cover days - so the remaining work is composition and previews, not new semantics.

## What the prompt asks for

- A herd card with condition badge and reserve chips, a Condition screen (score, trend sparkline, history table), a Reserves screen (feed days, water days, quality, freeze chip, top-up), a Shortage card, a Forage desk (budget, cover days, alerts), a mortality journal and a season summary.
- Condition score per species/detail level with bounded history and a trend that starts from real scores and updates each Night.
- Feed and water cover in days, reserve quality, frozen-water share, and a top-up that lands before hunger/thirst tiers bite, with kilograms, cash, cover-days-after, quality discount and "what happens if you wait" in the preview.
- A shortage ladder (full/reduced/critical/loss) naming affected heads and production loss, or an honest "Tier detail unavailable".
- A timely top-up that changes survival/production on the next Night and is visible in the journal and trend.
- Recover: rebuild reserves, set a forage budget, read cover-day alerts, watch condition rebound; compare watched/neglected/frozen/under-fed herds on survival, production, cull/sale condition, inventory, cash and NAV.
- Review mortality by date range with head, cause, movement and value removed; cull value never implies a condition adjustment the engine does not apply.
- Keyboard path with arrow-key tabs, word+icon status, tabular units, sparkline text summary, reduced motion, 8th-grade terms, 360 px stacked sheet with 44 px steppers and axe-clean surfaces.

## Current UX support

Legend: yes = a named dashboard surface covers it; partial = a raw record, generic form or read tool covers part of it; no = nothing in the dashboard covers it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Herd card with condition + reserve chips | yes | partial | no | Herd page home tab shows ConditionGauge and ReserveMeters side by side (`animals-desk.tsx:2046-2051`). |
| Condition score with direction/trend | partial | partial | no | Gauge shows a value, label, detail and tone (`animals-desk.tsx:668-693`, `herd-plan.ts:616`); no arrow or sparkline. |
| Bounded condition history table | no | no | no | `herdHistory()` exists (`herd-plan.ts:1932`) but is not rendered as a condition score/date/source table. |
| Start/stop condition tracking control | no | partial | no | No tracking toggle; `track_condition` is a Manual tool, not a card control. |
| Feed/water cover in days | yes | partial | no | ReserveMeters show "days remaining" with Estimate/Reported badge and on-hand quantity (`animals-desk.tsx:527-564`). |
| Frozen share on water | partial | partial | no | Server publishes `frozenWaterFraction` (`protocol.ts:3887`); no freeze chip on the herd card. |
| Top-up sheet with lot/kg picker and preview | no | partial | no | Feed action opens a generic form (`animals-desk.tsx:579-597`); no lot picker, kg stepper with cover-days-after or quality discount. |
| Shortage tier ladder + affected heads/loss | no | no | no | No tier surface; `saleBlock`/`saleGate` exist (`herd-plan.ts:786`, `855`) but not a condition shortage ladder. |
| Next Night survival/production effect visible | no | no | no | No journal line tying a top-up to survival; journal panel is generic. |
| Forage budget + cover-day alerts | no | no | no | Pasture reserves show hay/silage quality but "Days of cover" is not published (`animals-desk.tsx:2570-2603`). |
| Mineral / copper safety read | yes | partial | no | MineralsPanel with band, dose, toxic threshold, margin, inventory, deficiency flags, withdrawal and sale gate (`animals-desk.tsx:805-961`). |
| Mortality journal review | no | partial | no | No mortality-by-date surface; gate/attribution cap is shown (`animals-desk.tsx:930-946`). |
| Cull value condition caveat | no | no | no | Cull quote exists (`animals-desk.tsx:1924`) with no condition-adjustment caveat. |
| Season summary watched vs neglected | no | no | no | No such comparison. |
| Glossary / keyboard | partial | yes | no | `reserve` glossary entry (`glossary.ts:832-839`); full arrow-key tabs (`animals-desk.tsx:1961-1979`). |

## Gaps

- **No trend or history.** The condition gauge is a single value (`animals-desk.tsx:668-693`); `herdHistory()` (`herd-plan.ts:1932`) is unused for condition, so "watch the trend, not the score" is impossible.
- **No top-up sheet.** Feed is a prefilled generic action (`animals-desk.tsx:579-597`); there is no feed-lot picker, kg stepper bounded by lot quantity, cover-days-after, quality discount, frozen share or projected tier-if-no-action.
- **No shortage ladder.** Even where the engine does not publish worst tier or affected heads, the card does not say "Tier detail unavailable" - the prompt's honesty rule is unimplemented.
- **No forage budget or cover days.** The pasture ReservesCard explicitly withholds days of cover (`animals-desk.tsx:2599-2602`), so alerts cannot be computed client-side.
- **No tracking control** on the card; starting/stopping condition tracking is a Manual tool only.
- **No top-up receipt** and no Night-effect journal line; the generic receipt stage keeps only call lines (`action-dialog.tsx:1043-1083`).
- **No season summary** separating technical support from economic viability, and no cull-value caveat.
- **Frozen share is published server-side but not surfaced** on the water chip (`protocol.ts:3887`).

## Proposed UX

- **One herd workspace**, reusing the existing tabbed Herd page (`animals-desk.tsx:1980-2099`): Home (condition + reserves), Feed (ration + top-up), Health (minerals + shortage + mortality), Forage (budget + cover days) and a Season comparison card. No new desk shell.
- **Condition screen:** species-appropriate score with a direction arrow, a 30-day sparkline sourced from real scores (`herdHistory()` at `herd-plan.ts:1932`), and a bounded history table with date, score and source. An untracked herd shows "tracking off" with a Start tracking button on the refusal; the control is explicit, not inferred.
- **Reserves screen:** feed and water rows with kg/litres, days of cover (`animals-desk.tsx:527-564`), quality grade and a freeze chip from `frozenWaterFraction` (`protocol.ts:3887`). Lead with cover days, not kilograms; show the frozen share beside the water level.
- **Top-up sheet (reuse `action-dialog.tsx`):** feed-lot picker from inventory, kg stepper bounded by the lot's available quantity, and above Confirm in "The deal" (`action-dialog.tsx:753-784`) kilograms drawn, cash/inventory cost, cover days before→after, the lot's quality discount, frozen share and the projected tier if nothing is done (labelled an estimate). A blocked Top up writes "lot empty", "cash short" or "usable litres 120 of 400" on the control with the number (`action-dialog.tsx:846-858`). After Confirm keep the receipt - kg/litres, cost, cover before→after, tier at last Night - until dismissed, with "set a forage budget" as the next step; if the Night has not run, say "takes effect tonight".
- **Shortage card:** a tier ladder (full/reduced/critical/loss) with affected heads and production loss. Where the engine does not publish tier detail, say "Tier detail unavailable" with the reason and a link to reserves - never infer a tier from colour or condition.
- **Forage desk:** budget input, cover days per forage source, and alerts when cover drops under target; where no daily consumption is published, keep the existing "Days of cover not published" (`animals-desk.tsx:2599-2602`) rather than computing it.
- **Mortality journal:** a date-range review with head, cause, movement record and value removed; mark cull quotes as "not condition-adjusted" (`animals-desk.tsx:1924`).
- **Season summary:** watched vs neglected vs frozen vs under-fed herds on survival, production, cull/sale condition, inventory, cash and NAV, with technical support separated from economic viability.
- **Primary flow:** open herd → read condition trend → read cover days/freeze → top up before freeze → read Night result and journal → set forage budget → compare herds. Daily feed/water checks appear as crew work orders (`workforce-panel.tsx`); automation never removes the manual top-up.

## Data and server needs

- A condition history series (score, date, source) with a bound; `herdHistory()` exists client-side (`herd-plan.ts:1932`) but needs a published condition-score series.
- A top-up preview: cover days before/after, quality discount on the chosen lot, frozen share and a projected tier-if-no-action, all labelled estimates until the Night.
- A shortage-tier projection with worst tier, affected heads and production loss, plus an explicit "not published" flag (engine gap BC-02).
- Forage budget and cover-day alerts; the client currently states days of cover are not computed (`animals-desk.tsx:2599-2602`).
- A Night result tying a top-up to survival/production for the journal and trend, and a mortality dataset by date range.
- Whether body condition reaches cull value (BC-03) is an engine gap; the UI must label the cull quote "not condition-adjusted" until it is closed.
- Privacy: farm-state projections only (`redact.ts:25-45`).

## Accessibility

- Keyboard path: herd card → tabs (arrow keys, already implemented at `animals-desk.tsx:1961-1979`) → top-up sheet → Confirm, with focus trapped and restored (`action-dialog.tsx:264`).
- No colour-only status: condition direction, freeze and shortage carry an icon and a word; gauge tone already pairs with a label (`animals-desk.tsx:682-688`).
- Units with tabular figures: kg, days of cover, % frozen and condition on its scale (`animals-desk.tsx:537-557` models badge + quantity).
- The condition sparkline needs a text summary and a table toggle; the history table serves as the text view.
- Reduced motion removes ring and sparkline animation; numbers are final.
- Explain condition score, reserve cover and jargon on first use; `reserve` has a glossary entry (`glossary.ts:832-839`), condition score does not.
- At 360 px the reserves sheet stacks kg, cover days and cost as full-width rows with no horizontal scroll and 44 px steppers; axe serious/critical clean; the reserve ring's accessible name reads "feed cover 6 days, 340 kg".

## Player mental model and learnability

- **Prerequisites:** animals need feed and water daily; a short animal loses condition; a score is a snapshot while a trend is a direction.
- **Likely misconception:** "the trough is full, so the herd is safe." Cover days, quality and frozen water decide safety; lead with cover days and show frozen share beside the water level.
- **First success:** topping up before a freeze and seeing the herd survive the Night with no loss - currently the nearest proxy is reading the estimate-labelled reserve meter.
- **Teaching order:** condition score → trend → cover days → top up → shortage tier → forage budget → compare herds.
- **Safe practice:** practice herd; top-ups reversible by next-day consumption; tracking started/stopped freely; nothing irreversible without confirmation.

## Usability risks

- **A full trough read as a safe reserve** - prevention: cover days beside kilograms and a shortage card naming the run-out day; recovery: top-up sheet shows days gained.
- **Condition score read as today's feed** - prevention: trend arrow plus "last changed" date; recovery: history table with dates and sources.
- **Frozen water looks like an empty tank** - prevention: freeze chip with usable litres (`protocol.ts:3887`); recovery: heat/break ice or move the herd.
- **Trust risk - tier readout silently missing** - prevention: "Tier detail unavailable" with reason and link to reserves, never infer from colour; recovery: reserves screen.
- **Cull value implies a condition adjustment it does not have** - prevention: label cull quote not condition-adjusted; recovery: link to quote line items.
- **A disabled Top up with no visible reason** - prevention: lot empty/cash short/water frozen written on the button with usable litres/shortfall (`action-dialog.tsx:846-858`); recovery: another lot, heat water or smaller kg.
- **A missing water value read as an empty tank** - prevention: "usable litres not published" with last reading and date; recovery: next Night's settled gauge.

## Emotional experience and pacing

- **Before:** vigilance - a dry forecast and a herd to keep safe.
- **During:** steady attention with a real pulse of urgency when a freeze front or tier change lands.
- **After:** relief when no head is lost; honest gravity, not gamified cheer, when one is.
- **Peak and ending:** surviving the first freeze; ending is the year-end herd summary. Remove helplessness - every loss names a cause and what can still be done - and grind: never repeat an unchanged chore more than it teaches.

## Juice and feedback moments

- **Reserve ring crosses a tier** (level 2): ring turns amber and a short label changes once; reduced motion: static ring/label; sound: low tone, opt-in.
- **Condition trend tick** (level 1): a dot lands on the sparkline after the Night; reduced motion: dot appears; sound: none.
- **Freeze front arrives** (level 2): calm frost vignette on the water chip; reduced motion: static chip with icon/text; sound: soft wind, opt-in.
- **Freeze survived recap** (level 3): short "no losses" card beside the reserve graph; reduced motion: static recap; sound: quiet, no fanfare.
- Decision surfaces stay at level 1; no cheer for a survival that was simply avoided.

## Open questions

- Should condition be one 1-5 score or a species-specific scale with weight shown separately, given the server publishes a single `conditionScore` (`protocol.ts:3884`)?
- How many days of cover is the right default warning threshold before a student sets their own?
- Is a mortality loss better taught by a single named animal or an aggregate head count, given no per-head mortality projection exists today?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Condition score, trend and bounded history are visible for every tracked herd, with an explicit "not tracked" state.
- [ ] Feed and water cover days are shown with quality and frozen share before a top-up.
- [ ] A shortage-tier change names affected heads and production loss, or states that the engine does not publish them.
- [ ] A top-up before a freeze changes the next Night's survival and the journal records it.
- [ ] A forage budget set from the desk reaches the cover-day alert.
- [ ] Condition rebound after intervention is visible in history.
- [ ] Cull value never implies a condition adjustment the engine does not apply.
- [ ] The top-up form uses a feed-lot picker and a kg stepper bounded by the lot's available quantity.
- [ ] The top-up receipt stays in the sheet until dismissed, and the Night's settled result follows it.
- [ ] A missing tier or usable-litres value shows "unavailable", never "full" or zero.
- [ ] At 360 px the reserves sheet has no horizontal overflow, and axe is serious/critical clean.

## Core dependencies (out of scope)

- Body-condition derivation per species/detail level, trend bounds, reserve coverage math, quality discounts, freeze fraction, sequential allocation, hunger/thirst tiers and mortality tiers are engine-owned; the UI displays results (`herd-plan.ts:499-687`).
- Whether standard detail publishes worst tier and affected heads (BC-02) and whether body condition reaches cull value (BC-03) are engine gaps; the UI shows honest unavailable states until they close.
- Forage cover days are not currently published (`animals-desk.tsx:2599-2602`); the UI does not compute them.
- A condition history series and a Night top-up effect projection are needed before the trend and mortality journal can be real; until then those surfaces say "not published".
