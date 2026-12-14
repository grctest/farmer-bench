# Adaptive strategy-switching farmer (uncertainty-driven pivots) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/15-adaptive-strategy-switching-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine files a whole-farm plan with variance, and the Finance desk already renders the year-boundary carryover report, but there is no Strategy desk, plan card, signal feed, pivot planner, exit checklist or year comparison, and `desks.farmPlan` is never read by a component.

## What the prompt asks for

- Plan and monitor: record the season plan, then read variance against it rather than against memory.
- Detect a trigger: a weather, market, program or loss signal with confidence, an open window and an enabling action.
- Add an enterprise: bees, poultry or livestock, and see the new domain actually tick.
- Acquire capacity: lease or buy land, hire hands, buy a machine, and see them enter the same day's work.
- Exit or re-scope: terminate a crop, enterprise, lease or worker with sunk costs, obligations and stranded inventory shown first.
- Carry over: paused orders keep their place, resume on conditions, or cancel with an honest cost.
- Compare the year: plan variance, mixed-domain NAV and a second pivot path through day 365.
- A Strategy desk with a plan card, signal feed, pivot planner (Add, Scale, Exit), "what stays alive" list, carry-over queue and year comparison; suggestion cards tied to open windows.
- A before/after preview: one-time cost, recurring cost, what is preserved, what is stranded, which domains change and what the next tick will run.
- Warnings for a lease still due, animals to sell first, stranded inventory, a paused order that will not auto-resume, and a pivot that exceeds cash.
- Never hide sunk costs, continuing obligations, or that a projected contribution is an estimate; always distinguish the plan record from actual farm state.
- Accessibility: a text diff for the preview, word-plus-symbol domain states, units and full dates, confidence as a word with a reason, reduced-motion chips and 8th-grade explanations of variance, sunk cost, re-baseline and carry-over.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Strategy desk and plan card with goal, baseline and variance | no | partial | no | `record_farm_plan`, `get_farm_plan_variance`, `get_farm_plan_status` (`farm-plan.ts:22,64,103`); `desks.farmPlan` is forwarded (`observation.ts:634`) but no component reads it |
| Variance line with a reason chip | no | partial | no | The variance tool returns plan, budget and variance (`farm-plan.ts:64-100`); no UI formats it |
| Signal feed with confidence and window | no | no | no | `suggestions.ts:97-330` has no signal model, confidence or window |
| Pivot planner Add / Scale / Exit | partial | partial | no | Catalog verbs exist: `terminate` (`action-catalog.ts:145-149`), `sell-livestock` (283), `buy-machine` (411), `hire-worker` (425), `sell-land` (828-834), `bid-land` (835-841); no planner or mode tabs |
| Before/after preview: domains, cash, NAV, orders, obligations, preserved vs at risk | no | partial | no | `PreviewResult` carries only primitives (`protocol.ts:1240-1248`); `action-dialog.tsx:134-230` is a Details/Review wizard |
| Exit checklist: inventory, animals, contracts, orders, leases, sunk cost | no | partial | no | No checklist component; obligations are split across `finance-desk.tsx:1020-1085` and `land-desk.tsx` |
| Carry-over queue with reason, conditions, age and resume/cancel | partial | partial | no | Finance "Year boundary" panel reads `desks.carryover` (`finance-desk.tsx:259-261,809-908`); the observation has `pausedDays`, `overdueDays`, `bumpCap`, `autoCancelDays`, `windowOpen` (`observe.ts:3061-3067,3130-3160`); no per-order resume or cancel |
| Year comparison: opening/closing NAV, variance by line, pivot costs | no | no | no | Only the finance NAV breakdown (`finance-desk.tsx:773-794`) |
| Domain chips: added, removed, unchanged | no | no | partial | The AI decision trace groups calls by domain (`decision-trace.ts:85-95`); no farm-state chips in Guided Farm |
| Plan record distinct from actual state | no | partial | no | No plan card; the Finance desk always shows farm totals, never plan-versus-actual |
| Pivot warnings: stranded, lease due, no auto-resume, cash short | partial | partial | no | Generic alerts and deadlines in `journal-panel.tsx`; nothing is pivot-linked |
| Text diff, word-plus-symbol states, glossary | no | partial | no | No preview to diff; `glossary.ts` has no variance, sunk-cost, re-baseline or carry-over entry |

Legend: yes = the mode has a working surface for this requirement; partial = a generic or incomplete surface exists; no = nothing in that mode.

## Gaps

- `src/_astro/src/components/game/office-dialog.tsx:191-215` has no Strategy desk, and `desks.farmPlan` (`protocol.ts:953`) is forwarded but unread, so a filed plan is invisible after the tool call.
- No signal feed: there is no typed signal model, and `suggestions.ts` is not tied to plan variance, windows or loss events.
- No pivot planner and no before/after diff; `PreviewResult` cannot express preserved versus stranded assets, domains changed or the next tick's work.
- No exit checklist, so the student must reconstruct inventory, contracts, animals, work orders and leases from five different desks.
- The carry-over panel shows balances and state rows, but not a paused order's cause, resume conditions, age to auto-cancel, or a Resume/Cancel verb - even though the observation publishes those fields.
- No year comparison or plan amendment log; `finance-desk.tsx:773-794` shows NAV buckets, not plan variance or pivot costs.
- `suggestions.ts` never warns "paused orders will not auto-resume" or "this pivot would strand forage".

## Proposed UX

- **Strategy desk (Office tab "Strategy"):** plan card, signal feed, pivot planner and carry-over queue stacked in that order, with a year-comparison panel at the bottom.
- **Plan card:** a goal sentence, baseline lines, and variance rows in the form "Plan $48,000 / Actual $41,200 / -$6,800" with a reason chip ("harvest 30% below plan"). A "Re-baseline" action records an amendment and stamps the date. The card always carries the label "Plan - not the farm's actual state".
- **Signal feed:** one card per signal with source (weather, market, program, loss), a confidence word plus a short reason, the window ("open until day 120") and a "What this would change" button that opens the matching pivot mode prefilled.
- **Pivot planner:** three tabs - Add, Scale, Exit - each listing catalog choices and a two-column before/after of domains, cash, NAV, active work orders and obligations, plus "Preserved" and "At risk" lists and a 30-day contribution estimate labeled estimate.
- **Exit checklist:** rows for inventory to sell or store, animals to move, binding contracts, work orders to cancel, leases still due and the sunk cost in plain words; each row links to its enabling desk and blocks confirm until resolved or explicitly accepted.
- **Carry-over queue:** one row per paused or overdue order with cause (window, resource, condition), resume conditions, paused age, days until auto-cancel, window open/closed, and Resume or Cancel buttons that call the real tools.
- **Year comparison:** opening and closing NAV, variance by line, a list of pivots with one-time and recurring costs, and a "domains active" count.
- **Primary flow:** notice a variance line or signal card -> choose Add, Scale or Exit -> read the before/after preview -> resolve or accept the checklist -> confirm -> domain chips change, cash and NAV post, the plan logs an amendment, and the journal names what ran and what paused.
- **Empty state:** "No plan yet. Recording one makes every later pivot comparable; you can still farm without it."

## Data and server needs

- Type `farmPlan` and `carryover` in `DeskViews` (`protocol.ts:953-954`) instead of `unknown`, including variance lines and the paused-order fields already in `CarryoverObservation`.
- Add a `signals` projection derived from engine advisories (weather, market, program, loss) with source, confidence, window start/end and enabling action.
- Extend `PreviewResult.details` for a pivot with one-time cost, recurring cost, domains added/removed, preserved assets, at-risk assets and stranded inventory.
- Add an `exitChecklist` projection or record kind that lists leftovers with links, and a `planAmendment` record written by `record_farm_plan` with a supersedes link.
- Surface active-domain registration in `TurnContext` so domain chips come from the engine, not from the `tools` domain list.
- Expose resume and cancel actions for carry-over orders; keep `redactSeeds` unchanged because plan and NAV figures are not seeds.

## Accessibility

- The before/after preview has a text diff for screen readers, not only two columns.
- No color-only domain state: added, removed and unchanged each carry words and symbols.
- Money always carries a unit and tabular figures; dates are full dates ("March 14"), not day ordinals alone.
- Signal confidence is a word plus a short reason, not a gauge alone.
- Reduced motion removes the domain-chip transition; the final set appears at once.
- Glossary links for variance, sunk cost, re-baseline and carry-over on first use.

## Player mental model and learnability

- **Prerequisites:** a farm is a set of enterprises, and changing course costs money and time.
- **Likely misconception:** a pivot is free and the old enterprise simply stops. The exit checklist and the preview's "still due" lines correct that: switching has a cost and leftovers.
- **First success:** adding a second enterprise and seeing it tick on the next day.
- **Teaching order:** read a signal, add an enterprise, acquire capacity, carry over a paused order, exit something, compare the year.
- **Safe practice:** practice mode; every pivot is previewed and reversible before confirm, and the first exit is small.

## Usability risks

- **A pivot is assumed to stop old costs** - prevention: the preview lists continuing obligations and the next 30-day cash curve; recovery: the exit checklist reopens.
- **A stalled order is blamed on the new enterprise** - prevention: the carry-over queue names the cause (window, resource, condition); recovery: resume or cancel with the reason shown.
- **The plan record is mistaken for the actual state** - prevention: the plan card always shows variance beside the record and labels it "plan"; recovery: the farm board is the source of truth.
- **Trust risk - plan variance is read as realized profit** - prevention: variance is labeled against the plan and NAV is shown separately; recovery: the year comparison reconciles both.

## Emotional experience and pacing

- **Before:** uncertainty and a little pride in the original plan.
- **During:** the tension of committing to a switch while the season keeps running.
- **After:** relief if the pivot pays, a lesson if it does not.
- **Peak and ending:** the peak is the pivot that pays off before the window closes; the ending is the year comparison. Remove sunk-cost shame: the preview makes the decision informed, and the report never scolds.

## Juice and feedback moments

- **Pivot confirmed** (level 2): the domain chips change and the plan card stamps an amendment; reduced motion: final chips; sound: one decisive click, opt-in.
- **New enterprise's first tick** (level 2): its lane produces its first line and the cash moves once; reduced motion: final line; sound: a short warm note, opt-in.
- **Exit settled** (level 2): the enterprise card closes and the obligation lines that remain stay visible; reduced motion: static; sound: one low note, opt-in.
- **Year comparison** (level 3): the plan and actual columns settle, then NAV; reduced motion: final table; sound: a quiet page turn, opt-in.

## Open questions

- How many pivots per season before the farm becomes unreadable?
- Should the game suggest a pivot when a signal is strong, or always wait for the player?
- Is the plan record a teaching tool or a distraction for a first-season student?
- Should the plan record be versioned per pivot, or re-baselined only when the student asks?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A pivot preview shows one-time cost, recurring cost, preserved assets and stranded assets.
- [ ] An exit lists leftover inventory, contracts, work orders and obligations before confirm.
- [ ] A paused order after a pivot shows a cause and a resume or cancel path.
- [ ] A newly added enterprise visibly runs on the next tick.
- [ ] The plan record is labeled as a plan and never presented as actual state.
- [ ] Mixed-domain NAV counts every enterprise's assets once.
- [ ] Any projection the engine cannot publish shows "unavailable", never a guess.

## Core dependencies (out of scope)

- Active-domain registration, system ordering and canonical tick order are engine rules; the UI shows which domains are live.
- Scheduler capacity, work-order binding, carry-over and resume decisions are engine authority; the UI explains them.
- Lease, labor, land and enterprise lifecycle terms are engine and catalog rules; the UI displays obligations and costs.
- Plan variance, NAV and terminal scoring are engine authority; the UI reconciles plan and actual without recomputing profit.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-15-scenario-personas-business.md`): typed infrastructure/farm-plan/negotiation/custom-hire/land-enterprise slices; desk KPI chrome; inbox receipt with state hash/NAV/entity refs.
- **Still open:**
  - `src/_astro/src/components/game/office-dialog.tsx:191-215` has no Strategy desk, and `desks.farmPlan` (`protocol.ts:953`) is forwarded but unread, so a filed plan is invisible after the tool call.
  - No signal feed: there is no typed signal model, and `suggestions.ts` is not tied to plan variance, windows or loss events.
  - No pivot planner and no before/after diff; `PreviewResult` cannot express preserved versus stranded assets, domains changed or the next tick's work.
  - No exit checklist, so the student must reconstruct inventory, contracts, animals, work orders and leases from five different desks.
  - The carry-over panel shows balances and state rows, but not a paused order's cause, resume conditions, age to auto-cancel, or a Resume/Cancel verb - even though the observation publishes those fields.
  - No year comparison or plan amendment log; `finance-desk.tsx:773-794` shows NAV buckets, not plan variance or pivot costs.
  - `suggestions.ts` never warns "paused orders will not auto-resume" or "this pivot would strand forage".
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
