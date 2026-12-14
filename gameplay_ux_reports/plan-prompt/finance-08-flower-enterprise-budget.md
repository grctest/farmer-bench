# Flower enterprise budget - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/finance-08-flower-enterprise-budget.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - a flower-enterprise budget exists in the engine and a compact totals panel renders in the Money desk, but the cost stack, grade board, demand meter, margin bridge, assets and weekly report are missing, and no flower action is curated.

## What the prompt asks for

- The difference between gross bunch revenue and net margin, one bunch at a time.
- Every cost of a cut visible: seed, fertility, cutter hire, per-cut labour, cooler nights, grading, packing and cull.
- Demand respected: the florist can only buy so many bunches, and unsold bunches still cost money.
- What the enterprise owns - cooler, grading line - and how it counts in NAV.
- Stewardship rewarded: better grades, less cull, smarter cutting and cooler discipline.
- A `Flower enterprise` card with `This week`, `Season to date` and `Per crop` tabs, plus a chore group.
- Bunch flow strip, grade board, cost stack, demand meter, margin bridge, per-crop rows, assets panel, weekly report and empty state.
- Ticket, cull, warm-storage and NAV consequences each explained once.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Enterprise totals (revenue, cost, margin) | partial | partial | no | Finance desk panel prints revenue, cost, margin, `Bunches settled · cap` and per-crop margin with cuts (`finance-desk.tsx:727-771`) |
| Three tabs and a chore group | no | no | no | One flat panel, no tabs, no flower chore group; the card lives inside the Money desk (`finance-desk.tsx:727`) |
| Cost stack with provenance | no | partial | no | The tool returns the stack with posting ids (`diversification.ts:563-573`, `flower-enterprise.ts:163-189`), but the protocol view drops it (`observation.ts:715-742`) |
| Grade board (A/B/C/cull) | no | no | no | Grades exist in the engine (`flower-quality.ts:51-204`) and storage names the cut-flower class (`storage-desk.tsx:143-150`); no grade surface |
| Demand meter and headroom | partial | partial | no | Cap and settled counts show as `settled · cap`; `headroomBunches` is projected (`protocol.ts:1106-1126`) but not rendered; the cap is state-derived (`flower-enterprise.ts:414-450`) |
| Margin bridge | no | no | no | No bridge or table alternative anywhere |
| Cull share and unsold cost | no | no | no | `cullSharePct` and per-crop `cullBunches` are in the view (`protocol.ts:1106-1126`) but unrendered |
| Plan a cut / grade / sell actions | no | partial | no | `settle_florist_demand` (`diversification.ts:600-640`) and `hold_flowers` (`storage.ts:1745-1790`) exist only as specialist tools; no flower entry in `action-catalog.ts` |
| Cooler and grading assets in NAV | partial | partial | no | The cooler is an infrastructure asset (`infrastructure-assets.ts:373-375`) and appears through generic NAV buckets; no flower assets panel or `Counts in NAV` label |
| Weekly enterprise report | no | no | no | No report, no `What helped` / `What hurt` summary |
| AI-cockpit enterprise analyst | no | no | no | No flower panel beside the farm; decision trace is on the run page only (`RunDetail.tsx:553`) |

Legend: yes = the mode has a working surface today; partial = reachable but missing the decision-critical piece; no = absent.

## Gaps

- The protocol view `FlowerEnterpriseView` (`protocol.ts:1106-1126`) keeps totals and by-crop rows but discards the per-line cost stack, posting provenance, cooler allocation and cull-loss details that `flowerEnterpriseBudget` already computes (`flower-enterprise.ts:777-870`).
- No flower action is curated: `settle_florist_demand` and `hold_flowers` are reachable only as humanized specialist tools in All farm tools (`action-catalog.ts:1252-1268`, `tool-index-dialog.tsx:40-46`).
- The demand cap is displayed only as two numbers (`settled · cap`) with no meter, no amber/red state and no note that unsold bunches still cost cooling (`finance-desk.tsx:754-760`).
- Cull share and cull bunches are projected but invisible; the cull cost is buried inside the single `Cost` total (`finance-desk.tsx:740-745`).
- No grade board, so a student cannot see what makes grade A vs C or why cull has no price (`flower-quality.ts:51-204`).
- No cost stack or margin bridge, so revenue can still read as profit - the exact misconception the prompt targets.
- No assets panel or `Counts in NAV` label; the cooler is an asset but its flower identity is invisible in the NAV breakdown (`finance-desk.tsx:773-806`).
- No weekly report with trend arrows, `What helped` / `What hurt`, or per-acre margin.
- No empty state beyond "No flower enterprise activity." (`finance-desk.tsx:729`).

## Proposed UX

- **Flower enterprise card** in the Money desk with three tabs: `This week`, `Season to date`, `Per crop`. Header: `Net margin this week`, `Season to date`, `Bunches sold`, `Cull share`, each with a small trend arrow and a `?` glossary chip.
- **Bunch flow strip:** cut -> graded -> cooled -> packed -> sold, with counts so losses are visible at each step.
- **Grade board:** A, B, C and cull with letter, name, count and price; clicking a grade explains what makes it and what it can be used for. Cull gets its own row, a zero price and a short tip.
- **Cost stack:** horizontal bars for seed/plugs, fertility, cutter hire, per-cut labour, cooler nights, grading/packing/packaging and cull loss, each with an amount and `% of revenue`, and a `Why?` drawer that names the posting id.
- **Demand meter:** `Florist demand left this week: 80 bunches`, amber near the cap, red at it, with the unsold-cost note.
- **Margin bridge:** revenue at the top, each cost stepping down, net at the bottom; a table alternative carries the same numbers.
- **Per-crop tab:** one row per crop with bunches, grade mix, margin per bunch and margin per acre.
- **Assets panel:** cooler and grading line with value, condition and `Counts in NAV`.
- **Weekly report:** printable card with a short written summary and three `What helped` / three `What hurt` bullets.
- **Chore group:** `Plan a cut`, `Harvest flowers`, `Grade and pack`, `Sell bunches`, each opening a real form with a cost preview.
- **Empty state:** "No flower enterprise yet. Flowers sell by the bunch, need cooling and grading, and have their own costs. Start a flower enterprise."

## Data and server needs

- Extend `FlowerEnterpriseView` (`protocol.ts:1106-1126`) with the budget's cost-stack lines (`line`, amount, posting ids), cull-loss breakdown, cooler allocation and demand headroom per crop from `flowerEnterpriseBudget` (`flower-enterprise.ts:777-870`).
- Add per-crop grade mix, bunches on hand and cull bunches from the persisted lot grades (`flower-quality.ts:233-240`).
- Expose the cooler and grading assets with value, condition and a single NAV bucket id so the panel can reconcile.
- Curate `settle-florist-demand`, `hold-flowers` and the cut/grade actions with entity pickers and dry-run previews (`markets` and `storage` are dry-run domains, `registry.ts:218-230`).
- Carry `CAPACITY_EXCEEDED` with its `hold_flowers` enabling tool into the outcome card in plain words (`diversification.ts:625-635`).
- Project the enterprise's week-over-week deltas and the model's cut plan into the run transcript for the AI cockpit.

## Accessibility

- Grade identity uses a letter, a name and a pattern, not colour alone.
- The margin bridge has a table alternative with the same numbers; bars include exact values in text.
- Keyboard path tab -> card -> action -> preview -> confirm.
- Numbers use currency, units and separators; `per bunch` and `per acre` are always labelled.
- Reduced motion removes bar animation but keeps the final values.

## Player mental model and learnability

- **Prerequisites:** the student knows flowers sell by the bunch and that a business has revenue and costs.
- **Likely misconception:** revenue is profit. The bridge must step from revenue through each cost to net, with cull as its own loss.
- **First success:** sell one bunch, read the ticket, and find the same number in the bridge.
- **Teaching order:** the ticket, the cost stack, the demand meter, grade and cull, the bridge, then cooler and NAV.
- **Safe practice:** a small flower block with a local florist cap high enough for the first sale.

## Usability risks

- **Cutting past demand** - prevention: the meter shows headroom before the cut and turns amber near the cap; recovery: `Hold in cooler` with its cost, or `Cut fewer next time`.
- **Reading cull as grade A revenue** - prevention: the grade board gives cull its own row and a zero price; recovery: the cull tip explains the outlet.
- **Leaving bunches warm** - prevention: the cooler band shows on the schedule; recovery: the warm-storage line names the lost grade and the cooler action.
- **Trust risk: double-counting the cooler in NAV** - prevention: the assets panel labels `Counts in NAV` once; recovery: the reconcile note explains the line.

## Emotional experience and pacing

- **Before:** entrepreneurial curiosity.
- **During:** busy coordination - cut, grade, cool, sell.
- **After:** the "oh, that's why grade C loses money" insight.
- **Peak and ending:** the margin bridge is the peak; the weekly report is the ending.

## Juice and feedback moments

- **Sale ticket** (level 2): grade prices and the net line settle into the card; reduced motion: instant ticket; sound: register, opt-in.
- **Grade board update** (level 2): A, B, C and cull counts shift with names and patterns; reduced motion: instant counts; sound: none.
- **Margin bridge** (level 1): each cost bar steps down from revenue to net; reduced motion: same; sound: none.
- **Demand cap** (level 1): the meter turns amber with the unsold-cost note; reduced motion: same; sound: none.

## Open questions

- Is one bunch enough to teach gross versus net, or does it need a whole cut?
- Which grade mix makes the cull lesson land without feeling unfair?
- Does the demand meter read as a market force or as an arbitrary cap?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can explain gross bunch revenue versus net margin.
- [ ] Every cost in the stack is traceable to a ledger line or a lost-revenue explanation.
- [ ] Demand headroom is visible before committing to a cut.
- [ ] Cull is never counted as first-grade revenue, and unsold bunches show their cost.
- [ ] The cooler and grading assets count once in NAV.
- [ ] The AI cockpit can replay the model's cut-to-sale choices and the resulting bridge.

## Core dependencies (out of scope)

- Per-bunch pricing, grade discounts, demand capacity and cull rules are engine and catalog owned (`flower-enterprise.ts:34-47`, `flower-quality.ts`).
- A flower-enterprise economic view with per-cut revenue, cost stack and provenance is needed; the UI cannot assemble a trustworthy margin from raw tool output alone.
- Per-cut labour, cutter hire, cooler nights and packing costs must reach the ledger as real postings.
- The demand cap and unsold-lot fallback must be an engine rule, not a UI guess.
- Cooler and grading assets need a NAV treatment the UI can read and reconcile.

## Progress (2026-12-13)

- **Ledger:** Partially supported · open (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-11-finance-programs-land-and-competitors.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: certification/program matching, capacity ownership split, lien release card, typed readouts, position book, lender/tax cards.
- **Still open** (this report's own Gaps):
  - The protocol view `FlowerEnterpriseView` (`protocol.ts:1106-1126`) keeps totals and by-crop rows but discards the per-line cost stack, posting provenance, cooler allocation and cull-loss details that `flowerEnterpriseBudget` already computes (`flower-enterprise.ts:777-870`). - still open
  - No flower action is curated: `settle_florist_demand` and `hold_flowers` are reachable only as humanized specialist tools in All farm tools (`action-catalog.ts:1252-1268`, `tool-index-dialog.tsx:40-46`). - still open
  - The demand cap is displayed only as two numbers (`settled · cap`) with no meter, no amber/red state and no note that unsold bunches still cost cooling (`finance-desk.tsx:754-760`). - still open
  - Cull share and cull bunches are projected but invisible; the cull cost is buried inside the single `Cost` total (`finance-desk.tsx:740-745`). - still open
  - No grade board, so a student cannot see what makes grade A vs C or why cull has no price (`flower-quality.ts:51-204`). - still open
  - No cost stack or margin bridge, so revenue can still read as profit - the exact misconception the prompt targets. - still open
  - No assets panel or `Counts in NAV` label; the cooler is an asset but its flower identity is invisible in the NAV breakdown (`finance-desk.tsx:773-806`). - still open
  - No weekly report with trend arrows, `What helped` / `What hurt`, or per-acre margin. - still open
  - No empty state beyond "No flower enterprise activity." (`finance-desk.tsx:729`). - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
