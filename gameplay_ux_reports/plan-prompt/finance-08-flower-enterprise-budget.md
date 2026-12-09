# Flower enterprise budget - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/finance-08-flower-enterprise-budget.md` against the current FarmBench dashboard.

## Verdict

**Not supported.** The engine has a flower-enterprise observation and budget tool, but the dashboard has no flower card, grade board, cost stack, demand meter or margin bridge, so the enterprise loop is only reachable as generic tool output.

## What the prompt asks for

- A `Flower enterprise` card with `This week`, `Season to date` and `Per crop` tabs, also acting as a chore group (`Plan a cut`, `Harvest flowers`, `Grade and pack`, `Sell bunches`).
- A plan-a-cut preview: expected yield, labour hours, cooler space, estimated cost and net at three price points, always with demand headroom.
- A grade board (A/B/C/cull) with counts, prices, what makes each grade and what it can be used for.
- A cost stack (seed/plugs, fertility, cutter hire, per-cut labour, cooler nights, grading/packing/packaging, cull) with amounts and `% of revenue`.
- A demand meter that turns amber/red at the cap and explains that unsold bunches still cost cooling and may be culled.
- A margin bridge (revenue minus each cost to net) with a table alternative and `Why?` on every bar.
- A bunch-flow strip (cut → graded → cooled → packed → sold) and a weekly enterprise report with `What helped` / `What hurt`.
- An assets panel (cooler, grading line) labelled `Counts in NAV`, reconciled once.
- Clear lines for unsold/over-capacity and cull, never silent disappearance; lien blocks with a release path.
- An AI cockpit `Enterprise analyst` panel that replays cut-to-sale choices and the margin bridge.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Enterprise card with tabs / chore group | no | no | no | No flower card in `GameScreen`; `action-catalog.ts` has no flower verbs |
| Plan-a-cut preview | no | no | no | No cut planner; harvest tools only cover field work |
| Grade board | no | no | no | No grade UI; grades live in engine data |
| Cost stack / margin bridge | no | partial | no | `get_flower_enterprise_budget` returns budget data as inbox text |
| Demand meter / alert | no | no | no | `flowerDemandHeadroom` is engine-side only |
| Bunch-flow strip | no | no | no | `flowerEnterpriseObservation` is not projected to the client |
| Assets panel with NAV label | no | partial | no | `RecordsDialog` may list `flower_cooler` asset id; no value or NAV label |
| Unsold/cull explanation | no | no | no | No UI line for culled or unsold bunches |
| AI enterprise analyst replay | no | no | partial | `AIScreen` logs; `RunDetail` transcript only |

## Gaps

- `GameScreen` has no Flower enterprise card; the entire `flowerEnterprise` observation (`observe-views.ts:4116`) is dropped by `buildTurnContext` (`observation.ts:63`).
- `PlayScreen` has no grade, cooler or demand panels; `get_flower_enterprise_budget` output is rendered as generic inbox text by `InboxTab`.
- `action-catalog.ts` does not expose cut, grade/pack or sell-bunches as guided chores, so the flow cannot be sequenced.
- There is no cost-stack or margin-bridge component anywhere, and no table alternative.
- Unsold bunches and cull have no dedicated receipt line; a student cannot see where money leaked.

## Proposed UX

- **Flower enterprise card** (Guided Farm, left column under the farm board): header `Net margin this week 12% · Season 9% · Sold 240 bunches · Cull 8%`; tabs `This week`, `Season`, `Per crop`; primary button `Plan a cut`.
- **Plan-a-cut dialog**: crop, field strip, stem count, crew; a preview panel with expected grade mix, labour hours, cooler space, cost and net at low/mid/high price; demand headroom shown at the top and a warning when the planned cut exceeds it.
- **Grade and pack dialog**: lot, grade split, packaging; the grade board updates live with counts and prices; cull gets its own row and a tip.
- **Sell bunches dialog**: lot, grade, buyer, quantity capped by demand; ticket shows gross, demand cap, packaging, grade discount and net.
- **Margin bridge panel**: horizontal steps from revenue down each cost to net; each bar is a button that opens a `Why?` drawer with the ledger line; a `Table view` toggle renders the same numbers.
- **Bunch flow strip**: `cut 120 → graded 114 → cooled 110 → packed 104 → sold 96` with losses highlighted between steps.
- **Weekly report** in the journal/inbox: written summary plus three `What helped` and three `What hurt` bullets.
- **Primary flow**: (1) read the header and demand meter; (2) `Plan a cut` and confirm the preview; (3) harvest produces graded lots; (4) `Grade and pack`; (5) `Sell bunches` within demand; (6) read the weekly bridge and act next week.

## Data and server needs

- Add a `flowerEnterprise` projection to `TurnContext`: per-crop/per-week revenue, each cost line, margin, bunches by stage, grade mix, cull, demand headroom, cooler capacity/use, assets and NAV label.
- Expose `get_flower_enterprise_budget` as structured data (not only inbox text) and include ledger references per cost line.
- Add demand and cooler-capacity fields to the sell/cut tool previews so the UI never guesses.
- Expose cull and unsold reason codes with amounts.
- Redaction: keep grade prices and demand visible; hide seed-based grade draw internals.

## Accessibility

- Grades use a letter, a name and a pattern, never colour alone.
- The margin bridge has a table alternative with identical numbers and every bar has an exact text value.
- Keyboard path tab → card → action → preview → confirm; focus returns to the card.
- `per bunch` and `per acre` are labelled; money uses separators and units.
- `prefers-reduced-motion` removes bar animation but keeps final values.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A student can explain the difference between gross bunch revenue and net margin.
- [ ] Every cost in the stack traces to a ledger line or a lost-revenue explanation.
- [ ] Demand headroom is visible before committing to a cut.
- [ ] Cull is never counted as first-grade revenue and unsold bunches still show their cost.
- [ ] The cooler and grading assets count once in NAV.
- [ ] The AI cockpit can replay the cut-to-sale choices and the resulting margin bridge.

## Core dependencies (out of scope)

- Per-bunch pricing, grade discounts, demand capacity and cull rules are engine and catalog owned.
- A flower enterprise economic view with per-cut revenue, cost stack and provenance is needed; the UI cannot assemble a trustworthy margin from raw tool output.
- Per-cut labour, cutter hire, cooler nights and packing costs must reach the enterprise ledger as real postings.
- The demand cap and unsold-lot fallback must be an engine rule, not a UI guess.
- Cooler and grading assets need a NAV treatment the UI can read and reconcile.
