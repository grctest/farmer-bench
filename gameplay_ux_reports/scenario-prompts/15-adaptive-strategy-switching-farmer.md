# Adaptive strategy-switching farmer (uncertainty-driven pivots) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/15-adaptive-strategy-switching-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The current dashboard has the read-only scaffolding of a strategy surface: a Farm plan panel that deliberately says variance is "Not published in this desk slice" (`src/_astro/src/game/farm-plan-panel.ts:28-34`), a Work Orders desk that renders paused orders with reason, paused days, resume window and auto-cancel countdown plus a "Why this order?" explanation (`src/_astro/src/components/game/work-orders-desk.tsx:13-56`, `:137-144`, `:330-345`, `:382-456`), and an Integrity desk Enterprise coverage matrix with active count and per-cell "not published" honesty (`src/_astro/src/components/game/integrity-desk.tsx:322-440`). The wire publishes active domains and opportunities (`src/_elysia/app/src/protocol.ts:4737-4744`). What is absent is the pivot itself: no Strategy desk, no before/after preview with preserved/stranded lists, no Add/Scale/Exit planner, no exit checklist of leftover inventory and continuing obligations, no signal feed with confidence/window and no year comparison. Raw ids are prominent on order and lease rows.

## What the prompt asks for

- Plan and monitor: record the season plan and read variance against it, not against memory.
- Detect a trigger: a weather, market, program or loss signal with confidence, a window and an enabling action.
- Add an enterprise: bring in bees, poultry or livestock and see the new domain tick.
- Acquire capacity: lease/buy land, hire hands, buy a machine, and see them in the same day's work.
- Exit or re-scope: terminate a crop, enterprise, lease or worker with sunk costs, obligations and stranded inventory shown first.
- Carry over: paused orders keep their place, resume on conditions or cancel with an honest cost.
- Compare the year: plan variance, mixed-domain NAV and a second pivot path to day 365.
- A Strategy desk on the farmstead map with a plan card, signal feed, pivot planner (Add/Scale/Exit), "what stays alive" list, carry-over queue and year comparison, plus suggestions and journal/inbox lines.
- A pivot preview showing one-time/recurring cost, preserved/stranded lists, domains changed and a 30-day contribution estimate labelled as an estimate.
- A before/after two-column dialog with domains, cash, NAV, work orders and obligations; an exit checklist of inventory, animals, contracts, work orders and leases.
- Pickers showing what the farm already has with cost beside the name; resume conditions as a named picker with a bounded threshold.
- Warnings for stranded inventory, leases still due, animals to sell, paused orders that will not auto-resume and pivots exceeding cash.
- A text diff for screen readers, no colour-only domain state, full keyboard path, 360 px sequential before/after diff, 44 px targets and axe-clean.

## Current UX support

Legend: yes = a dedicated, complete surface exists; partial = the capability exists only through generic panels, records or a fragment; no = nothing in the dashboard.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Season plan card with baseline lines | partial | partial | no | `farm-plan-panel.ts` reads planned revenue/expense and acreage rows (`src/_astro/src/game/farm-plan-panel.ts:45-81`) |
| Plan variance against actuals | no | no | no | "The desk slice carries no variance figures, so the panel never shows one." (`src/_astro/src/game/farm-plan-panel.ts:28-34`) |
| Signal feed with confidence/window | no | no | no | Opportunities are published with engine totals but no confidence/window card (`src/_elysia/app/src/protocol.ts:4739-4744`) |
| Active domains visible | partial | no | no | `domains` slice and Enterprise coverage matrix (`src/_elysia/app/src/protocol.ts:4737-4738`, `src/_astro/src/components/game/integrity-desk.tsx:322-440`) |
| Pivot planner Add/Scale/Exit | no | no | no | No pivot planner exists in the frontend |
| Before/after cost and preserved/stranded | no | no | no | No before/after diff surface |
| Exit checklist (inventory/contracts/leases) | no | partial | no | Generic action confirmation; no checklist (`src/_astro/src/components/game/action-dialog.tsx:832-846`) |
| Carry-over queue with reason/resume | yes | partial | no | Paused orders with reason, window and auto-cancel (`src/_astro/src/components/game/work-orders-desk.tsx:13-56`, `:382-456`) |
| "Why this order?" explanation | yes | no | no | Priority, due day and fairness explanation (`src/_astro/src/components/game/work-orders-desk.tsx:330-345`) |
| Mixed-domain NAV | partial | no | no | Generic NAV strip; no per-enterprise contribution (`src/_astro/src/components/game/finance-desk.tsx:1670`) |
| Year comparison / second pivot path | no | no | no | Season recap is generic (`src/_astro/src/components/game/season-recap.tsx`) |
| Honest unpublished states | yes | no | no | Coverage cells show "not published" with reasons (`src/_astro/src/components/game/integrity-desk.tsx:322-440`; `src/_elysia/app/src/protocol.ts:2899-2904`) |
| Empty state | partial | no | no | "No open work orders" and coverage "not published" chips (`src/_astro/src/components/game/work-orders-desk.tsx:272-274`) |

## Gaps

- No Strategy desk or pivot planner; the Farm plan panel is read-only and has no amendment or "what stays alive" list (`src/_astro/src/game/farm-plan-panel.ts:45-81`).
- Variance is explicitly unpublished in the desk slice (`src/_astro/src/game/farm-plan-panel.ts:28-34`), so the prompt's first goal - read variance against the plan - cannot be met without a server change.
- No signal feed with source, confidence band and open window; opportunities are published only as counts and bounded slices (`src/_elysia/app/src/protocol.ts:4739-4744`).
- No before/after pivot preview with one-time/recurring cost, preserved/stranded lists or a 30-day labelled estimate.
- No exit checklist; leases and obligations appear as generic fields (`src/_elysia/app/src/protocol.ts:2060-2126`, `:1778-1808`), not as a pre-exit consequence list.
- Carry-over is the strongest support but still shows raw `order.id`, `fieldId` and `enterpriseId` (`src/_astro/src/components/game/work-orders-desk.tsx:110-144`, `:299-323`).
- `STALE_PAUSED_ORDER` exists as copy (`src/_astro/src/game/language.ts:939`) but there is no condition builder for resume rules.
- No receipt for a pivot: `ReceiptStage` shows tool lines only, with no plan amendment or domain-change list (`src/_astro/src/components/game/action-dialog.tsx:1043-1082`).
- No year comparison with plan versus actual and the cost of each pivot.

## Proposed UX

- Add a **Strategy desk** on the farmstead map using the shared `DomainDesk` layout (`src/_astro/src/components/game/domain-desk.tsx:11-20`) with a plan card, signal feed, pivot planner, "what stays alive" list, carry-over queue and year comparison. This is the one new desk the prompt requires.
- **Plan card**: keep the existing planned revenue/expense/acreage rows and add a variance column with "not published" until the server publishes it; never compute variance in the UI. Label it "plan", never actual state.
- **Signal feed**: one card per published opportunity with source, confidence word plus reason, open window and a "what this would change" action that opens the planner with context prefilled.
- **Pivot planner**: tabs Add / Scale / Exit, with enterprise, lease, worker and machine pickers showing what the farm already has and the cost beside the name. The before/after preview has two columns for domains, cash, NAV, active work orders and obligations, plus preserved and at-risk lists and a 30-day contribution labelled "estimate - not a promise". Provide a text diff for screen readers.
- **Exit checklist**: inventory to sell/store, animals to move, binding contracts, work orders to cancel, leases still due and the sunk cost, each with a checkbox before Confirm. Continue obligations stay visible after the exit as a persistent card.
- **Carry-over queue**: reuse the Work Orders desk's paused rows (reason, paused days, resume window, auto-cancel) and add a named resume-condition picker (rainfall, cash, price, window) with a bounded threshold; Escape returns focus to the planner tab.
- **Pivot receipt**: stay in-dialog after confirm with domains changed, cash/NAV posted, work orders paused/resumed and the plan amendment, with `Set resume conditions` and `Compare the year` paths (`src/_astro/src/components/game/action-dialog.tsx:1043-1082`).
- **Year comparison**: opening/closing NAV, variance by line, pivots made and what each cost; mixed-domain NAV counts each enterprise once. Suggestions surface signals tied to open windows and the work-orders desk remains the source of truth for "what actually ran".
- No other new desks: reuse Records, suggestions, inbox, plan queue, action dialog and the farm board.

## Data and server needs

- Publish a plan variance object with planned value, settled actual, delta, reason and date; until then keep the panel's honest "not published" line.
- Publish signal cards with source, confidence word, window and the domain they would change, with an enabling tool.
- Publish a pivot preview and result: one-time and recurring cost, domains added/removed, preserved and stranded lists, 30-day labelled estimate, continuing obligations and the plan amendment id.
- Publish an exit checklist projection: inventory, animals, contracts, work orders, leases and sunk cost.
- Publish per-enterprise NAV contributions so mixed-domain NAV can be shown without recomputation.
- Publish a `planAmendment` flag so the plan record is never presented as actual state.
- Redaction: enterprise, lease and order ids stay internal; pickers show human names with costs. Scoring and terminal NAV stay engine-owned.

## Accessibility

- The before/after preview has a text diff for screen readers, not only two columns; no colour-only domain state (added/removed/unchanged carry words and symbols).
- Money carries units and tabular figures; dates are full dates; signal confidence is a word plus short reason.
- Keyboard path: Strategy desk → pivot planner → mode → preview → Confirm, with Escape closing the preview and focus returning to the planner tab; the carry-over queue is arrow-key navigable.
- Reduced motion removes the domain-chip transition; the final set appears at once (`src/_astro/src/styles/global.css:216-217`).
- 8th-grade copy for variance, sunk cost, re-baseline and carry-over via the glossary.
- At 360 px the before/after preview collapses to a single sequential diff (before line, after line, delta) with no horizontal overflow; planner controls are 44 px targets and the desk is axe-clean, with pivot tabs' accessible names matching their visible labels.

## Player mental model and learnability

- **Prerequisites:** the student knows a farm is a set of enterprises and that changing course costs money and time.
- **Likely misconception:** a pivot is free and the old enterprise simply stops. The exit checklist and "still due" lines correct that: switching has a cost and leftovers.
- **First success:** adding a second enterprise and seeing it tick on the next day.
- **Teaching order:** read a signal → add an enterprise → acquire capacity → carry over a paused order → exit something → compare the year.
- **Safe practice:** practice mode; every pivot previewed and reversible before confirm; the first exit is small.

## Usability risks

- **A pivot is assumed to stop old costs** - prevention: preview lists continuing obligations and a 30-day cash estimate; recovery: the exit checklist reopens.
- **A stalled order is blamed on the new enterprise** - prevention: the carry-over queue names window/resource/condition cause; recovery: resume or cancel with reason (`src/_astro/src/components/game/work-orders-desk.tsx:330-345`).
- **The plan record is mistaken for actual state** - prevention: label it "plan" and show variance beside it; recovery: the farm board is the source of truth (`src/_astro/src/game/farm-plan-panel.ts:28-34`).
- **Trust risk - plan variance is read as realized profit** - prevention: variance labelled against plan, NAV shown separately; recovery: year comparison reconciles both.
- **A pivot mode is disabled with an invisible reason** - prevention: a greyed Exit tab says "No enterprise to exit yet" or "Active work orders must finish first" on its face; recovery: the checklist names blockers.
- **The 30-day estimate is read as guaranteed** - prevention: "estimate - not a promise" beside the recurring cost; recovery: year comparison shows what actually ran.

## Emotional experience and pacing

- **Before:** uncertainty and a little pride in the original plan.
- **During:** the tension of committing to a switch while the season keeps running.
- **After:** relief if the pivot pays, a lesson if it does not.
- **Peak and ending:** the peak is the pivot that pays off before the window closes; the ending is the year comparison. Remove sunk-cost shame - the preview makes the decision informed and the report never scolds.

## Juice and feedback moments

- **Pivot confirmed** (level 2): domain chips change and the plan card stamps an amendment; reduced motion: final chips; sound: one decisive click, opt-in.
- **New enterprise's first tick** (level 2): its lane produces its first line and cash moves once; reduced motion: final line; sound: a short warm note, opt-in.
- **Exit settled** (level 2): the enterprise card closes and remaining obligation lines stay visible; reduced motion: static; sound: one low note, opt-in.
- **Year comparison** (level 3): plan and actual columns settle, then NAV; reduced motion: final table; sound: quiet page turn, opt-in.
- Decision surfaces stay at level 1; no motion plays behind the pivot preview or exit checklist.

## Open questions

- How many pivots per season before the farm becomes unreadable?
- Should the game suggest a pivot when a signal is strong, or always wait for the player?
- Is the plan record a teaching tool or a distraction for a first-season student?
- Can the engine publish plan variance and per-enterprise NAV, or will those remain honest "not published" cells?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A pivot preview shows one-time cost, recurring cost, preserved assets and stranded assets.
- [ ] An exit lists leftover inventory, contracts, work orders and obligations before confirm.
- [ ] A paused order after a pivot shows a cause and a resume or cancel path.
- [ ] A newly added enterprise visibly runs on the next tick.
- [ ] The plan record is labelled as a plan and never presented as actual state.
- [ ] Any projection the engine cannot publish shows "unavailable", never a guess.
- [ ] No raw tool name, JSON or enterprise/lease id appears on the desk; pickers show human names with costs.
- [ ] Pivot scale, budget and resume thresholds are bounded, unit-labelled and defaulted; the 30-day contribution is an estimate.
- [ ] The pivot ends in an in-dialog receipt with the plan amendment and the desk is axe-clean at 360 px.
- [ ] A test names an exit preview listing continuing obligations and a paused order showing its cause and resume path.

## Core dependencies (out of scope)

- Active-domain registration, system ordering and canonical tick order are engine rules; the UI shows which domains are live.
- Scheduler capacity, work-order binding, carry-over and resume decisions are engine authority; the UI explains them.
- Lease, labor, land and enterprise lifecycle terms are engine and catalog rules; the UI displays obligations and costs.
- Plan variance, NAV and terminal scoring are engine authority; the UI reconciles plan and actual without recomputing profit.
- Any value the engine does not publish keeps an honest "not published" state instead of a UI estimate.
