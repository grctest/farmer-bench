# Flower enterprise budget - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/finance-08-flower-enterprise-budget.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the Florist bench already prints an engine-owned budget with revenue, cost, margin, labour, cooler, packing and cull loss, per-crop rows with a provenance cost stack, demand headroom, a grade-mix bar, cull rows and a sale gate; but it hides when the enterprise is empty, has no week/season split, no margin bridge, no demand meter, no cut preview, no weekly report and no asset/NAV panel, and none of the flower tools appear as guided actions.

## What the prompt asks for

- Teach gross revenue versus net margin, one bunch at a time.
- Make every cost of a cut visible: seed and plugs, fertility, cutter hire, per-cut labour, cooler nights, grading and packing, packaging and cull.
- Respect demand: the florist buys only so many bunches, and unsold bunches still cost money.
- Show what the enterprise owns - the cooler, the grading line - and how those assets count in NAV.
- Reward stewardship: better grades, less cull, smarter cutting and cooler discipline.
- Guided Farm: a `Flower enterprise` card with `This week`, `Season to date` and `Per crop` tabs, plus `Plan a cut`, `Harvest flowers`, `Grade and pack` and `Sell bunches` chore group, a Journal line and a weekly Inbox report.
- Manual: flower actions with crop, field, grade and bunch-count pickers, plus a read-only `Enterprise` view linked to each ledger line.
- AI cockpit: an enterprise analyst panel with per-cut revenue, costs, cull share, demand headroom, net margin and a replay of the model's decisions.
- Accessibility: grade as letter + name + pattern, a table alternative for the bridge, exact bar values, a keyboard path, units, reduced motion, 360 px stacking and axe-clean surfaces.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Enterprise budget with margin and cost stack | partial | yes | no | `FloristBench` header and budget (`florist-bench.tsx:150-217`); `FlowerEnterpriseView` (`protocol.ts:3123-3146`); engine provenance (`flower-enterprise.ts:860-924`) |
| This week / season to date / per crop tabs | no | no | no | One year-to-date block (`florist-bench.tsx:180-196`); per-crop rows are prose paragraphs (`:197-212`), not tabs |
| Margin bridge with `Why?` per bar | no | no | no | Only flat cost lines (`florist-bench.tsx:186-193`); no bridge or step-down visual |
| Demand meter with cap, amber/red and unsold cost | partial | partial | no | Text `settled N of M bunch cap · headroom` (`florist-bench.tsx:194-196`); the engine refuses above headroom and culls unsold supply (`diversification.ts:600-640`); no meter |
| Grade board with A/B/C/cull names and prices | partial | partial | no | Grade-mix bar with counts (`florist-bench.tsx:76-90,161-178`); shelf by grade (`:449-480`); per-grade price is explicitly unpublished (`:493-499`); grade ladder table (`:493-530`) |
| Cull shown as its own loss, never grade A | yes | yes | no | Cull rows and actions (`florist-bench.tsx:319-380`); cull tray (`flower-cull-tray.ts:1-156`); buyer rule text (`:532-535`) |
| Bunch flow strip (cut -> graded -> cooled -> packed -> sold) | no | no | no | Nothing tracks the chain per lot; only grade and vase life are on the lot row (`florist-bench.tsx:240-300`) |
| Cooler and grading assets with `Counts in NAV` | no | no | no | Cooler records and temperatures are read (`florist-bench.tsx:101-140`), but NAV lives in the finance desk (`finance-plan.ts:441-479`); no asset panel in the enterprise |
| Plan a cut with labour and cooler preview | no | no | no | No cut tool is in the catalog; labour postings are read after the fact (`flower-enterprise.ts:826-855`) |
| Sell bunches with demand-capped ticket | partial | yes | no | `settle_florist_demand` (`diversification.ts:600-640`); no action-catalog entry, so the Guided Farm cannot reach it; no ticket UI |
| Weekly enterprise report in the Inbox | no | no | no | No report generator exists; the budget is read-only on demand |
| AI enterprise analyst and replay | no | no | partial | Trace has no flower domain mapping (`decision-trace.ts:1-99`); transcript lists tool names only (`RunDetail.tsx:655-680`) |
| Empty state | no | no | no | The component returns `null` when there are no lots and no active enterprise (`florist-bench.tsx:72`) |

Legend: yes = the mode exposes the task end to end; partial = data or a generic form exists but the decision-critical piece is missing; no = absent from that mode.

## Gaps

- **The enterprise is buried and conditional.** `FloristBench` renders only inside the Processing desk (`processing-desk.tsx:818`) and disappears entirely when there are no flower lots or crop rows (`florist-bench.tsx:72`); there is no Money desk card and no teaching empty state.
- **No weekly framing.** The budget is year-to-date only (`florist-bench.tsx:180-212`); the prompt's week tab, weekly report and margin bridge have no data window.
- **No margin bridge.** Costs are one muted line (`:186-193`), so "revenue is not profit" is asserted, not shown.
- **No demand meter and no pre-cut warning.** Headroom is text (`:194-196`); nothing turns amber before a cut, and the unsold-cost warning appears only as engine behaviour after settlement (`diversification.ts:600-640`).
- **No cut planning.** There is no action to plan stems, crew or cooler space, so the labour and cooler costs can only be read after they post.
- **No per-grade price or grade meaning.** The ladder table publishes haircuts (`florist-bench.tsx:493-530`) but the per-grade settled price is named as not projected (`:493-499`), and clicking a grade explains nothing.
- **No assets/NAV panel.** The cooler is a temperature reading and a record, not an enterprise asset with a `Counts in NAV` label; the NAV bucket lives elsewhere (`finance-plan.ts:441-479`).
- **No flower actions in the catalog.** `get_flower_enterprise_budget` and `settle_florist_demand` exist as tools (`diversification.ts:563-640`) but not as `GameActionView` entries, so the Guided Farm has no `Sell bunches` chore.
- **No weekly Inbox report.** Nothing writes the three `What helped` / `What hurt` bullets.
- **No AI enterprise panel.** The trace cannot even name a flower call, since the tools fall to `other` (`decision-trace.ts:1-99`).

## Proposed UX

- **Money desk > Flower enterprise card:** a compact header (`margin this week`, `season to date`, `bunches sold`, `cull share`) with three tabs. `This week` shows the margin bridge; `Season to date` shows the year budget; `Per crop` is a small table of bunch mix, margin per bunch and per acre.
- **Margin bridge:** revenue at the top, one step per cost (seed/plugs, fertility, cutter hire, per-cut labour, cooler, grading/packing/packaging, cull), net at the bottom; each bar carries an amount, a percent of revenue and a `Why?` drawer that names the ledger line.
- **Demand meter:** `Florist demand left this week: 80 bunches`, amber near the cap, red at it, with the note "unsold bunches still cost cooling and may be culled".
- **Cut planner:** stem count bounded by standing stems and defaulted to what demand and cooler space can absorb, a crew picker, and a preview with expected yield (as an estimate), labour hours, cooler space after and estimated net at three price points.
- **Grade board:** A/B/C/cull chips with letter, name, pattern, count and price (or `not published`); clicking a grade explains what makes it and where it can sell.
- **Sale ticket:** gross, demand cap applied, packaging, grade discount and net, with the cash or receivable line linked.
- **Assets panel:** cooler and grading line with value, condition and a `Counts in NAV` label shown once, plus a reconcile note.
- **Weekly report:** a printable card with a short summary and three `What helped` / three `What hurt` bullets, delivered to the Inbox.
- **Empty state:** "No flower enterprise yet. Flowers sell by the bunch, need cooling and grading, and have their own costs. Start a flower enterprise."

## Data and server needs

- A weekly budget window beside the year-to-date one; the engine currently aggregates by year (`flower-enterprise.ts:792-924`).
- A per-grade settled price and grade definition, or an explicit `not published` per grade carried from the catalog (the UI already refuses to guess, `florist-bench.tsx:493-499`).
- An asset/NAV projection for the cooler and grading line with one `Counts in NAV` flag, so the enterprise and the finance desk cannot double count (`finance-plan.ts:441-479`).
- A cut-plan preview route returning expected yield, labour hours, cooler space and net at three prices before the work order confirms.
- Flower actions in the action catalog (`settle_florist_demand`, cut, pack) so the Guided Farm chore group exists (`diversification.ts:563-640`).
- A weekly report generator with the helped/hurt bullets derived from the budget deltas, not invented text.
- A decision-trace domain mapping for flower tools (`decision-trace.ts:1-99`).

## Accessibility

- Grade identity uses a letter, a name and a pattern, never colour alone; the mix bar has a text equivalent.
- The margin bridge has a table alternative with the same numbers; bars include exact values in text.
- Keyboard path tab -> card -> action -> preview -> confirm; focus returns to the card.
- Numbers use currency, units and separators; `per bunch` and `per acre` are always labelled.
- Reduced motion removes bar animation but keeps the final values.
- At 360 px the tabs, cost stack and bridge stack in one column with 44 px targets and no horizontal overflow.

## Player mental model and learnability

- **Prerequisites:** the student knows flowers sell by the bunch and that a business has revenue and costs.
- **Likely misconception:** revenue is profit; the bridge must step from revenue to net with cull as its own loss.
- **First success:** sell one bunch, read the ticket, then find the same number in the bridge.
- **Teaching order:** the ticket, the cost stack, the demand meter, grade and cull, the bridge, then cooler and NAV.
- **Safe practice:** a small flower block with a local florist demand cap high enough for the first sale.

## Usability risks

- **Cutting past demand** - prevention: the demand meter shows headroom before the cut and turns amber near the cap; recovery: `Hold in cooler` with its cost or `Cut fewer next time`.
- **Reading cull as grade-A revenue** - prevention: the grade board gives cull its own row and a zero price; recovery: the cull tip explains the outlet.
- **Leaving bunches warm** - prevention: the cooler band shows on the schedule; recovery: the warm-storage line names the lost grade and the cooler action.
- **Double-counting the cooler in NAV** - prevention: the assets panel labels `Counts in NAV` once; recovery: the reconcile note explains the line.
- **A disabled `Sell bunches` with no reason** - prevention: the button names the block (no buyer demand, pledged lot, warm storage); recovery: each link goes to hold, release or the cooler action.
- **A missing price read as $0 revenue** - prevention: an unpublished grade price says `not published` and the bunch stays unsold; recovery: the ticket explains the held line.

## Emotional experience and pacing

- **Before:** entrepreneurial curiosity.
- **During:** busy coordination - cut, grade, cool, sell.
- **After:** the "oh, that's why grade C loses money" insight.
- **Peak and ending:** the margin bridge is the peak; the weekly report is the ending.

## Juice and feedback moments

- **Sale ticket** (level 2): grade prices and the net line settle into the card; reduced motion: instant ticket; sound: register, opt-in.
- **Grade board update** (level 2): A, B, C and cull counts shift with names and patterns; reduced motion: instant counts; sound: none.
- **Margin bridge** (level 1): each cost bar steps from revenue to net; reduced motion: same; sound: none.
- **Demand cap** (level 1): the meter turns amber with the unsold-cost note; reduced motion: same; sound: none.

## Open questions

- Is one bunch enough to teach gross versus net, or does it need a whole cut?
- Which grade mix makes the cull lesson land without feeling unfair?
- Does the demand meter read as a market force or as an arbitrary cap?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A student can explain the difference between gross bunch revenue and net margin.
- [ ] Every cost in the stack is traceable to a ledger line or a lost-revenue explanation.
- [ ] Demand headroom is visible before the player commits to a cut.
- [ ] Cull is never counted as first-grade revenue and unsold bunches still show their cost.
- [ ] The cooler and grading assets count once in NAV.
- [ ] The AI cockpit can replay the model's cut-to-sale choices and the resulting margin bridge.
- [ ] No raw tool name, JSON or lot id appears on the enterprise card, ticket or report; grades read A/B/C/cull as words.
- [ ] A test names the cull-not-grade-A rule and the demand-cap fallback.

## Core dependencies (out of scope)

- Per-bunch pricing, grade discounts, demand capacity and cull rules are engine and catalog owned.
- A flower enterprise economic view with per-cut revenue, cost stack and provenance is needed; the UI cannot assemble a trustworthy margin from raw tool output alone.
- Per-cut labour, cutter hire, cooler nights and packing costs must reach the enterprise ledger as real postings.
- The demand cap and unsold-lot fallback must be an engine rule, not a UI guess.
- Cooler and grading assets need a NAV treatment the UI can read and reconcile.
