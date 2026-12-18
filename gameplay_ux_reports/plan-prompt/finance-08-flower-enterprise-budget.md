# Flower enterprise budget - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/finance-08-flower-enterprise-budget.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported, and close to crossing the convenient chasm.** The server publishes a rich flower-enterprise slice — revenue, labour, cooler, packing, cull loss, total cost, margin, cull share, demand cap, settled and headroom bunches, per-crop rows with a bounded cost stack, and an optional grade ladder with haircuts (`protocol.ts:3598-3619`, `observation.ts:4105-4144`). Both a thin "Flower enterprise" panel in Money (`finance-desk.tsx:1386-1430`) and a dedicated `FloristBench` render these numbers, including grade mix with A/B/C/cull names, a cull rule, and explicit `NotPublished` cards for the price ladder and value-added margins (`florist-bench.tsx:137-215`, `:489-535`). What is missing is the lesson itself: no margin bridge from revenue down to net, no per-bunch or per-acre margin, no "This week / Season to date / Per crop" tabs, no cut planner with demand headroom and cooler space before commitment, and no weekly enterprise report. Raw crop ids and enabling-tool names still reach the player surface.

## What the prompt asks for

- Teach gross revenue versus net margin, one bunch at a time.
- Make every cost visible: seed/plugs, fertility, cutter hire, per-cut labour, cooler nights, grading/packing, packaging, cull.
- Respect demand: the florist buys only so many bunches and unsold bunches still cost money.
- Show the cooler and grading line as assets counted in NAV.
- Reward stewardship: better grades, less cull, smarter cutting and cooler discipline improve the bottom line.
- Guided Farm: Flower enterprise card with three tabs, chore group, Journal margin changes and a weekly Inbox report.
- Manual: More tools → Crops/Markets, read-only Enterprise view linked to ledger lines.
- AI cockpit: Enterprise analyst panel with per-cut revenue, costs, cull share, demand headroom, net margin and a replay.
- Stem count bounded by standing stems, grade mix percentages summing to 100, named pickers, in-dialog receipts and deal visible before commitment.

## Current UX support

Legend: yes = end to end; partial = data or generic form present but the player step is incomplete; no = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Enterprise totals: revenue, cost, margin | yes | yes | no | Money panel and Florist bench budget lines (`finance-desk.tsx:1390-1427`, `florist-bench.tsx:177-194`) |
| Per-crop rows with margin and cuts | yes | yes | no | Money panel byCrop and Florist bench byCrop (`finance-desk.tsx:1420-1427`, `florist-bench.tsx:195-209`) |
| Cost stack (labour, cooler, packing, cull loss) | partial | partial | no | Named lines in the bench (`florist-bench.tsx:185-190`), bounded costStack in `byCrop` (`:203-207`) |
| Demand cap, settled, headroom | yes | yes | no | "settled N of M bunch cap · H headroom" (`florist-bench.tsx:191-194`) |
| Grade mix A/B/C/cull with names | yes | yes | no | `GRADE_WORD`, grade mix bar and counts (`florist-bench.tsx:27-46`, `:160-176`) |
| Grade ladder and haircuts | yes | yes | no | Table with caption and `NotPublished` price ladder (`florist-bench.tsx:489-525`) |
| Cull rule ("cull never sells as premium") | yes | yes | no | Plain-language rule + `flowerSaleGate` (`florist-bench.tsx:527-531`, `flower-plan.ts:28-102`) |
| Sale gate on a flower lot | yes | yes | no | `SaleGateBanner` on the bench (`florist-bench.tsx:304`, `sale-gate-banner.tsx:48-141`) |
| Unpublished margins are not invented | yes | yes | no | `NotPublished` for price ladder and bouquet margins (`florist-bench.tsx:491-494`, `:532-535`) |
| Margin bridge visual | no | no | no | No bridge symbol; totals appear as text lines only |
| Per-bunch / per-acre margin | no | no | no | No such figure in the slice (`protocol.ts:3598-3619`) |
| Three tabs / weekly report | no | no | no | No tabbed enterprise card and no report in the Inbox |
| Cut planner with demand headroom + cooler space preview | no | partial | no | No planner; "Settle florist demand" is a curated action (`action-catalog.ts:1326-1332`) |
| Cooler / grading assets counted once in NAV | no | no | no | NAV table is generic (`finance-desk.tsx:1432-1469`); no flower asset label |
| AI replay of cut-to-sale margin | no | no | partial | `settle_florist_demand` → generic `market` (`decision-trace.ts:79`) |
| No raw crop id or tool name on player surfaces | no | no | no | `row.cropId` and raw `enablingTools.join(' · ')` (`florist-bench.tsx:200`, `:210-213`) |

## Gaps

- **The lesson is not drawn.** The prompt's "oh, that's why grade C loses money" moment needs a bridge from revenue down through each cost to net. `florist-bench.tsx:180-190` prints revenue/cost/margin and a comma list of costs as text; there is no bridge, no `% of revenue` per bar and no `Why?` per step.
- **No per-bunch or per-acre margin.** `FlowerEnterpriseView` has no such fields (`protocol.ts:3598-3619`), so the prompt's core unit economics cannot be shown without a projection change.
- **No tabs or weekly report.** The Money panel (`finance-desk.tsx:1386-1430`) is a single summary, and there is no "This week / Season to date / Per crop" card or weekly enterprise report in the Inbox.
- **No cut planner.** `settle_florist_demand` is curated (`action-catalog.ts:1326-1332`) but there is no preview of expected stems, grade mix, labour hours, cooler space after and estimated net at three price points. `costLine` honestly says "1 round · priced in preview" (`action-intents.ts:104-116`), but that preview has no flower-specific numbers.
- **NAV treatment is invisible.** The NAV table is generic (`finance-desk.tsx:1432-1469`); there is no `Counts in NAV` label for a cooler or grading line and no reconcile note.
- **Raw names leak.** `row.cropId` is printed verbatim (`florist-bench.tsx:200`) and `enterprise.enablingTools.join(' · ')` prints tool names as "Next:" (`:210-213`), despite `toolLabel` being available (`tool-labels.ts:66-68`).
- **Cull grading is enforced but not taught as a cost.** `flowerSaleGate` refuses cull at the premium outlet (`flower-plan.ts:77-84`) and the bench states the rule (`florist-bench.tsx:527-531`), but cull loss is only a money line, not a traceable lost-revenue explanation.
- **No AI enterprise panel.** `settle_florist_demand` maps to generic `market` (`decision-trace.ts:79`).

## Proposed UX

- **Flower enterprise card (extend the Money desk, no new desk):** three tabs — `This week`, `Season to date`, `Per crop` — using the existing revenue/cost/margin and byCrop rows (`finance-desk.tsx:1386-1430`). Header shows net margin this week, season to date, bunches sold and cull share with trend arrows where the engine publishes history.
- **Bunch flow strip:** cut → graded → cooled → packed → sold with counts at each step, so losses are visible before they become money. Reuse the grade-mix bar (`florist-bench.tsx:160-176`).
- **Cost stack and margin bridge:** horizontal bars for each cost with amount and `% of revenue`, then a bridge from revenue down through each step to net, with a `Why?` drawer on each bar and a table alternative carrying the same numbers (`florist-bench.tsx:489-525` is the table pattern). Keep the `NotPublished` cards honest for unprojected prices and bouquet margins.
- **Demand meter:** "Florist demand left this week: 80 bunches", amber near the cap and red at it, with the standing note that unsold bunches still cost cooling (`florist-bench.tsx:191-194` supplies headroom). A demand alert is advisory only (`suggestions-panel.tsx:13-79`).
- **Cut planner (reuse `ActionDialog`):** crop/field strip/stem count/crew pickers, stem count bounded by standing stems and defaulting to what demand and cooler space can take, labour hours and cooler space after, estimated net at three price points, and a confirm that creates the work order. Grade mix percentages must sum to 100 before the pack step confirms.
- **Sale ticket:** grade prices, demand cap, packaging, grade discount and net; the gate banner names cull, warm storage or a pledge block (`florist-bench.tsx:304`). End in a staying-open receipt (`action-dialog.tsx:1043-1134`).
- **Assets:** label the cooler and grading line `Counts in NAV` once in the NAV breakdown (`finance-desk.tsx:1432-1469`) with a reconcile note.
- **Modes:** Guided Farm gets the bridge and a level-2 sale ticket; Manual gets a dense enterprise table linked to ledger lines; AI cockpit gets an Enterprise analyst timeline with `AI`/`Human` labels (`PlayScreen.tsx:485`).
- **Never:** a raw crop id or tool name as the "Next:" hint, cull counted as grade A, or a guessed margin for unprojected products.

## Data and server needs

- `FlowerEnterpriseView` (`protocol.ts:3598-3619`) and `flowerEnterpriseView` (`observation.ts:4105-4144`) already supply totals, per-crop cost stacks and the grade ladder. Extend them with per-bunch and per-acre margin, a weekly series and a `Counts in NAV` flag for cooler/grading assets.
- Publish per-cut revenue, cost provenance (ledger line ids behind each cost bar), demand headroom before a cut, and the demand-cap fallback rule so the UI does not guess (`florist-bench.tsx:482-485` currently says wrapper cost and labour are excluded from gross).
- Publish a dry-run cut preview with expected stems, grade mix, labour hours, cooler space after and net at three price points; the current preview only reports changed sections (`action-dialog.tsx:530-549`).
- Publish a structured sale-gate reason for cull, warm storage and pledge with enabling tools (`flower-plan.ts:28-102`).
- Add a `flower`/`enterprise` domain to `domainOfTool` (`decision-trace.ts:94-103`) and a typed enterprise replay section to the run report.
- Privacy: buyers and crops are game entities; no personal data. Turn context is bounded to 40 rows / 64 keys (`observation.ts:301-303`).

## Accessibility

- Grade identity uses a letter, a name and a pattern, not colour alone (`florist-bench.tsx:29-46` has letter and name; add the pattern). The margin bridge has a table alternative with the same numbers.
- Bars include exact values in text; numbers use currency, units and separators, with `per bunch` and `per acre` always named where shown.
- Keyboard path: tab → card → action → preview → confirm; focus trapped in the planner and returned to the enterprise card.
- Reduced motion removes bar animation but keeps final values; sound opt-in.
- 360 px: tabs, cost stack and margin bridge stack in one column with 44 px tab/stepper targets and no horizontal overflow; the bridge's table alternative is the 360 px view. Axe serious/critical clean on the enterprise card and weekly report.
- Accessible names match visible content ("Grade A, 40 bunches"), not `row.cropId` or tool names (`florist-bench.tsx:200`, `:210-213`).

## Player mental model and learnability

- **Prerequisites:** flowers sell by the bunch and a business has revenue and costs.
- **Likely misconception:** revenue is profit. The bridge must show each cost step from revenue to net, with cull as its own loss (`florist-bench.tsx:527-531` already states the cull rule).
- **First success:** sell one bunch, read the ticket and find the same number in the margin bridge.
- **Teaching order:** ticket → cost stack → demand meter → grade and cull → margin bridge → cooler and NAV.
- **Safe practice:** a small flower block with a florist demand cap high enough for the first sale; the dry-run cut preview confirms before labour is booked.

## Usability risks

- **Cutting past demand** - prevention: demand meter shows headroom before the cut and turns amber near the cap; recovery: "Hold in cooler" with its cost or "Cut fewer next time".
- **Reading cull as grade A revenue** - prevention: grade board gives cull its own row and the sale gate refuses the premium outlet (`flower-plan.ts:77-84`); recovery: the cull tip explains the correct outlet.
- **Trust risk: missing price read as $0 revenue** - prevention: `NotPublished` card for the unprojected price ladder (`florist-bench.tsx:491-494`) rather than a zero; recovery: the ticket explains the held line.
- **Disabled option with an invisible reason** - prevention: `Sell bunches` names the block (no demand, pledged lot, warm storage) beside the button instead of only in `title` (`action-dock.tsx:57-92`); recovery: each links to hold, release or the cooler action.
- **Double-counting the cooler in NAV** - prevention: `Counts in NAV` once with a reconcile note; recovery: the NAV table shows the single line.
- **Leaving bunches warm** - prevention: cooler band shown on the schedule; recovery: the warm-storage line names the lost grade and the cooler action.

## Emotional experience and pacing

- **Before:** entrepreneurial curiosity.
- **During:** busy coordination — cut, grade, cool, sell.
- **After:** the "oh, that's why grade C loses money" insight.
- **Peak and ending:** the margin bridge is the peak; the weekly report is the ending.

## Juice and feedback moments

- **Sale ticket** (level 2): grade prices and net settle into the card; reduced motion: instant ticket; sound: register, opt-in.
- **Grade board update** (level 2): A/B/C/cull counts shift with names and patterns; reduced motion: instant counts; sound: none.
- **Margin bridge** (level 1): each cost bar steps down from revenue to net; reduced motion: same; sound: none — this is a decision/learning surface.
- **Demand cap** (level 1): meter turns amber with the unsold-cost note; reduced motion: same; sound: none.

## Open questions

- Is one bunch enough to teach gross versus net, or does it need a whole cut?
- Which grade mix makes the cull lesson land without feeling unfair?
- Does the demand meter read as a market force or an arbitrary cap?

## Acceptance criteria

- [ ] A student can plan a cut, grade, sell and read the margin without JSON or a tool name.
- [ ] A student can explain gross bunch revenue versus net margin.
- [ ] Every cost in the stack is traceable to a ledger line or a lost-revenue explanation.
- [ ] Demand headroom is visible before committing to a cut; unsold bunches still show their cost.
- [ ] Cull is never counted as first-grade revenue; cooler and grading assets count once in NAV.
- [ ] No raw tool name, JSON, crop id or lot id appears on the card, ticket or report; grades read A/B/C/cull as words.
- [ ] Every number is bounded and unit-labelled (stems, bunches, `$`, `%`, nights), with `per bunch`/`per acre` named where shown.
- [ ] The cost stack and margin bridge reconcile to ledger lines; the cut preview shows demand headroom and cooler space before commitment.
- [ ] The AI cockpit can replay the model's cut-to-sale choices and the resulting bridge.
- [ ] At 360 px there is no horizontal overflow, targets are 44 px and axe is serious/critical clean.
- [ ] A test names the cull-not-grade-A rule and the demand-cap fallback.

## Core dependencies (out of scope)

- Per-bunch pricing, grade discounts, demand capacity and cull rules are engine and catalog owned.
- A flower enterprise economic view with per-cut revenue, cost stack and provenance is needed; `FlowerEnterpriseView` is a start but lacks per-bunch/per-acre margins and a weekly series (`protocol.ts:3598-3619`).
- Per-cut labour, cutter hire, cooler nights and packing costs must reach the enterprise ledger as real postings; the bench currently states wrapper cost and labour are excluded from gross (`florist-bench.tsx:482-485`).
- The demand cap and unsold-lot fallback must be an engine rule, not a UI guess (`flower-plan.ts:28-102`).
- Cooler and grading assets need a NAV treatment the UI can read and reconcile; a dry-run cut preview is an engine dependency.
