# Colostrum, minerals and neonatal care - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/67-colostrum-neonatal-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Animals desk has herd pages, a care wizard, health and withdrawal tabs, and specialist colostrum, mineral and birth-assist tools are reachable through the generic quick actions, but there is no newborn tray, colostrum card, minerals card, copper-risk card, calving card, health board or season survival summary.

## What the prompt asks for

- **See the window coming:** due births, calving dates, dystocia risk, newborns, colostrum reserve and days left - before the window closes.
- **Hit every window:** feed colostrum to the right herd and calves, in litres, inside two days, consuming the reserve and recording fed and missed calves.
- **Correct minerals honestly:** read deficiency flags, dose from real inventory lots, and see the flags actually clear.
- **Keep copper safe:** know which product is for which species, see the risk before dosing, and live with toxicity, vet cost, deaths and a 28-day withdrawal.
- **Resolve difficult births:** call a jack, a vet or a section with visible fees and outcomes for dam and calf.
- **Account for survival to weaning:** births, coverage, neonatal deaths, head and value, sale eligibility.
- **Compare outcomes:** timely, missed, poisoned and unassisted births by surviving productive head, treatment cost, withdrawals, cash and NAV.
- Screens: newborn tray, colostrum card, Minerals card, copper-risk card, calving-assist card, health board, season summary.
- Never hide the reserve consumed, calves not covered, the cost of a feeding, or the withdrawal day; if there is no cash trace for colostrum, say so.
- Accessibility: focusable tray rows, focus-trapped feed sheet, icon plus word for every risk, units, text-first countdown, reduced motion and explained jargon.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Newborn tray with hours left, fed state, urgency sort | no | partial | no | No tray; herds carry a newborn flag only (`entity-choices.ts:105`); window engine exists (`livestock-nutrition.ts:38`, `:341-375`) |
| Colostrum card: reserve gauge, countdown, waiting calves, feed sheet | no | partial | no | `give_colostrum` (`foundation.ts:181-185`); status exposed by `get_herd_status` (`:141`, `:393-447`); no card |
| Minerals card: flags, lots, dose, Night result | no | partial | no | Mineral flags and copper band in the herd projection (`observe.ts:1317-1321`); `manage_livestock action=minerals` (`livestock.ts:97`); no card |
| Copper-risk card: species/product, risk band, withdrawal restated | no | partial | no | Read-only `assess_copper_risk` (`w3-read-tools.ts:541-600`); risk curve (`livestock-nutrition.ts:648-670`); alert (`observe.ts:2976-3005`); no card |
| Calving-assist card with methods, fees and outcomes | no | partial | no | `assist_birth` (`livestock-husbandry.ts:762-880`); calving due shown in the herd page (`animals-desk.tsx:722-729`); no card |
| Health board with withdrawal and release day | partial | partial | no | Health tab clocks and sale block (`animals-desk.tsx:711-721`; `herd-plan.ts:281-329`); per herd only |
| Season survival summary | no | no | no | Generic season recap (`season-recap.tsx:50`) |
| Warnings: window closing, calf un-fed, copper caution, dam low, withdrawal on sale | partial | partial | no | Alerts tab is generic (`journal-panel.tsx:346`); colostrum alert (`foundation.ts:506-514`); copper alert (`observe.ts:2976-3005`) |
| Previews: litres and calves, reserve after, mineral kg and cost, copper band, assist fee | partial | yes | no | `ActionDialog` renders engine previews (`action-dialog.tsx:249-382`); the copper band only appears after the read tool runs |
| Honest "no cash trace" for colostrum | no | partial | no | No UI statement; the engine gap is CN-D |

Legend: yes = the requirement is fully available in that surface; partial = a named piece is available but the core of the requirement is missing; no = nothing in that surface supports it.

## Gaps

- No newborn tray. A birth shows only as a `newborn` flag on a herd chip (`entity-choices.ts:105`), never with hours left or a primary Feed button, so a calf can miss the two-day window silently.
- No colostrum card or feed sheet: reserve litres, calves waiting and reserve-after are not shown together before a feed.
- No minerals card and no flag history. Deficit flags appear as one nested row (`observe.ts:1317-1321`) without the Night timestamp the trust rule requires.
- No copper-risk card. The read-only assessment (`w3-read-tools.ts:541-600`) is not reachable from the Animals desk because its tool name matches none of the desk's tool patterns (`animals-desk.tsx:47-48`), and the 28-day withdrawal (`livestock-nutrition.ts:98`) is only shown after a poisoning.
- No calving-assist card: the three methods with their fees and dam/calf outcomes are one generic action form.
- No health board across herds; withdrawal clocks live inside each herd page.
- No season summary of births, fed, missed, dead, weaned and economics.
- The per-herd action row is capped at three actions (`animals-desk.tsx:802-805`) and the record page at sixteen (`:899`), so `give_colostrum` is buried among specialists.
- Alerts are generic; nothing shows "12 h left" or sorts by urgency.
- Glossary explains colostrum (`glossary.ts:157-163`) but not passive transfer, dystocia or copper toxicity.

## Proposed UX

- **Newborns tray** at the top of the Animals desk whenever a newborn exists: one row per newborn with species, dam, hours left (text first), fed or not, and a primary Feed button; a missed calf stays visible with "window closed" and the reason.
- **Colostrum card**: reserve litres as a gauge, the two-day window as a countdown, calves waiting, and a feed sheet with litres per calf and the reserve after; a partial feed is marked partial.
- **Minerals card**: deficiency flags with source and age, inventory lots with kilograms, the recommended dose, and the Night result ("flag cleared" or "still low").
- **Copper card**: species and product selectors, a risk band (safe, caution, toxic) with the reason, and a confirm that restates the withdrawal if toxicity occurs.
- **Calving card**: the dam, the risk readout, the three assist methods with fees and expected outcomes, and a post-birth summary.
- **Health board**: one table of active withdrawals and release days across herds, linked from each sale block.
- **Season summary**: births, colostrum coverage, neonatal deaths, head and value, sale eligibility and the economic split.
- **Primary flow:** open Animals -> newborn row -> Feed with litres and calves covered -> confirm -> the row turns fed -> minerals flag -> dose from a lot -> advance the Night -> the flag clears with a timestamp -> copper caution -> assess risk read-only -> choose the sheep product -> assist a difficult birth with the fee shown -> weaning tally.
- Empty state: "No newborns right now. When a calf is born it appears here with two days to feed colostrum."

## Data and server needs

- Project `colostrumStatus` (`livestock-nutrition.ts:341-375`) into the herd desk slice: window open, reserve litres, calves fed and missed, newborns and age in days, with a countdown derived from the two-day window.
- Newborn rows with dam and species links so the tray can sort by hours remaining without a client guess.
- Mineral deficiency flags with a change timestamp and source, and the copper band from `assessCopperRisk` (`livestock-nutrition.ts:648-670`).
- Withdrawal release day per treatment from the existing cohort stamps, including the 28-day copper withdrawal (`:98`) and the 100-head attribution cap disclosure (`:111`, `:730-760`).
- Assist methods with fees and dam/calf outcomes from `assist_birth` (`livestock-husbandry.ts:762-880`).
- Mortality, weaning and sale-eligibility tallies for the season summary.
- If colostrum posts no ledger entry (CN-D), the card states "no cash posted for colostrum" rather than inventing a cost.

## Accessibility

- Tray rows are focusable buttons in reading order; the feed sheet traps focus and restores it (`action-dialog.tsx:64`).
- No colour-only risk: the copper band, window state and withdrawal each carry an icon and a word.
- Units everywhere: litres, calves, kg, days and cents.
- The countdown is text first ("31 h left"), with a bar second.
- Reduced motion removes the countdown pulse; sound is opt-in.
- 8th-grade copy with first-use explanations for colostrum, passive transfer, dystocia and copper toxicity.

## Player mental model and learnability

- **Prerequisites:** a newborn needs first milk, a dam can be short of minerals, too much copper is poison, and a birth can need help.
- **Likely misconception:** "colostrum is just the first milking - any amount at any time works." The window is two days and the amount matters; the card must show hours left and litres per calf, and mark partial feeds as partial.
- **First success:** feeding colostrum to the first calf inside the window and seeing it marked fed.
- **Teaching order:** the tray and the window -> a feed -> a missed calf's consequence -> minerals -> copper risk -> assisting a birth -> withdrawals.
- **Safe practice:** practice herd; copper assessment is read-only before any dose; a feed can be undone only if the window still allows it, and the card says so.

## Usability risks

- **The window is missed because the tray was not checked** - prevention: a persistent badge with hours left and an urgency sort; recovery: a missed calf card with the survival effect and what was learned.
- **Colostrum is fed to the wrong calves or herd** - prevention: the feed sheet names each calf and dam; recovery: counts are per calf, not a single total.
- **Sheep are dosed with cattle mineral** - prevention: the product selector filters by species and the risk band appears before confirm; recovery: the copper card explains the outcome and the withdrawal.
- **Trust risk: minerals clear a flag the engine did not actually correct** - prevention: flags show only engine state changes with a Night timestamp; recovery: the flag history shows who changed it and when.

## Emotional experience and pacing

- **Before:** a nervous, hopeful watch on a calving pen.
- **During:** fast, warm urgency inside the window; careful reading at the copper card.
- **After:** relief for a fed calf, a real sting for a missed one, and sober caution after a toxicity.
- **Peak and ending:** the first fully-fed newborn crop is the peak; the weaning tally is the ending. Remove the feeling of a hidden loss: no calf may vanish without a card.

## Juice and feedback moments

- **Colostrum fed** (level 2): the calf row turns from waiting to fed with a short warm glow; reduced motion: static state change; sound: a soft calf call, opt-in.
- **Flag cleared on the Night** (level 2): the mineral row's flag fades out and is replaced by "cleared"; reduced motion: text swap; sound: none.
- **Copper risk band** (level 1): the band appears with its reason as the dose changes; reduced motion: static band; sound: none.
- **Newborn saved from a difficult birth** (level 3): the dam and calf cards settle together on live outcomes; reduced motion: static cards; sound: quiet, no fanfare.

## Open questions

- Should a missed calf be shown as a named individual or a count, at each detail level?
- Is the two-day window best taught by a countdown, a calendar, or a story beat on the first miss?
- Should colostrum feeding post a cash cost, and if so, how is it shown until the engine does?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The newborn tray shows hours left in the window, sorted by urgency, before any calf can be missed silently.
- [ ] A colostrum feed shows litres, calves covered and reserve after, and marks partial feeds as partial.
- [ ] Mineral dosing shows the lot, quantity and cost, and a flag changes only with a Night timestamp.
- [ ] Copper risk is shown read-only before any dose, and a toxic outcome shows vet cost, deaths and the withdrawal.
- [ ] Assist methods show their fees and dam/calf outcomes.
- [ ] Treated newborns and copper outcomes block the correct sale outlets with the release day named.
- [ ] If colostrum has no cash trace, the card says so instead of inventing a cost.
- [ ] The season summary separates technical support from economic viability.

## Core dependencies (out of scope)

- The colostrum window length, reserve consumption, mortality inputs, mineral balancing, copper assessment and 100-head attribution cap, dystocia risk and withdrawal persistence are engine-owned; the UI displays their results.
- Whether colostrum feeding posts a ledger entry and consumes a replacer lot (CN-D) is an engine gap; until it is closed the UI shows "no cash trace" rather than a made-up price.
- Neonatal mortality tiers and weaning eligibility are engine rules; the season summary reads their outcomes.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-14-scenario-personas-enterprises.md`): unified sale-gate banner across livestock/milk/flower/grain; herd-work slice; workspace tabs; ~75 code sentences.
- **Still open:**
  - No newborn tray. A birth shows only as a `newborn` flag on a herd chip (`entity-choices.ts:105`), never with hours left or a primary Feed button, so a calf can miss the two-day window silently.
  - No colostrum card or feed sheet: reserve litres, calves waiting and reserve-after are not shown together before a feed.
  - No minerals card and no flag history. Deficit flags appear as one nested row (`observe.ts:1317-1321`) without the Night timestamp the trust rule requires.
  - No copper-risk card. The read-only assessment (`w3-read-tools.ts:541-600`) is not reachable from the Animals desk because its tool name matches none of the desk's tool patterns (`animals-desk.tsx:47-48`), and the 28-day withdrawal (`livestock-nutrition.ts:98`) is only shown after a poisoning.
  - No calving-assist card: the three methods with their fees and dam/calf outcomes are one generic action form.
  - No health board across herds; withdrawal clocks live inside each herd page.
  - No season summary of births, fed, missed, dead, weaned and economics.
  - The per-herd action row is capped at three actions (`animals-desk.tsx:802-805`) and the record page at sixteen (`:899`), so `give_colostrum` is buried among specialists.
  - Alerts are generic; nothing shows "12 h left" or sorts by urgency.
  - Glossary explains colostrum (`glossary.ts:157-163`) but not passive transfer, dystocia or copper toxicity.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
