# Adaptive strategy switching - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/15-adaptive-strategy-switching-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Needs core work - the engine already files a whole-farm plan with revisions and computes variance, and the dashboard already carries carry-over rows, domain chips and a 14-day cash estimate, but no Strategy desk renders the plan, no pivot planner diffs a switch, and the resume-condition tool has no player surface.

## What the prompt asks for

- A Strategy desk with a plan card, a signal feed, a pivot planner (Add, Scale, Exit), a "what stays alive" list, a carry-over queue and a year comparison.
- Record a season plan, then read variance against it rather than against memory.
- Detect a trigger - weather, market, program or loss - with a confidence, a window and an enabling action.
- Add an enterprise (bees, poultry, livestock) and see the new domain actually tick on the next day.
- Acquire capacity - lease or buy land, hire hands, buy a machine - and see it enter the same day's scheduler.
- Exit or re-scope a crop, enterprise, lease or worker with sunk costs, obligations and stranded inventory shown first.
- Carry over: paused orders keep their place, resume on conditions, or cancel with an honest cost.
- Compare the year: plan variance, mixed-domain NAV and a second pivot path through day 365.
- Journal and inbox lines for every pivot stage in plain language with the next valid action.
- A preview of one-time cost, recurring cost, what is preserved, what is stranded, which domains change and what the next tick will run.
- Accessibility: a text diff for the before/after preview, word-plus-symbol domain states, tabular money, full dates, confidence as a word, reduced motion and 8th-grade jargon.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Strategy desk with the plan card | no | partial | partial | `FarmPlanDeskView` is projected (`protocol.ts:1609-1636`; `observation.ts:1762`, `3055`) and `farmPlanDesk` is exported (`desk-views.ts:146-150`), but no component consumes it; `record_farm_plan` and `get_farm_plan_variance` are registry tools only (`tools/registry/farm-plan.ts:22`, `64`). |
| Variance against the plan | no | partial | partial | The engine returns plan versus realised revenue, expense, obligations and equity (`farm-plan.ts:160-205`); no screen renders it and the season recap has no plan baseline (`season-recap.tsx:112-208`). |
| Signal feed with confidence and window | partial | partial | partial | The Opportunity board groups engine levers by domain (`farm-desk.tsx:297-447`) but states value, effort, distance and expiry are not published (`403-405`, `440-443`); suggestions cap at eight (`suggestions.ts:28`). |
| Pivot: add an enterprise | partial | yes | partial | Separate dock actions exist - `buy-livestock` (`action-catalog.ts:381`), `lease-pasture` (`372`), `hire-worker` (`667`), `buy-machine` (`649`) - but there is no planner that frames them as one decision. |
| Pivot: scale capacity | partial | yes | partial | The same land, labour and machine actions (`action-catalog.ts:372`, `649`, `667`, `1229`) with the generic tool dry run (`action-dialog.tsx:428-520`). |
| Pivot: exit with a checklist | partial | partial | partial | `sell-livestock` (`action-catalog.ts:509`), `sell-machine` (`768`), `sell-land` (`1229`), `lease-end` (`1431`) and `terminate` (`270`) exist; `retire_enterprise` is a registry tool with no catalog entry (`diversification.ts:644`). |
| Before/after preview | partial | partial | no | The dialog shows engine preview text and changed sections (`action-dialog.tsx:467-520`), not a diff of domains, cash, NAV, orders or obligations. |
| Carry-over queue | partial | partial | partial | Finance carries a flattened carry-over table with opening/closing deltas (`finance-desk.tsx:758-773`, `1333-1432`); Work Orders shows paused/overdue rows with auto-cancel counts (`work-orders-desk.tsx:12-57`, `380-450`); the Farm desk folds them into "Needs you" (`farm-desk.tsx:49-80`). |
| Resume conditions | no | partial | no | `set_resume_conditions` exists in the scheduler registry (`scheduler.ts:1249-1300`) but no `src/_astro` file references it; paused rows only print whether the window is open (`work-orders-desk.tsx:424`). |
| Domain change after a pivot | partial | partial | partial | Active domains render as a read-only badge set (`farm-desk.tsx:607-630`) from the engine's domain list (`active-domains.ts:31-94`); no before/after set is shown. |
| Year comparison and pivot history | partial | no | partial | The season recap shows settled and estimated money plus score (`season-recap.tsx:112-208`); the HUD shows NAV (`farm-summary.tsx:231-233`); no pivot ledger or plan amendment appears. |
| Journal/inbox per pivot stage | partial | yes | partial | Shared journal codes are explained (`language.ts`), but the farm delta tracks only cash, inbox, alerts, deadlines, day and phase (`feedback.ts:13-31`), not domain change or paused work. |
| Accessible preview | partial | partial | no | Focus is trapped in dialogs (`action-dialog.tsx:132`) and money is tabular in Finance; there is no text diff and no confidence word because no confidence exists. |

Legend: yes = reachable and complete for the requirement; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode does not have that surface.

## Gaps

- **The plan never reaches the player.** `farmPlanDesk` has no component consumer (`desk-views.ts:146-150`), so the filed plan, its revision and its acreage exist only on the wire.
- **Variance is a Manual-only read.** `get_farm_plan_variance` (`tools/registry/farm-plan.ts:64`) computes the comparison, but no screen draws it; the season recap reports NAV without the plan baseline (`season-recap.tsx:112-208`).
- **No Strategy desk or pivot planner.** Adds and exits are scattered across the dock and Shop (`action-catalog.ts:270`, `381`, `509`, `649`, `667`, `1229`), and each opens the same generic form.
- **No exit checklist.** `terminate_lease` and `sell_livestock` preview the engine result (`action-dialog.tsx:467-520`) but never list leftover inventory, binding contracts, open work orders or rent still due; `retire_enterprise` is not even in the catalog (`diversification.ts:644`).
- **Resume conditions are unreachable.** The scheduler accepts gated resume (`scheduler.ts:1249-1300`), but the player can only read "resume window open/closed" (`work-orders-desk.tsx:424`) and has no editor.
- **Carry-over is not attributed to a pivot.** Finance's table (`finance-desk.tsx:1333-1432`) and the paused rows (`work-orders-desk.tsx:380-450`) say what is paused and for how long, not which switch caused it.
- **No amendment record.** `revision` and `supersedes` (`protocol.ts:1628-1632`) are unused, and no journal line stamps "plan amended".
- **Signals have no confidence or window.** The Opportunity board explicitly lacks value, effort and expiry (`farm-desk.tsx:403-405`, `440-443`); what it has is rank, prerequisite and domain.
- **No "what stays alive" list.** Preserved and at-risk assets are never separated before a switch.
- **No 30-day cash curve for a pivot.** The Farm desk cash strip shows a 14-day engine projection with an estimate label (`farm-desk.tsx:225-260`), not a before/after.
- **Mixed-domain NAV is one number.** The HUD prints a single NAV (`farm-summary.tsx:231-233`); no per-enterprise attribution supports a preview.
- **The plan-versus-actual distinction cannot be taught** while nothing renders the plan at all.

## Proposed UX

- **Strategy desk** as one entry in the Home tray, opening a Strategy screen with Plan, Signals, Pivot, Carry-over and Year tabs. Collapsed, it is a one-line "plan vs actual" summary; it never shows five open panels at once.
- **Plan card:** season goal, baseline lines (revenue, expense, capital intent, acreage by enterprise), filed date and revision. Variance reads "plan $48,000 / actual $41,200 / -$6,800" with a reason chip, a `PLAN` badge on every plan value and a "Revise plan" button.
- **Signal feed:** one card per engine lever in the Opportunity board's relevance order (`farm-desk.tsx:297-447`), each with a confidence word plus a short reason, a window line only when the engine publishes one ("window not published" otherwise), and "What this would change" opening the pivot wizard prefilled.
- **Pivot wizard (Add / Scale / Exit):** entity pickers for enterprise, lease, worker and machine; a two-column before/after for domains, cash, NAV, active work orders and obligations; Preserved and At risk lists; a 30-day cash line; an irreversible marker on Confirm.
- **Exit checklist:** inventory to sell or store, animals to move, contracts still binding, work orders to cancel, leases still due and the sunk cost. Each row links to the action that resolves it; Confirm stays disabled until each item is acknowledged.
- **Carry-over queue:** each paused order with cause, conditions, age, auto-cancel countdown and Resume or Cancel; conditions are editable when the scheduler accepts them (`scheduler.ts:1249`).
- **Year comparison:** plan and actual columns, opening and closing NAV, and the pivots made with their one-time and recurring cost.
- **After a pivot:** domain chips change once, the plan card stamps an amendment, and the journal names what ran and what paused.
- **Empty state:** "No plan yet. Recording one makes every later pivot comparable; you can still farm without it."
- Progressive disclosure: plan and one signal always; the planner behind "Change strategy"; the exit checklist inside the wizard; raw fields in Manual.

## Data and server needs

- Project `FarmPlanVariance` (`farm-plan.ts:160-205`) into the desk: revenue, expense and margin variance, upcoming obligations and equity, not only the plan header.
- Add the amendment chain (`revision`, `supersedes`, note) and the pivots recorded this year to the plan slice, or a sibling `farmPlanHistory` slice.
- Publish per-domain contributions to cash and NAV so the before/after preview is engine-sourced rather than UI arithmetic.
- Add a pivot dry-run response naming which work orders pause or cancel, which obligations survive an exit and which inventory is stranded.
- Extend carry-over rows with condition, window and auto-resume fields from the scheduler, and expose `set_resume_conditions` as a bounded editor.
- Keep the plan record and the realized ledger separate; the UI never recomputes profit.
- Preserve `redactSeeds`: plan and variance are player-facing, hidden events stay sealed.

## Accessibility

- The before/after preview needs a text diff list for screen readers, not only two columns.
- Domain state carries words and symbols for added, removed and unchanged - never colour alone.
- Money always carries a unit and tabular figures; dates are full dates ("March 14, 12 days away").
- Confidence is a word plus a short reason, not a gauge.
- Reduced motion removes the domain-chip transition; the final set appears at once.
- The wizard and checklist keep focus trapped and restored, with a full keyboard path from the desk to Confirm (`action-dialog.tsx:132`, `217-224`).
- 8th-grade jargon: "variance", "sunk cost", "re-baseline" and "carry-over" are explained on first use.

## Player mental model and learnability

- **Prerequisites:** the student knows a farm is a set of enterprises and that changing course costs money and time.
- **Likely misconception:** that a pivot is free and the old enterprise simply stops. The preview's continuing obligations and the exit checklist correct that: switching has a cost and leftovers.
- **First success:** adding a second enterprise and seeing it tick on the next day.
- **Teaching order:** read a signal, add an enterprise, acquire capacity, carry over a paused order, exit something, compare the year.
- **Safe practice:** practice mode; every pivot is previewed and reversible before Confirm, and the first exit is small.

## Usability risks

- **A pivot is assumed to stop old costs** - prevention: the preview lists continuing obligations and the cash curve; recovery: the exit checklist reopens.
- **A stalled order is blamed on the new enterprise** - prevention: the carry-over queue names the cause (window, resource, condition); recovery: resume or cancel with the reason.
- **The plan record is mistaken for actual state** - prevention: every plan value carries a `PLAN` badge beside its variance; recovery: the farm board is the source of truth.
- **Trust risk - plan variance is read as realized profit** - prevention: variance is labelled against the plan and NAV is shown separately; recovery: the year comparison reconciles both.
- **A pivot mode is disabled with an invisible reason** - prevention: a greyed Exit tab says "No enterprise to exit yet" or "Active work orders must finish first" on its face; recovery: the checklist names the blocking items.
- **The 30-day contribution estimate is read as guaranteed** - prevention: it is labelled "estimate - not a promise" and shown beside the recurring cost it must beat; recovery: the year comparison shows what actually ran.

## Emotional experience and pacing

- **Before:** uncertainty and a little pride in the original plan.
- **During:** the tension of committing to a switch while the season keeps running.
- **After:** relief if the pivot pays; a lesson if it does not.
- **Peak and ending:** the peak is the pivot that pays off before the window closes; the ending is the year comparison. Remove sunk-cost shame: the preview makes the decision informed and the report never scolds.

## Juice and feedback moments

- **Pivot confirmed** (level 2): the domain chips change and the plan card stamps an amendment; reduced motion: final chips; sound: one decisive click, opt-in.
- **New enterprise's first tick** (level 2): its lane produces its first line and cash moves once; reduced motion: final line; sound: a short warm note, opt-in.
- **Exit settled** (level 2): the enterprise card closes while the obligation lines that remain stay visible; reduced motion: static; sound: one low note, opt-in.
- **Year comparison** (level 3): the plan and actual columns settle, then NAV; reduced motion: final table; sound: a quiet page turn, opt-in.
- Signal reading, the pivot preview and the exit checklist stay at level 1: calm forms, no count-ups on a number under decision.

## Open questions

- How many pivots per season before the farm becomes unreadable?
- Should the game suggest a pivot when a signal is strong, or always wait for the player?
- Is the plan record a teaching tool or a distraction for a first-season student?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A pivot preview shows one-time cost, recurring cost, preserved assets and stranded assets.
- [ ] An exit lists leftover inventory, contracts, work orders and obligations before Confirm.
- [ ] A paused order after a pivot shows a cause and a resume or cancel path.
- [ ] A newly added enterprise visibly runs on the next tick.
- [ ] The plan record is labelled as a plan and never presented as actual state.
- [ ] Mixed-domain NAV counts every enterprise's assets once.
- [ ] Any projection the engine cannot publish shows "unavailable", never a guess.
- [ ] No raw tool name, JSON or enterprise/lease id appears on the desk; entity pickers show human names with their costs.
- [ ] Pivot scale, budget and resume thresholds are bounded, unit-labelled and defaulted; the 30-day contribution is labelled an estimate.
- [ ] The pivot preview shows current state (plan versus actual, domains live) next to the choice and the deal before commitment.
- [ ] The pivot ends in an in-dialog receipt with the plan amendment, and the Strategy desk is reachable at 360 px with no horizontal overflow and axe-clean.
- [ ] A test names the behaviour: an exit preview listing continuing obligations, and a paused order showing its cause and resume path.

## Core dependencies (out of scope)

- Active-domain registration, system ordering and canonical tick order are engine rules (`active-domains.ts:31-94`); the UI shows which domains are live.
- Scheduler capacity, work-order binding, carry-over and resume decisions are engine authority; the UI explains them.
- Lease, labour, land and enterprise lifecycle terms are engine and catalog rules; the UI displays obligations and costs.
- Plan variance, NAV and terminal scoring are engine authority (`farm-plan.ts:160-205`); the UI reconciles plan and actual without recomputing profit.
