# Perennial orchard / vineyard farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/17-perennial-orchard-vineyard-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The current Perennial desk already reads block records with `yearsToBearing`, a bearing/ready flag, prune/thin/harvest actions, care-window spans, a "Ready to harvest: N" badge and a calendar list, and it is unusually honest about a juvenile block: "first fruit in year 4 or later; this run may end before it" (`src/_astro/src/components/game/perennial-desk.tsx:91-129`, `:238-262`, `:545-632`, `:644-649`). The wire publishes perennial payback alerts explicitly as advisory and never settlement input (`src/_elysia/app/src/protocol.ts:3230-3231`), and lien state is visible with "a sale is blocked while the lien is held" (`src/_astro/src/components/game/integrity-desk.tsx:651-683`). What is absent is the long-bet *decision*: no typed profile comparison table with years-to-bearing and establishment cost, no establishment preview with the payback-beyond-season warning and cash before → after, no recorded-yield versus harvested-lot separation, no sale ticket that shows the settled price when a caller price is rejected, no exit/salvage card and no season view separating cash from both NAV bases.

## What the prompt asks for

- Read before you buy: compare perennial profiles by years to bearing, establishment cost, training system and care windows, with a payback-beyond-season warning.
- Establish a block: commit capital on an eligible field, see NAV created and accept that annual planting is excluded there.
- Keep the care rhythm: prune and thin once a year inside windows that cross the year boundary, without duplicate charges.
- Know the difference between history and harvest: a recorded yield score is a note, a harvested lot is inventory.
- Monetize honestly: harvest a bearing block, grade the lot and sell with the lien gate and settled price in view.
- Exit cleanly: remove a block, release the field, post salvage and leave no residual NAV.
- Reconcile the bet: costs against sale/salvage and cash against both NAV bases at day 365 - including when the block cannot bear this season.
- An Orchard card on the farmstead map and a Block screen with Profile, Care, Yield, Sell, Exit and Season tabs, plus an orchard calendar, suggestion cards and journal/inbox results.
- Pickers showing what the farm already has with deciding context beside the name; a bounded 0–1 yield score with "% of potential", crop-load bounds and sale quantity bounded by lot pounds with ¢/lb unit.
- Establish/prune/harvest/sell dialogs ending in receipts with block id, capital line, care stamp, lot with grade or cash.
- Warnings for overdue prune/thin, closing window, juvenile block, lien, rejected price and payback beyond the season; recorded yield visibly separate from harvested lots; NAV labelled, never cash.
- 360 px single-column tabs with a calendar list view, 44 px targets, axe-clean, 8th-grade copy and unit-labelled bounded numbers.

## Current UX support

Legend: yes = a dedicated, complete surface exists; partial = the capability exists only through generic block records, chips or a fragment; no = nothing in the dashboard.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Profile comparison (years to bearing, cost, training) | no | partial | no | No profile table; blocks are parsed from records (`src/_astro/src/components/game/perennial-desk.tsx:91-129`) |
| Payback-beyond-season warning | partial | no | no | Advisory payback alerts on the wire (`src/_elysia/app/src/protocol.ts:3230-3231`); "this run may end before it" copy (`src/_astro/src/components/game/perennial-desk.tsx:632`) |
| Years-to-bearing / juvenile flag | yes | no | no | `yearsToBearing` parsed and bearing chip derived (`src/_astro/src/components/game/perennial-desk.tsx:91-103`, `:545-551`) |
| Annual prune / thin actions | yes | partial | no | Prune and thin actions resolved per block (`src/_astro/src/components/game/perennial-desk.tsx:554-558`, `:625-626`) |
| Care window calendar with year boundary | partial | no | no | Window spans parsed with `daySpan` and a calendar list (`src/_astro/src/components/game/perennial-desk.tsx:143`, `:644-649`) |
| "Ready to harvest: N" badge | yes | no | no | Badge on the desk (`src/_astro/src/components/game/perennial-desk.tsx:262`) |
| Harvest gate for juvenile block | partial | no | no | Disabled harvest with "Not bearing yet - first fruit in year 4 or later" (`src/_astro/src/components/game/perennial-desk.tsx:628-632`) |
| Recorded yield vs harvested lots | no | no | no | A yield column exists (`:434`) but no advisory-vs-inventory split |
| Fruit lot with grade | yes | no | no | Lot grade badge (`src/_astro/src/components/game/perennial-desk.tsx:503-504`) |
| Lien gate on sale | partial | partial | no | Lien held/released and "a sale is blocked while the lien is held" (`src/_astro/src/components/game/integrity-desk.tsx:651-683`; `src/_astro/src/components/game/processing-desk.tsx:220-277`) |
| Settled price when caller price rejected | no | no | no | Grain wizard defers grade/fees to settlement (`src/_astro/src/components/game/grain-sale-wizard.tsx:161`) |
| Exit / salvage / field release | no | partial | no | No exit card; generic action confirmation only (`src/_astro/src/components/game/action-dialog.tsx:832-846`) |
| Season view: cash vs both NAV bases | no | no | no | Generic finance strip with "~ = estimate · plain = settled" (`src/_astro/src/components/game/finance-desk.tsx:1670`) |
| Empty / honest states | yes | no | no | "No prune, thin or harvest windows ahead." / "No bloom or harvest windows yet." (`src/_astro/src/components/game/perennial-desk.tsx:454`, `:644`) |

## Gaps

- No typed perennial profile projection; `CropDeskView` carries only advisory payback alerts (`src/_elysia/app/src/protocol.ts:3224-3232`), so years-to-bearing, establishment cost, training system and care windows cannot be compared in a table.
- No establishment preview with payback-beyond-season chip, capital line, NAV created and cash before → after; the current "first fruit in year 4 or later" copy appears only after a block exists (`src/_astro/src/components/game/perennial-desk.tsx:632`).
- Block records are the source of truth for bearing state (`src/_astro/src/components/game/perennial-desk.tsx:91-129`); no typed block slice guarantees a care stamp or annual guard.
- Recorded yield is a single column (`src/_astro/src/components/game/perennial-desk.tsx:434`), not a separate "advisory history" panel beside harvested lots, so the history/inventory misconception is not corrected.
- No sale ticket with grade, settled price, lien state and net; the lien state is visible elsewhere but not tied to the orchard sale (`src/_astro/src/components/game/integrity-desk.tsx:651-683`).
- No exit/salvage card releasing the field and clearing residual NAV.
- No season reconciliation separating cash from both NAV bases or explaining a block whose bearing age exceeded the horizon.
- Raw ids appear on lot/block rows (`src/_astro/src/components/game/perennial-desk.tsx:503-510`) and across generic record panels.
- No "no yield recorded" rule; an unrecorded year could be read as zero.

## Proposed UX

- Add an **Orchard card** on the farmstead map and a **Block screen** with Profile, Care, Yield, Sell, Exit and Season tabs using `workspace-tabs.tsx`; keep the existing Perennial desk as the body of Care/Yield.
- **Profile tab**: a comparison table with one row per crop - years to bearing, establishment cost, training factor and care windows - and a payback chip saying "beyond this season" when the engine publishes that alert (`src/_elysia/app/src/protocol.ts:3230-3231`). Field/block/crop pickers show acres and bearing year beside the name.
- **Establishment**: field picker of eligible fields, capital and structure cost, NAV created and the payback warning above Confirm, with cash before → after. A receipt shows the block label, capital line and NAV, and the field is marked as excluded from annual planting.
- **Care**: keep the once-per-year prune/thin actions and calendar, add care stamps and a disabled action with "Already pruned this year - next window opens day X". Work orders show crew and skipped work in the crew panel.
- **Yield**: split recorded history (advisory, clearly styled, "no yield recorded" for blank years) from harvested fruit lots (inventory with grade and weight). A juvenile block cannot be harvested and states the bearing year (`src/_astro/src/components/game/perennial-desk.tsx:628-632`).
- **Sell**: a lot passport with grade, settled price, lien chip and net. A caller price the engine rejects shows the settled grade price with the reason, not a dead button.
- **Exit**: preview salvage estimate, field release, structure removal and the NAV that disappears; a receipt closes the card and leaves no residual NAV.
- **Season tab**: establishment + care - sale + salvage, cash and both NAV bases side by side, with a plain note for a block that could not bear this season.
- **Suggestions/inbox**: "The prune window closes in 5 days" and overdue care via the suggestions panel; work orders, Records and the shared action dialog carry the rest.
- No new desk beyond the Block screen; the calendar list, Records, suggestions, work orders, plan queue, inbox and action dialog are reused.

## Data and server needs

- Add a typed `PerennialProfileView` and `PerennialBlockView` to `DeskViews` (`src/_elysia/app/src/protocol.ts:2735-2839`): years to bearing, establishment cost, training factor, care windows, crop load, bearing flag, care stamps, yield history and NAV with basis.
- Publish a payback-beyond-season flag with the reason, derived from the existing advisory alert (`src/_elysia/app/src/protocol.ts:3230-3231`); keep it an estimate, never settlement input.
- Publish an establishment result with block label, capital line, NAV and field occupancy; publish an exit result with salvage, released field and cleared NAV.
- Publish recorded yield distinctly from harvested lots, with an explicit "no yield recorded" state for blank years.
- Publish a sale ticket with grade, settled price (including a rejected-caller-price reason), lien state and net.
- Publish both NAV bases for the season reconciliation; the UI never recomputes them.
- Redaction: block and lot ids stay internal; pickers show human names with acres and bearing year.

## Accessibility

- Full keyboard path: map → Orchard card → tabs → block → dialog → confirm, with focus trapped and restored (`src/_astro/src/components/game/action-dialog.tsx:264`, `:313-315`).
- No colour-only state: juvenile, bearing, pruned, thinned, lien and overdue carry icon and word; the existing badge tones are supplemental.
- Units always: years, lb, ¢/lb, $/acre and % with tabular figures for money; the orchard calendar has a list view and table toggle.
- Reduced motion removes block and lot animations; settled values remain (`src/_astro/src/styles/global.css:216-217`).
- 8th-grade copy for bearing age, training system, crop load and NAV via the glossary.
- At 360 px the Block tabs stay one column and the calendar reads as dated rows with no horizontal overflow; tab and dialog controls are 44 px targets and each tab is axe-clean, with juvenile/bearing/lien states' accessible names matching visible words.

## Player mental model and learnability

- **Prerequisites:** perennials take years to bear; care happens in windows; a block occupies a field; NAV is not cash.
- **Likely misconception:** "plant it and harvest this year." The profile and confirm dialog must both state years to bearing and the block card must repeat it while juvenile.
- **First success:** establishing a block and seeing it on the calendar with its next care window.
- **Teaching order:** profiles → establishment → care windows → yield versus harvest → selling → exit.
- **Safe practice:** practice mode; exit previews salvage; establishment confirmed with the payback warning on screen.

## Usability risks

- **A block is bought that cannot fruit this season** - prevention: payback-beyond-season chip and explicit "first harvest: year 4" in confirm; recovery: exit with salvage or keep for NAV and read the season note (`src/_astro/src/components/game/perennial-desk.tsx:632`).
- **Advisory yield history is read as inventory** - prevention: separate panels with different styling; recovery: the lot passport.
- **A care window is missed** - prevention: calendar plus inbox alert; recovery: the block card names the next open year and quality consequence (`src/_astro/src/components/game/perennial-desk.tsx:454`, `:644`).
- **Trust risk - NAV is read as money in hand** - prevention: every NAV figure carries its basis label; recovery: the season view separates cash from NAV (`src/_astro/src/components/game/finance-desk.tsx:1670`).
- **Harvest is disabled with an invisible reason** - prevention: a greyed button says "Juvenile - first harvest year 4"; recovery: the block card names the bearing year.
- **A missing yield history is read as zero yield** - prevention: "no yield recorded" in the history chart; recovery: the harvested lots list is the separate truth.

## Emotional experience and pacing

- **Before:** patience and ambition - the orchard as a long promise.
- **During:** a stewardship rhythm, with calendar tension as windows open and close.
- **After:** satisfaction at the first fruit; acceptance when the block is a longer bet than the season.
- **Peak and ending:** the first harvested lot is the peak; the season reconciliation is the ending. Remove the feeling of a dead end with no explanation - a juvenile block should feel like a known wait, not a bug.

## Juice and feedback moments

- **Block established** (level 2): rows appear on the orchard map and the block card slides in; reduced motion: static map; sound: a soft planting press, opt-in.
- **Care stamp** (level 1): the annual stamp marks the block card; reduced motion: static stamp; sound: none.
- **First fruit lot** (level 3): the lot appears with grade and the block card glows once; reduced motion: static lot; sound: a warm chime, opt-in.
- **Season reconciliation** (level 2): cash and both NAV bases align in one table; reduced motion: final numbers; sound: none.
- Decision surfaces stay at level 1; a juvenile block gets no celebration, only a clear wait.

## Open questions

- Should a juvenile block's NAV growth be shown each year so a long bet feels alive?
- Is the calendar or the block card the better place to teach wrap-around windows?
- In a campaign, should a block carry across seasons, or is every run exactly one year?
- Can the engine publish perennial profiles and NAV bases, or will those cells stay "not published"?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Every profile shows years to bearing, cost, training factor and a payback-vs-season warning before establishment.
- [ ] Establishing a block changes NAV and blocks annual planting on that field.
- [ ] Prune and thin are once-per-year and window-gated, with an overdue alert.
- [ ] Recorded yield history is visibly separate from harvested lots.
- [ ] A juvenile block cannot be harvested and states when it will bear.
- [ ] Selling enforces the lien gate and shows the settled price when a caller price is rejected.
- [ ] Removing a block releases the field, posts salvage and leaves no residual NAV; the season view separates cash from both NAV bases.
- [ ] No raw tool name, JSON or block/lot id appears on a player surface; pickers show human names with acres and bearing year.
- [ ] Yield score, crop load and sale quantity are bounded, unit-labelled and defaulted; measured and estimated figures are distinguished.
- [ ] The establish and sell dialogs show current state next to the choice and the full deal before commitment, ending in an in-dialog receipt.
- [ ] The Block screen is axe-clean at 360 px; a test names a juvenile block refusing harvest and the lien gate blocking a sale with its release path.

## Core dependencies (out of scope)

- Bearing ages, training factors, quality effects and care windows are engine and catalog truth.
- Block NAV, salvage accounting and field occupancy are engine authority.
- Lien release is engine-owned.
- Bearing ages can exceed the 365-day horizon; the UI must disclose that rather than imply a harvest.
- Any value the engine does not publish keeps an honest "not published" state instead of a UI estimate.
