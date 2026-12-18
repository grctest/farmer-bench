# Colostrum and neonatal - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/67-colostrum-neonatal-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the *tools* for this persona exist: the action catalog has feed colostrum (calves/litres), assist a birth (method/operator) and a read-only assess-copper-risk action (`src/_astro/src/game/action-catalog.ts:459-542`), and the herd page's MineralsPanel already shows copper band, dose, toxic threshold, margin, mineral inventory, deficiency flags, withdrawal and a sale gate with an attribution cap, explicitly labelled a read-only engine projection (`animals-desk.tsx:805-961`). The server publishes mineral and nutrition views (`src/_elysia/app/src/protocol.ts:3881-3889`). What is missing is the *first-hours* experience: no newborn tray with hours-left sorted by urgency, no colostrum card with reserve gauge and countdown, no feed sheet with a 0.5 L stepper and calf multi-select, no explicit "no cash posted for colostrum" state, no calving-assist card with fees and outcomes, and no season survival comparison. The strongest new finding is that the copper card already carries the exact honesty the prompt asks for - "Per-head attribution capped at N", "Sale blocked" and "Read-only engine projection... no mineral lot is consumed here" (`animals-desk.tsx:930-957`) - so the safety half is further along than the old report suggests.

## What the prompt asks for

- An Animals desk with a newborn tray, a colostrum card, a Minerals card, a copper-risk card, a calving-assist card, a health board and a season summary.
- See due births, calving dates, dystocia risk, newborns, colostrum reserve and days left in the window *before* it closes.
- Feed colostrum to the right herd and calves, in litres, inside two days, consuming the reserve and recording fed and missed calves; partial feeds labelled partial before confirm.
- Correct minerals from real inventory lots and see flags clear only with a Night timestamp.
- Assess copper risk read-only before dosing, with species/product safety and a visible toxicity/withdrawal consequence.
- Assist difficult births with a jack, vet or section and visible fees and dam/calf outcomes.
- Account for survival to weaning: births, coverage, neonatal deaths, head and value, sale eligibility; compare timely/missed/poisoned/unassisted outcomes by surviving productive head, treatment cost, withdrawals, cash and NAV.
- If the engine has no cash trace for colostrum (CN-D), say "no cash posted for colostrum" instead of inventing a cost.
- Keyboard path with focusable tray rows, icon+word risk states, text-first countdown, tabular units, reduced motion, first-use terms, 360 px stacked sheet/one-newborn-per-row and axe-clean surfaces.

## Current UX support

Legend: yes = a named dashboard surface covers it; partial = a raw record, generic form or read tool covers part of it; no = nothing in the dashboard covers it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Newborn tray with hours left, sorted by urgency | no | no | no | Newborns appear only as a count on a herd row (`animals-desk.tsx:1391-1392`, `entity-choices.ts:106`); no tray. |
| Due births / dystocia risk | partial | partial | no | ReproTimeline shows breeding/calving/lactation dates (`animals-desk.tsx:695-701`, `herd-plan.ts:367`); no dystocia risk readout. |
| Colostrum reserve gauge + window countdown | no | partial | no | `colostrum` action with calves/litres extra inputs (`action-catalog.ts:459-469`); no reserve gauge or countdown. |
| Feed sheet with litres stepper + calf multi-select | no | partial | no | Generic form renders `calves`/`litres` inputs; no 0.5 L bounded stepper or name-based multi-select. |
| Partial feed labelled partial before Confirm | no | no | no | No partial-feed state anywhere. |
| "No cash posted for colostrum" honest state | no | no | no | Generic deal says "No cash moves. The farm settles this from state." (`action-dialog.tsx:752-758`) - close but not colostrum-specific. |
| Mineral flags + inventory lots + Night clearing | partial | partial | no | Mineral safety shows flags, inventory kg, daily need, "a dose clears at most the oldest flag at Night" (`animals-desk.tsx:805-961`); no lot picker/dose sheet. |
| Copper risk read-only before dose | yes | yes | no | `assess-copper` action "Consumes no lot" (`action-catalog.ts:532-542`); MineralsPanel band/dose/toxic threshold/margin (`animals-desk.tsx:809-870`). |
| Copper toxicity: vet cost, deaths, withdrawal | partial | partial | no | Withdrawal badge + "copper" cause + sale gate shown (`animals-desk.tsx:881-958`); no vet cost/deaths line. |
| Assist birth with fees and dam/calf outcomes | partial | yes | no | `assist-birth` action with method/operator (`action-catalog.ts:470-480`); no fee/outcome card. |
| Health board with withdrawal/release day | partial | partial | no | TreatmentClockList and withdrawal clocks (`animals-desk.tsx:963-970`, `2076-2085`); no sale-outlet blocking view with release day per outlet. |
| Season survival comparison | no | no | no | No timely/missed/poisoned/unassisted comparison. |
| Persistent feed receipt | no | no | no | Generic receipt stage keeps call lines (`action-dialog.tsx:1043-1083`). |
| Glossary / teaching | partial | partial | no | `colostrum` and `withdrawal` entries (`glossary.ts:174-188`); no colostrum-specific hint (`hints.ts`). |

## Gaps

- **No newborn tray.** Newborns are a count (`animals-desk.tsx:1391-1392`), so hours-left, sorting by urgency, fed/missed state and "fed by automation" cannot be shown - a missed calf can vanish silently, the exact failure the prompt forbids.
- **No colostrum card or feed sheet.** The action exists (`action-catalog.ts:459-469`) but the reserve gauge, two-day countdown, 0.5 L stepper (reserve as max) and calf multi-select by name are absent; no partial-feed label before Confirm.
- **No colostrum cash honesty.** The generic deal's "No cash moves" (`action-dialog.tsx:752-758`) is not colostrum-specific and does not state the engine gap (CN-D).
- **No dose sheet with lot picker.** MineralsPanel is read-only by design (`animals-desk.tsx:955-958`); dosing through a generic form offers no lot, kg, cost or Night timestamp on the flag change.
- **No calving-assist card.** Method/operator are form inputs (`action-catalog.ts:470-480`) with no fee, expected dam/calf outcome or available-vet readout.
- **No copper toxicity consequence line** beyond withdrawal/gate badges (`animals-desk.tsx:910-946`); vet cost, deaths and the 28-day withdrawal are not assembled.
- **No season survival comparison** and no persistent feed receipt.
- **First-use teaching partial.** colostrum/withdrawal have glossary entries (`glossary.ts:174-188`); passive transfer, dystocia and copper toxicity do not.

## Proposed UX

- **One Animals desk** with a newborn tray at top, then a colostrum card, a Minerals card (reuse the existing MineralsPanel), a copper-risk card, a calving-assist card, a health board and a season summary. Keep the existing herd tabs and keyboard model (`animals-desk.tsx:1961-1979`).
- **Newborn tray:** one row per newborn with species, dam, hours left as text first ("31 h left") with a bar second, colostrum fed/not, and a primary Feed button. Sort by hours remaining; a missed calf stays visible with "window closed" and the reason; an auto-fed calf reads "fed by automation". This is the single most important gap to close.
- **Colostrum card:** reserve litres as a gauge, the two-day window as a text countdown, calves waiting, and a feed sheet. Above Confirm in "The deal" (`action-dialog.tsx:753-784`): litres per calf, calves covered **by name**, reserve after and hours left. A partial feed is labelled partial before Confirm; a closed window states the alternative (buy replacer, feed another dam's reserve) on the button (`action-dialog.tsx:846-858`). If the engine has no cash trace, print "no cash posted for colostrum (CN-D)" rather than an invented cost.
- **Feed sheet (reuse `action-dialog.tsx`):** litres as a bounded 0.5 L stepper with the reserve as max and a text field beside it; calves as a multi-select from the newborn tray by name, never typed ids. After Confirm keep the receipt - calf names, litres each, reserve before→after, fed vs missed counts, window state - until dismissed, with "feed the next calf" as the next step.
- **Minerals and copper:** keep the read-only MineralsPanel (`animals-desk.tsx:805-961`) and the `assess-copper` action; add a dose sheet with product/lot picker filtered by species, kg, cost and a read-only risk band (safe/caution/toxic) with the reason. A toxic outcome shows vet cost, deaths and the 28-day withdrawal; flags clear only with a Night timestamp, and the flag history shows when and by what.
- **Calving-assist card:** dam, dystocia risk readout, three methods (jack/vet/section) with fees and expected dam/calf outcomes, an available-vet readout, and a post-birth summary; confirm fee before commitment.
- **Health board:** active copper/treatment withdrawal with release day and which sale outlets are blocked.
- **Season summary:** timely/missed/poisoned/unassisted births on surviving productive head, treatment cost, withdrawals, cash and NAV; separate technical support from economic viability.
- **Primary flow:** tray → window → feed → missed-calf consequence → minerals → copper risk → assist → withdrawals → survival comparison. Night checks run automatically but feeding is a player act; the tray never hides an auto-fed calf.

## Data and server needs

- A newborn projection with id, dam, species, birth time, hours left in window, fed state and an automation flag; the client only has a `newbornHead` count (`animals-desk.tsx:1391-1392`).
- A colostrum reserve (litres) and a window end time, plus a per-calf fed/missed result and a partial-feed flag.
- An explicit colostrum cash-trace flag (CN-D) so the card can say "no cash posted" instead of inventing a cost.
- A mineral dose preview with lot, kg, cost, a read-only copper band and species/product safety, and a Night flag-change timestamp; the server publishes `mineral` and `nutrition` (`protocol.ts:3881-3889`), not a dose projection.
- A calving-assist projection with methods, fees, expected outcomes and vet availability, plus a toxicity consequence line (vet cost, deaths, withdrawal days).
- A season dataset for timely/missed/poisoned/unassisted outcomes; the withdrawal block/release day is already projected (`game/view-model.ts:270-297`, `animals-desk.tsx:881-946`).
- Privacy: farm-state projections only (`redact.ts:25-45`).

## Accessibility

- Keyboard: tray rows focusable, feed sheet traps focus and restores it (`action-dialog.tsx:264`); keep the existing arrow-key tab model (`animals-desk.tsx:1961-1979`).
- No colour-only risk: copper band, window state and withdrawal each carry an icon and a word; the copper badge pairs word with tone (`animals-desk.tsx:894-899`).
- Units everywhere: litres, calves, kg, days, cents with tabular figures.
- The countdown is text first ("31 h left") with a bar second; give the bar an accessible label matching the text.
- Reduced motion removes the countdown pulse; sound is opt-in.
- Explain colostrum, passive transfer, dystocia and copper toxicity on first use; colostrum and withdrawal already have glossary entries (`glossary.ts:174-188`).
- At 360 px the feed sheet stacks litres/calves/reserve without horizontal scroll, Confirm is a 44 px target, and the tray keeps one newborn per row with hours-left text visible; axe serious/critical clean; copper band's accessible name reads "caution - cattle mineral to sheep".

## Player mental model and learnability

- **Prerequisites:** a newborn needs first milk; a dam can be short of minerals; too much copper is poison; a birth can need help.
- **Likely misconception:** "colostrum is just the first milking - any amount at any time works." The window is two days and the amount matters; show hours left, litres per calf and partial labels.
- **First success:** feeding colostrum to the first calf inside the window and seeing it marked fed - currently impossible without a tray; the nearest current action is the generic Feed colostrum form.
- **Teaching order:** tray and window → a feed → a missed calf's consequence → minerals → copper risk → assisting a birth → withdrawals.
- **Safe practice:** practice herd; copper assessment is read-only before a dose; a feed can be undone only while the window allows, and the card says so.

## Usability risks

- **The window is missed because the tray was not checked** - prevention: persistent badge with hours left and urgency sort; recovery: missed-calf card with survival effect and lesson (today a calf can vanish silently - the strongest gap).
- **Colostrum fed to the wrong calves/herd** - prevention: feed sheet names each calf and dam; recovery: counts are per calf, not a single total.
- **Sheep dosed with cattle mineral** - prevention: product selector filters by species and risk band appears before confirm (`action-catalog.ts:532-542`, `animals-desk.tsx:894-899`); recovery: copper card explains outcome and withdrawal.
- **Trust risk - minerals clear a flag the engine did not correct** - prevention: flags show only engine state changes with a Night timestamp; recovery: flag history shows who changed it and when.
- **A disabled Feed with no visible reason** - prevention: empty reserve or closed window written on the button with the alternative (`action-dialog.tsx:846-858`); recovery: button opens the reserve source.
- **A missing reserve value read as zero litres** - prevention: "reserve not published" with last reading time, never 0 L; recovery: next milking updates it.

## Emotional experience and pacing

- **Before:** a nervous, hopeful watch on a calving pen.
- **During:** fast, warm urgency inside the window; careful reading at the copper card.
- **After:** relief for a fed calf, a real sting for a missed one, sober caution after toxicity.
- **Peak and ending:** the first fully-fed newborn crop; ending is the weaning tally. Remove the feeling of a hidden loss: no calf may vanish without a card.

## Juice and feedback moments

- **Colostrum fed** (level 2): calf row turns waiting→fed with a short warm glow; reduced motion: static state change; sound: soft calf call, opt-in.
- **Flag cleared on the Night** (level 2): mineral row's flag swaps to "cleared"; reduced motion: text swap; sound: none.
- **Copper risk band** (level 1): band appears with reason as the dose changes; reduced motion: static band; sound: none.
- **Newborn saved from a difficult birth** (level 3): dam and calf cards settle on live outcomes; reduced motion: static cards; sound: quiet, no fanfare.
- Decision surfaces stay at level 1; a missed calf gets no celebratory or punitive effect, just honest copy.

## Open questions

- Should a missed calf be shown as a named individual or a count at each detail level, given the client currently has only a head count (`animals-desk.tsx:1391-1392`)?
- Is the two-day window best taught by a countdown, a calendar or a story beat on the first miss?
- Should colostrum feeding post a cash cost, and if not, how is the CN-D gap shown until the engine closes it?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The newborn tray shows hours left, sorted by urgency, before any calf can be missed silently.
- [ ] A colostrum feed shows litres, calves covered by name and reserve after, and marks partial feeds partial.
- [ ] Mineral dosing shows lot, quantity and cost, and a flag changes only with a Night timestamp.
- [ ] Copper risk is shown read-only before any dose, and a toxic outcome shows vet cost, deaths and withdrawal.
- [ ] Assist methods show fees and dam/calf outcomes.
- [ ] Treated newborns and copper outcomes block the correct sale outlets with the release day named.
- [ ] If colostrum has no cash trace, the card says so instead of inventing a cost.
- [ ] The season summary separates technical support from economic viability.
- [ ] Litres are a bounded stepper with a unit and reserve as max, and calves are picked by name from the tray.
- [ ] The feed sheet keeps its receipt until dismissed; a partial feed is labelled before confirmation.
- [ ] A missing reserve shows "not published", never zero litres.
- [ ] At 360 px the tray and feed sheet have no horizontal overflow, and axe is serious/critical clean.

## Core dependencies (out of scope)

- The colostrum window length, reserve consumption, mortality inputs, mineral balancing, copper assessment and the 100-head attribution cap, dystocia risk and withdrawal persistence are engine-owned; the UI displays results.
- Whether colostrum feeding posts a ledger entry and consumes a replacer lot (CN-D) is an engine gap; until it closes the UI shows "no cash trace" rather than a made-up price.
- A newborn projection with hours left, a colostrum reserve and a per-calf fed/missed result are needed before the tray and feed sheet can be real; until then those surfaces show honest unavailable states.
- Calving-assist fees/outcomes and a toxicity consequence (vet cost, deaths) are engine projections not currently published; the card does not estimate them.
- Withdrawal block/release day is projected (`game/view-model.ts:270-297`) and must stay the source of truth for sale gating.
