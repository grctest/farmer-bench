# Peach orchard block - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/crops/20-peach-orchard.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Perennials desk shows peach block records with a load line, bearing state, frost warning and fruit-lot cards, but the early thin window that is the whole skill of peaches, the 60% target as a teaching moment, the three-year wait and the no-cold-chain fact have no dedicated surface.

## What the prompt asks for

- Set the scene: acres, training system, age, load against 60%, prune and thin stamps, four yield slots, structure resale, cash, NAV.
- Try the failures: a prune outside 350-60, a thin outside the early 90-150 window, an overload, bloom frost, a bearing year skipped, a bruised lot relabeled, a lien, a removal.
- See the first mark: the stamp, the load, the record, the fruit lot, structure condition, the ledger line - a notice alone is not a mark.
- Watch it stack: ×0.85 unpruned, the overload term, the 0.12 biennial correction and the age term, all clamped to 0.6-1.2.
- Trace the reach: structure NAV, owner hours, other blocks, the `FRUIT-<fieldId>-<year>` lot, liens, the next crop on the field.
- Carry it over: stamps, up to four records, age, condition, resale and an unharvested year.
- Hear it in time: overdue prune or thin, the window, block id, severity after 30 days, the tool.
- Repair at a price: prune, thin, harvest, sell, repair or remove once.
- Meet the gate: refused grades stay refused, liens block sales, disposal costs money.
- Square the ledger: each line once.

## Current UX support

Legend: yes = a dedicated surface exists today; partial = reachable through a generic form, record dump or single-value gauge; no = nothing in the dashboard reads it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Peach card: age, juvenile or bearing, load/60%, days to thin window, structure, lien | partial | partial | no | Block plan `perennial-plan.ts:128-335`; header `perennial-desk.tsx:248-255` |
| Early-window banner for thin 90-150 | no | no | no | Profile `perennial-blocks.ts:152-153`; window alerts cannot special-case it `perennial-plan.ts:394-428` |
| Load explained as a target, not a score | partial | partial | no | "Crop load X% · cap 60%" and the over-cap warning `perennial-plan.ts:204-232` |
| Prune dial 350-60 with next open day | no | no | no | `windowAlerts` split parse `perennial-plan.ts:403-421`; engine alert `perennial-blocks.ts:1692-1701` |
| Bloom frost card | partial | no | no | Frost warning from record fields `perennial-plan.ts:284-312`; engine alert with window `perennial-blocks.ts:1719-1742` |
| Yield slots, advisory excluded | partial | partial | no | Vintage table `perennial-plan.ts:337-363`; engine exclusion `perennial-blocks.ts:1501-1504` |
| Fruit-lot card with lien and refusal | partial | partial | no | Lot cards `perennial-desk.tsx:466-500`; lien `perennial-blocks.ts:1192-1195` |
| No cold chain stated for peaches | no | no | no | `FRUIT_INSTANT_SALE_BASIS` `perennial-blocks.ts:304-313`; the fact is never shown |
| Harvest / sell / dispose / remove actions | partial | partial | no | Tools `perennial-blocks.ts:337-456`; no Guided catalog entries `action-catalog.ts:42-949` |
| Owner-hour capacity | no | partial | no | `PERENNIAL_OWNER_HOURS` `perennial-blocks.ts:31-33`; gate `perennial-blocks.ts:42-64` |
| Overdue alerts with severity and next open day | partial | partial | no | `perennial-blocks.ts:1649-1786` in `context.alerts` `observe-views.ts:4399`; generic tab `journal-panel.tsx:346-362` |
| Empty state naming the three-year wait | no | no | no | "No blocks match." `perennial-desk.tsx:265-267` |

## Gaps

- The peach thin window 90-150 is the earliest on the farm and the profile's whole teaching point (`perennial-blocks.ts:152-153, 583-585`), but the desk has no early-window banner, countdown or distinct chip: the window alerts panel derives from record keys (`perennial-plan.ts:394-428`) and the generic Alerts tab shows a flat list (`journal-panel.tsx:346-362`).
- Crop load is the lightest target of any block (60%, `perennial-blocks.ts:156`) and the profitable move is removing fruit, but the load line is a static number with a cap (`perennial-plan.ts:204-232`); there is no "more fruit is less money" explanation, no fruit-spacing visual, and no before/after grade estimate on the thin button.
- The three-year wait and horizon note are missing: `perennialBlockView.yearsToBearing` and `bearsWithinHorizon` (`perennial-blocks.ts:1528-1603`) are published in the field observation (`observability.ts:577-589`) but the desk cannot read the nested object (`record-context.ts:37-64`), and the "Not bearing yet" panel depends on a record field the raw block does not carry (`perennial-desk.tsx:502-526`).
- No cold chain exists for peaches - the fruit lot settles as an instant sale (`perennial-blocks.ts:304-313, 1236-1243`) - but no card says so; a player reasonably expects to store fruit, and only finds out at the lot card.
- The wrap prune window 350-60 is not drawable and `lastPruneDay` can be misread as a future window by `windowAlerts` (`perennial-plan.ts:403-421`).
- The 0.12 biennial dip, ×0.85 and overload terms are engine-side (`perennial-blocks.ts:1487-1509`) and never attributed; the vintage table cannot separate real from advisory or skipped records (`perennial-plan.ts:337-363`).
- Structure condition, resale, lien state and refusal risk are not on the block or lot card; the outcomes arrive after submit as `OutcomeBanner` text (`outcome-banner.tsx:179-238`).
- Training system and establishment comparison are Manual-only (`perennial-blocks.ts:141-236`), with no Guided entry (`action-catalog.ts:42-949`), and owner hours are charged silently (`perennial-blocks.ts:31-87`).

## Proposed UX

- **Entry:** Office -> Perennials tab -> Peach block card, with a `Thin now` chip when the early window is open and a `days left` countdown when it is close.
- **Peach card:** variety, training badge, age and pennant, load bar `52% of 60% target`, chill hours toward 800, structure condition and resale, lien chip.
- **Early-window banner:** "Peach thinning - the earliest window on the farm, day 90-150" with a countdown, a one-line reason ("too much fruit means small, poor peaches"), and a `Thin` button.
- **Thin sheet:** current load, target 60%, the per-acre cost and owner hours, the expected grade and size direction, and a preview of the harvest factor before and after, labelled `Estimate`.
- **Prune dial:** 350-60 drawn across the year boundary with a today marker and next open day; the stamp and last action day sit beside it.
- **Bloom frost card:** the risk window, the affected bloom stage, and what the engine will do - no invented frost protection.
- **Fruit-lot drawer:** grade, pounds, book value, lien chip, buyer reply, `Sell` / `Dispose`, and a plain line: "No cold storage for peaches - the lot settles at harvest value." No cooler control is shown.
- **Remove confirmation:** the structure's resale release, the same-year charge, and the disease history left for the next planting.
- **Primary flow:** peach card -> early thin banner -> thin to 60% -> see the load settle and the grade estimate rise -> year-3 harvest -> lot -> sell or dispose -> next year's strip explains the lighter crop.

## Data and server needs

- Flatten `perennialBlockView` (`perennial-blocks.ts:1528-1603`) into `TurnContext` scalars so age, years to bearing, load, health, stamps and next tool reach the desk (`observability.ts:577-589`).
- Expose the thin window, days late and next open day from `perennialBlockAlerts` / `careWindowData` (`perennial-blocks.ts:109-134, 1649-1786`) as structured fields, not prose in a global list.
- Publish the harvest-factor components (prune penalty, overload term, biennial term, clamp) as labelled advisory values from `perennialBlockFactor` (`perennial-blocks.ts:1470-1519`).
- Carry `FRUIT_INSTANT_SALE_BASIS` into the lot card so the no-cold-chain fact is engine-sourced (`perennial-blocks.ts:304-313`).
- Surface the `PERENNIAL-<fieldId>` structure record and the lien state on the block (`perennial-blocks.ts:481-488, 1192-1195`).
- Keep grade, lien, salvage and NAV engine-owned; the UI reconciles the ticket and never recomputes them.

## Accessibility

- Keyboard path: Perennials tab -> peach block -> Thin / Prune -> Review -> confirm; the countdown is announced politely once per phase, not every tick.
- The thin countdown is a number and a phrase ("open day 90, closes day 150"); load, pounds, dollars and hours are `tabular-nums` with units.
- Overdue, juvenile and frost states are icon plus words, never colour alone; the frost banner does not flash.
- Reduced motion: the structure chart and load bar are static; sound is opt-in.

## Player mental model and learnability

- **Prerequisites:** thinning trades fruit count for size, young blocks do not bear, and a lien can stop a sale.
- **Likely misconception:** "more peaches on the tree means more money." The card must show that load above 60% lowers the harvest factor.
- **First success:** thinning to target inside the early window and watching the load settle at 60%.
- **Teaching order:** establish -> prune -> early thin -> load -> bearing year -> harvest -> lot -> lien.
- **Safe practice:** the practice block; care is previewed and the horizon note stays visible.

## Usability risks

- **The early thin is missed because it looks like the others** - prevention: its own banner and countdown mark it as earliest; recovery: a late thin with the penalty named.
- **Load is read as yield** - prevention: "target 60%" plus the overload direction; recovery: the thin moves the bar and the grade estimate together.
- **The player expects a cooler for peaches** - prevention: the fruit-lot card states that no cold-chain storage exists; recovery: sell promptly or dispose once.
- **Trust risk: a liened or refused lot is expected to pay** - prevention: the gate shows the lien and the buyer minimum; recovery: clear it or dispose once with the cost shown.

## Emotional experience and pacing

- **Before:** the warmth of a fruit orchard and a careful plan.
- **During:** hands-on, protective work in the thinning rows.
- **After:** satisfaction at a well-spaced crop; a wince at a missed window.
- **Peak and ending:** the first bearing harvest is the peak; the block sale or removal is the ending. Remove the feeling that the short window was unfair.

## Juice and feedback moments

- **Blossom opens** (level 2): the block blooms and the frost risk appears; reduced motion: static bloom; sound: none.
- **Thin completes** (level 1): the load bar settles toward 60% and the overdue chip clears; reduced motion: final bar; sound: none.
- **First peach harvest** (level 3): the fruit lot opens with its grade and the thin-to-target decision is vindicated; reduced motion: static lot; sound: a warm low chime, opt-in.

## Open questions

- Should the lack of a peach cold chain be a stated gap or a designed constraint?
- How early should the thin warning start before day 90?
- Does 60% need a visual of fruit spacing to be intuitive?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The three-year bearing wait and run horizon are stated before establishment.
- [ ] The early thin window is flagged and reachable before it closes.
- [ ] A skipped prune or an overload visibly lowers the harvest factor.
- [ ] A refused or liened lot cannot be sold, and disposal posts once.
- [ ] Stamps, yield history and structure value survive the year boundary.

## Core dependencies (out of scope)

- Block growth, biennial, age and quality factors are engine calibration; the UI displays them.
- Owner-hour capacity, care windows and the bearing gate are engine truth.
- Buyer grades, liens and structure salvage are engine truth; no peach cold chain exists to design around.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-01-consequence-chains.md`.
- **Delivered since the report** (wave run, per the area plan): work-window strip with wrap-around, alert ranking/dedupe/critical floor, HUD deadline pin, herd care-due card.
- **Still open:**
  - The peach thin window 90-150 is the earliest on the farm and the profile's whole teaching point (`perennial-blocks.ts:152-153, 583-585`), but the desk has no early-window banner, countdown or distinct chip: the window alerts panel derives from record keys (`perennial-plan.ts:394-428`) and the generic Alerts tab shows a flat list (`journal-panel.tsx:346-362`).
  - Crop load is the lightest target of any block (60%, `perennial-blocks.ts:156`) and the profitable move is removing fruit, but the load line is a static number with a cap (`perennial-plan.ts:204-232`); there is no "more fruit is less money" explanation, no fruit-spacing visual, and no before/after grade estimate on the thin button.
  - The three-year wait and horizon note are missing: `perennialBlockView.yearsToBearing` and `bearsWithinHorizon` (`perennial-blocks.ts:1528-1603`) are published in the field observation (`observability.ts:577-589`) but the desk cannot read the nested object (`record-context.ts:37-64`), and the "Not bearing yet" panel depends on a record field the raw block does not carry (`perennial-desk.tsx:502-526`).
  - No cold chain exists for peaches - the fruit lot settles as an instant sale (`perennial-blocks.ts:304-313, 1236-1243`) - but no card says so; a player reasonably expects to store fruit, and only finds out at the lot card.
  - The wrap prune window 350-60 is not drawable and `lastPruneDay` can be misread as a future window by `windowAlerts` (`perennial-plan.ts:403-421`).
  - The 0.12 biennial dip, ×0.85 and overload terms are engine-side (`perennial-blocks.ts:1487-1509`) and never attributed; the vintage table cannot separate real from advisory or skipped records (`perennial-plan.ts:337-363`).
  - Structure condition, resale, lien state and refusal risk are not on the block or lot card; the outcomes arrive after submit as `OutcomeBanner` text (`outcome-banner.tsx:179-238`).
  - Training system and establishment comparison are Manual-only (`perennial-blocks.ts:141-236`), with no Guided entry (`action-catalog.ts:42-949`), and owner hours are charged silently (`perennial-blocks.ts:31-87`).
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
