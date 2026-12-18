# Intercrop and grazing - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/60-intercrop-grazing-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the dashboard already publishes a companion-crop field marker (`CompanionRibbon` in `src/_astro/src/components/game/field-desk.tsx:440-500`), a cover-mix credit reader with forage kg/ha, service credit and a termination window (`src/_astro/src/game/field-ops-plan.ts:178-218`, rendered at `field-pass-planner.tsx:175-199`), and a pasture/rotation board with paddock residual, parasite load and forage cover (`animals-desk.tsx:2432-2598`). The glossary even explains residual, paddock rest, parasite load and animal-unit-month (`glossary.ts:240-277`, `1004-1010`). What is missing is the integration fantasy itself: no companion panel with age/forage/rest/parasite, no grazing dialog with a 1-30 day stepper showing residual after, rest days and labor cost, no herd-reserve delta from grazing, and no "which path consumed the N credit" line. The strongest new finding is an honesty gap that doubles as a core dependency: the pasture ReservesCard explicitly says "Days of cover" is not published (`animals-desk.tsx:2599-2602`), so the prompt's cover-day and credit previews cannot be invented client-side.

## What the prompt asks for

- A Fields card and Companion Layer panel on the field map, a field ribbon showing companion, forage, rest and termination readiness, and a Herd card with feed reserves.
- Companion identity and age, standing forage, grazing history, rest, parasite load, termination eligibility, herd feed reserves and field nutrients in one read.
- Plant one companion (clover/vetch/cereal rye) per field with seed cost and initial forage shown before confirm; refuse a second with a reason.
- Graze an existing ruminant herd 1-30 days within rest, residual and forage-floor limits, with a preview of intake, residual before/after, labor cost, rest days and herd reserve after.
- Rest a paddock to rebuild forage and lower parasite load; terminate for a one-time N credit and residue once the minimum age is met.
- Show the herd story: grazed feed into reserves, manure back to the field, and the effect on condition and mortality.
- Watch the cash crop: early competition and N credit vs immobilization after termination; show which path consumed the credit.
- Compare a grazed companion vs a standard cover crop honestly, with a season recap of grazed days, feed credited, N returned and cash-crop yield.
- Keyboard path, word+icon readiness, units (kg forage, days, cm residual, kg N/ha, head, AU/ha), text summaries for charts, reduced motion, first-use terms, 360 px stacked dialog with a 44 px day stepper, and axe-clean surfaces.

## Current UX support

Legend: yes = a named dashboard surface covers it; partial = a raw record, generic form or read tool covers part of it; no = nothing in the dashboard covers it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Companion field marker / ribbon | yes | partial | no | `CompanionRibbon` badges "field · companionId" and links related actions (`field-desk.tsx:461-500`). |
| Companion age, forage, rest, parasite, readiness | no | no | no | Ribbon shows only id; pasture board has residual/parasite per paddock (`animals-desk.tsx:2432-2480`) but not joined to the companion. |
| Plant one companion with seed cost + forage preview | no | partial | no | Related intercrop actions listed as buttons (`field-desk.tsx:468-499`); generic deal shows product cost (`action-summary.ts:78-198`), no initial forage. |
| One companion per field refusal | no | partial | no | No companion-card state; engine would enforce, UI does not state the reason. |
| Graze dialog with days 1-30, residual, labor, herd reserve | no | partial | no | No grazing dialog; `graze_cover_crop` appears as a generic action via `action-catalog.ts` / `entity-options.ts:248` patterns. |
| Herd picker filtered to ruminants with reasons | no | partial | no | Generic entity pickers exist (`entity-options.ts`); no ruminant filter reason. |
| Rest / parasite decay shown | partial | partial | no | Pasture paddock view shows parasite load and rest-based ceiling notes (`animals-desk.tsx:2432-2480`, glossary `parasite-load`). |
| Termination eligibility + one-time N credit | partial | partial | no | `coverMixCredit()` publishes service credit and a termination window (`field-ops-plan.ts:190-217`, `field-pass-planner.tsx:192-198`); no eligibility reason or one-time guard. |
| N credit path (companion vs standard cover) | no | no | no | Nothing marks which path consumed the credit; the field nutrient ledger has no such line. |
| Herd reserve change / grazed feed vs purchased feed | no | no | no | Pasture reserves explicitly withhold "Grazed intake" and "Days of cover" (`animals-desk.tsx:2591-2602`). |
| Cash-crop competition / immobilization | no | no | no | No competition window or post-termination N-available line. |
| Season comparison grazed vs standard cover | no | no | no | No such comparison surface; `coverMixCredit` is per-field only. |
| Glossary / teaching | partial | partial | no | residual, paddock-rest, animal-unit-month, parasite-load explained (`glossary.ts:240-277`, `1004-1010`); no companion-specific hint (`hints.ts`). |

## Gaps

- **No companion layer panel.** `CompanionRibbon` (`field-desk.tsx:461-500`) is a badge strip, not a card with identity, age, forage, rest, parasite load and readiness; the grazing history is missing entirely.
- **No grazing decision surface.** The prompt's core loop (notice → graze within limits → see reserves move) has no dialog. Days, residual after, rest consumed, labor cost and reserve after are nowhere in one preview.
- **Herd integration is explicitly withheld.** `ReservesCard` says grazed intake is not in the reserve slice and "Days of cover" is not computed (`animals-desk.tsx:2591-2602`), so the herd story cannot be told today.
- **No N-credit path indicator.** `coverMixCredit()` returns a `serviceCreditCents` and a termination window (`field-ops-plan.ts:190-217`) but nothing says whether the companion or a standard cover path paid it.
- **No one-time/eligibility guard.** The termination window is shown (`field-pass-planner.tsx:192-198`) but there is no minimum-age reason on a disabled Terminate control.
- **No season-level grazed-vs-cover comparison** and no year-shape ribbon that makes the companion's short season obvious.
- **Rest period is passive.** The pasture board describes the rest ceiling (`animals-desk.tsx:2475`) but there is no "rest this paddock" action with a visible countdown.
- **First-use teaching is partial.** The glossary covers the vocabulary; `hints.ts` has no companion/graze hint.

## Proposed UX

- **One Companion Layer panel** on the field map, below `CompanionRibbon` (`field-desk.tsx:461-500`), with a field ribbon per companion: companion icon, age, standing forage (kg), rest days, residual (cm), parasite load and a readiness badge (grazed/resting/ready/terminated) - each with an icon and a word. Reuse Badge, MetricGauge and the farm map; no new navigation.
- **Companion card:** identity, planted date, grazing history, minimum age, and the N-credit estimate with its basis. Where the engine has not measured forage, say "forage not measured" with the last reading's date, never 0 kg.
- **Plant flow:** one companion per field via a picker (clover/vetch/cereal rye); the dialog's "The deal" block (`action-dialog.tsx:753-784`) shows seed cost and initial forage before Confirm. A second plant is refused with "This field already has an active companion - view or terminate first" written on the control (`action-dialog.tsx:846-858`).
- **Grazing dialog (reuse `action-dialog.tsx`):** herd picker filtered to ruminants with a reason on each excluded herd; days as a whole-number 1-30 stepper bounded by the forage floor and herd intake, with rest days shown beside it; above Confirm, expected intake, residual before→after, labor cost, rest days consumed and herd reserve after share one block. A paddock below its rest requirement warns before grazing. A partial/unavailable forage or reserve value says "not measured"/"not published", never zero (`animals-desk.tsx:2599-2602` is the precedent).
- **Rest action:** a "Rest this paddock" verb with a visible countdown, sourced from the pasture rest model; show parasite decay as a text line, not an animation.
- **Termination preview:** N credit and residue estimated before, settled after; show minimum age and eligibility date; a refused termination states the exact reason and next action rather than showing a dead button. Add a one-time guard line and an "N credit path: companion / standard cover" indicator so credits are not double-counted.
- **Herd story:** add a "grazed feed" line to the reserve card, separated from purchased feed, with a link to the paddock that supplied it; mark manure N returned to the field in the field nutrient ledger. Until the engine publishes cover days, keep the honest "Days of cover not published" (`animals-desk.tsx:2599-2602`).
- **Season recap:** extend the season recap component with grazed days, feed credited, N returned and cash-crop yield for grazed vs standard-cover fields, on the same axes.
- **Primary flow:** field → companion ribbon → plant → read forage/rest → graze within limits → rest → terminate → read credit → recap. Stage through the plan tray (`plan-tray.tsx`) as "plant, graze, rest, terminate".

## Data and server needs

- A companion-state projection per field: companion id, age, forage kg, rest days, residual cm, parasite load, termination eligibility and next enabling tool - the field observation currently publishes only `intercropCompanion` (`field-desk.tsx:446-459`).
- A grazing preview with expected intake, residual before/after, labor cost, rest consumed and herd reserve after, plus a herd list filtered to ruminants with exclusion reasons.
- A grazed-feed and manure-N line on herd reserves, and a "credit path" marker on the field nutrient ledger; currently both are withheld (`animals-desk.tsx:2591-2602`).
- A termination result with settled N credit and residue, and a one-time guard so the credit is paid once.
- A season comparison dataset for grazed companion vs standard cover on shared axes.
- Privacy: farm-state projections only; no provider or operator data (`redact.ts:25-45`).

## Accessibility

- Full keyboard path: map → Fields → companion → dialog → Confirm; focus trapped and restored (`action-dialog.tsx:264`).
- No colour-only readiness: grazed/resting/ready/terminated carry an icon and a word; the ribbon badges already pair text with variant (`field-desk.tsx:485-488`).
- Units everywhere: kg forage, days, cm residual, kg N/ha, head, AU/ha with tabular figures (`field-pass-planner.tsx:181-190` models this).
- Forage and rest charts need text summaries and table toggles; work-window and MetricGauge patterns provide accessible-label precedents (`work-window-strip.tsx:45-48`, `field-pass-planner.tsx:40-50`).
- Reduced motion removes field/herd animations; numbers are final.
- Explain companion, residual, N credit, immobilization, AU/ha and parasite load on first use; glossary already covers residual, paddock rest, AU-month and parasite load (`glossary.ts:240-277`, `1004-1010`).
- At 360 px the grazing dialog stacks herd/days/residual as full-width rows with no horizontal scroll and a 44 px day stepper; axe serious/critical clean on the companion panel and dialog; readiness badges read "ready - residual 9 cm".

## Player mental model and learnability

- **Prerequisites:** plants grow and animals eat them; grazing removes forage but returns manure; a rested paddock regrows; legumes can add nitrogen.
- **Likely misconception:** grazing a companion is free feed and any cover credit is the same. The dialog shows residual/rest/labor cost and the termination card shows the actual credit path.
- **First success:** plant a companion and watch forage appear on the ribbon - the nearest current proxy is the companion id badge plus the cover-mix forage figure (`field-pass-planner.tsx:181-184`).
- **Teaching order:** plant → read forage → graze within limits → rest → terminate → read the credit.
- **Safe practice:** practice mode with a forgiving field; grazing previewed; termination one-time and previewed.

## Usability risks

- **A graze is assumed free** - prevention: dialog shows labor cost, residual after and rest days; recovery: field history shows the regrowth lag.
- **The N credit is assumed paid at planting** - prevention: label it estimate until termination and show it on the termination card (`field-pass-planner.tsx:192-198` gives the window); recovery: soil nutrient panel after termination.
- **The companion credit assumed to stack with a standard cover** - prevention: an "N credit path" indicator and one ledger line; recovery: field nutrient ledger lists one line, not two.
- **Trust risk - herd reserve jumps without explanation** - prevention: separate grazed feed from purchased feed; recovery: reserve history shows the grazing entry.
- **A disabled Terminate with no visible reason** - prevention: exact reason and eligibility date written on the control (`action-dialog.tsx:846-858`); recovery: card offers "view eligibility date" or "plant first".
- **A missing forage count read as zero** - prevention: "forage not measured" with last reading date; recovery: next field read updates it.

## Emotional experience and pacing

- **Before:** curiosity - a field with two layers is a small puzzle.
- **During:** the pleasure of animals doing useful work, tempered by rest and residual discipline.
- **After:** satisfaction when the termination credit lands; a lesson when overgrazing sets the field back.
- **Peak and ending:** the first termination with a visible N credit is the peak; the season recap is the ending. Remove the feeling that the companion is a checkbox: every graze changes something visible.

## Juice and feedback moments

- **Companion planted** (level 1): ribbon fills with companion colour and age counter starts; reduced motion: static ribbon; sound: none.
- **Herd grazing** (level 2): forage bar falls while reserve bar rises; reduced motion: final numbers; sound: soft herd ambience, opt-in.
- **Termination credit** (level 3): N credit line posts and the field nutrient card updates; reduced motion: static card; sound: one warm soil thump, opt-in.
- **Residual warning** (level 2): calm amber card with residual and move action; reduced motion: static card; sound: one low note, opt-in.
- Decision surfaces stay at level 1; no celebratory feedback for a routine graze.

## Open questions

- Should the player see kg of forage or days of feed - which is more intuitive for a student, given cover days are currently not published (`animals-desk.tsx:2599-2602`)?
- Is the N credit best taught as a number, a soil colour, or a next-crop yield comparison?
- How do we make the rest period feel active rather than empty?
- Should a companion ever be worth terminating early, and how is that tradeoff shown?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Only one companion is active per field, and the second plant is refused with a reason.
- [ ] Grazing requires an existing ruminant herd and shows residual, rest and labor before confirm.
- [ ] A paddock below its rest requirement warns before grazing.
- [ ] N credit and residue are estimated before termination and settled after it.
- [ ] The field shows which path consumed the N credit - companion or standard cover.
- [ ] Herd reserve changes from grazing are separated from purchased feed.
- [ ] Termination is one-time and year-boundary safe.
- [ ] Grazing days are a bounded whole-number 1-30 stepper with forage floor and rest shown; the herd is a ruminant picker with reasons.
- [ ] The dialog keeps its receipt - days, kg credited, N returned, cost - until dismissed.
- [ ] An unmeasured forage value shows "not measured", never zero.
- [ ] At 360 px the grazing dialog has no horizontal overflow and the day stepper is 44 px.

## Core dependencies (out of scope)

- Companion competition, forage growth, grazing intake, N credit, residue and immobilization are engine models; the UI displays only published outputs (`field-ops-plan.ts:190-217`).
- Seed/feed costs, cover-crop profiles and nutrient recommendations are catalog/engine truth.
- Paddock rest, grazing limits, herd ticks and work orders are engine rules; the UI surfaces state and reasons.
- Grazed intake and cover days are not currently published (`animals-desk.tsx:2591-2602`); until they are, the UI shows honest unavailable states rather than computing them.
- If the engine cannot terminate a companion-only field, the UI shows the refusal with its reason rather than promising a credit it cannot pay.
