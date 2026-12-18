# Shared scheduler arbiter - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/interaction/02-shared-scheduler-arbiter-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The Work Orders desk is the closest the dashboard comes to a real shared queue: it ranks queued orders by the engine's priority value, shows an enterprise badge and a fairness wait per order, and publishes a "Fairness by enterprise" strip that states the starvation threshold in words (`src/_astro/src/components/game/work-orders-desk.tsx:73-85, 291-379`). The wire view carries `enterpriseId`, `createdTick` and a scheduler-derived `fairness` block (`src/_elysia/app/src/protocol.ts:4623-4673`). What is missing is preemption as an observable event: no dispatch ticker, no displaced-order row with its preserved age, no priority preview naming who moves and who is preempted, no plan-to-queue split and no receipt linking a dispatch to its settlement. The player can see the queue is fair; they cannot see the moment a harvest takes the crew from a smaller enterprise.

## What the prompt asks for

- **One queue, many owners:** every order carries the enterprise that asked for it.
- **Priority with fairness:** urgent work first, low-priority orders still progress.
- **Visible preemption:** the displaced order is shown with its age kept, not silently dropped.
- **Plan to queue:** plan intentions become inspectable queued orders.
- **Honest starvation signal:** a long-waiting enterprise is named with the reason.
- **Reconciled completions:** each finished order posts to the ledger and is credited to its enterprise.
- **Surfaces:** Work queue board with lanes, dispatch ticker, priority preview, fairness readout, plan panel, journal line.
- **Feedback:** the preview names displaced work and wasted crew time before the change; each dispatch keeps a receipt in the ticker.
- **Accessibility:** priority as number + word, ages in days, keyboard row actions with move up/down, stacked lanes at 360 px, 44 px targets.
- **Progression:** one enterprise -> second -> a storm-week preemption lesson -> multi-enterprise comparison.

## Current UX support

Legend: **yes** = the surface carries the requirement; **partial** = a fragment or raw data exists; **no** = absent. "AI cockpit" = what the agent can call or read through tools and `TurnContext`.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Every order shows its enterprise | partial | partial | partial | `WorkOrderView.enterpriseId` is published when the engine attributes one (`src/_elysia/app/src/protocol.ts:4638-4641`); a badge renders when present (`src/_astro/src/components/game/work-orders-desk.tsx:309-312`) |
| Queue ranked by engine priority | partial | partial | partial | `queueRows` sorts by priority, due day then id (`src/_astro/src/components/game/work-orders-desk.tsx:73-85`); the desk explains that the internal comparator is not published (`:333-338`) |
| Priority as number plus word | partial | no | no | The badge prints "priority N" only (`src/_astro/src/components/game/work-orders-desk.tsx:312`); no Urgent/High/Normal/Low word exists |
| Order age in days | partial | no | partial | The wire carries `createdTick` and `fairness.waitTicks` in ticks (`src/_elysia/app/src/protocol.ts:4640-4650`); the UI prints "waited N ticks" (`src/_astro/src/components/game/work-orders-desk.tsx:318-322`) |
| Fairness by enterprise with wait and verdict | partial | no | partial | A per-enterprise count and longest wait is rendered with the threshold sentence (`src/_astro/src/components/game/work-orders-desk.tsx:356-379`) |
| Low-priority order eventually dispatches | partial | no | partial | The UI states the starvation rule - a wait at or above the threshold dispatches ahead of priority (`src/_astro/src/components/game/work-orders-desk.tsx:340-346`) |
| Preemption shown with displaced order and kept age | no | no | no | No preemption field is published; the desk says only that "the scheduler's preemption reason is only the queue note, not a separate field" (`src/_astro/src/components/game/work-orders-desk.tsx:345-346`) |
| Dispatch ticker with last ten dispatches | no | no | no | No ticker component exists; the decision trace lists tool calls by domain (`src/_astro/src/components/game/decision-trace-panel.tsx:78-150, 350-410`) |
| Priority preview naming movers and preempted work | no | no | no | The ActionDialog preview shows tool inputs and a digest (`src/_astro/src/components/game/action-dialog.tsx:474-506, 516-556`), no queue outcome |
| Plan intentions vs queued orders split | no | no | no | The farm plan panel records intentions and filed day (`src/_astro/src/components/game/finance-desk.tsx:698-828`); no join to `context.workOrders` exists |
| Paused order shows reason and Resume | partial | partial | partial | `pausedReason`, `pausedDay` and `status` are published (`src/_elysia/app/src/protocol.ts:4633-4634`); the desk lists paused orders (`src/_astro/src/components/game/work-orders-desk.tsx:382-`) |
| Dispatch links to settlement receipt | partial | no | partial | Settlement receipts are published per ticket (`src/_elysia/app/src/protocol.ts:1456-1474`); no per-dispatch link is drawn in the queue |
| Capacity shown alongside the queue | partial | no | partial | Crew/machine/truck slots and active/queued/paused counts are rendered, with a note that the crew-hour bar and overhead reserve are unpublished (`src/_astro/src/components/game/work-orders-desk.tsx:180-206`) |
| Keyboard reorder and 360 px lanes | no | no | no | The queue is a `ul` with `<details>` explanation, not a row-action table or lane board (`src/_astro/src/components/game/work-orders-desk.tsx:296-352`) |

## Gaps

- **[Critical] Preemption is invisible.** The fairness explanation literally says the preemption reason exists only as a queue note and not as a separate field (`work-orders-desk.tsx:345-346`). There is no displaced-order row, no preserved age and no "progress kept" receipt - the prompt's central trust moment cannot be shown.
- **[Critical] No dispatch ticker.** The decision trace groups tool calls by domain and counts errors (`decision-trace-panel.tsx:350-410`); it does not show an order moving from Queued to In progress with an enterprise tag and crew name.
- **[High] Ages are ticks, not days.** `waitTicks` and `createdTick` are engine ticks (`protocol.ts:4640-4650`), and the UI prints "waited N ticks" (`work-orders-desk.tsx:318-322`). A student cannot map that to "Livestock has waited 6 days".
- **[High] Priority lacks its word.** The badge is number-only (`work-orders-desk.tsx:312`); colour or number alone violates the icon + word standard.
- **[High] No priority preview or reorder control.** The desk ranks locally with `queueRows` (`work-orders-desk.tsx:73-85`) but offers no Raise priority action, no preview of displaced work and no keyboard move up/down. The comparator is engine-owned, so any local re-rank would be a dishonest simulation.
- **[Medium] Plan-to-queue is missing.** The plan panel keeps intentions and acreage (`finance-desk.tsx:698-828`); nothing marks an intention as queued or offers "Send to queue" with a preview.
- **[Medium] Fairness readout is a count strip, not a reconciliation.** It shows queued count and longest wait per enterprise (`work-orders-desk.tsx:366-377`) but not submitted, dispatched and still-waiting totals, so "dispatch counts look larger than settled work" cannot be checked.
- **[Medium] Paused orders lack a visible reason on the same row.** The desk has a separate paused list (`work-orders-desk.tsx:382-`); there is no Resume control or reason in the queue row menu.
- **[Medium] The queue does not meet 360 px / keyboard standards.** It is a plain list with `<details>` (`work-orders-desk.tsx:296-352`), no sticky lane headings, no 44 px row actions and no move-up/down equivalents.

## Proposed UX

- **Work queue board from the existing list.** Reuse `queueRows` ordering (`work-orders-desk.tsx:73-85`) but render three lanes - In progress, Queued, Waiting long - with sticky headings that stack into one column at 360 px. Cards keep enterprise icon + name, priority number + word, age in days and assigned crew/machine.
- **Dispatch ticker.** Add a compact ticker beside the board: last ten dispatches with order, enterprise, phase and crew. A preemption entry expands into "Combine harvest (Crops) took the crew; Livestock feed preempted, 2 days of progress kept" with a link to the preserved order. This is new data, not a local reconstruction.
- **Priority preview.** Reuse the ActionDialog Review stage (`action-dialog.tsx:474-506`): a mini-list of the top five orders after the change, a "what moves" arrow, and an explicit warning if the change would starve an enterprise. Confirmation applies only what the engine accepts.
- **Fairness readout.** Extend the current strip (`work-orders-desk.tsx:356-379`) to one row per enterprise with submitted, dispatched, still-waiting and longest wait, all from engine values, plus a "bump it" action and a "why?" disclosure. Ages are written as "6 days" with the tick count as a secondary detail.
- **Plan panel split.** In the existing plan card (`finance-desk.tsx:698-828`), mark each intention "queued / not yet queued" using a server-published join, with a "Send to queue" action that opens the priority preview.
- **Receipts.** Each dispatch and preemption keeps a receipt in the ticker with the order, enterprise, crew, displaced order and kept age; a "reconcile" view links dispatched count to its settlement ticket (`protocol.ts:1456-1474`).
- **Empty and paused states.** "No work queued. Send a plan or submit a single order."; a paused row shows its reason and a Resume action in the same row menu, with the reason retained in the journal.

## Data and server needs

- Keep `enterpriseId`, `createdTick` and `fairness` from `WorkOrderView` (`protocol.ts:4623-4651`) as the truth; the client must not re-rank or recompute fairness.
- A `dispatch`/`preemption` event view is needed: `orderId`, `enterpriseId`, `displacedOrderId`, `displacedAgeTicks`, `progressKeptPct`, `crewTimeCostCents`, `phase` and `settlementTicketId`. The current protocol says there is no separate preemption field (`work-orders-desk.tsx:345-346`).
- Ages in days need a published ticks-per-day conversion or a day value from the engine; the UI must not guess a divisor.
- The priority preview needs an engine dry run over a proposed priority change; the ActionDialog's generic dry run (`action-dialog.tsx:516-556`) previews tool effects, not queue outcomes.
- Plan-to-queue needs a join from plan intentions to `context.workOrders`; neither the plan panel (`finance-desk.tsx:698-828`) nor `TurnContext` carries it (`protocol.ts:4723-4788`).
- Redaction: enterprise ids and order ids are internal; show the enterprise name and a short order reference, never raw ids as the accessible name.

## Accessibility

- Priority is a number plus a word (Urgent, High, Normal, Low) with an icon; enterprise tags carry icon + name. Today the badge is number-only (`work-orders-desk.tsx:312`).
- The queue is keyboard navigable with row actions in a context menu, and drag-to-reorder has move up/down equivalents. Today it is a list with `<details>` (`work-orders-desk.tsx:296-352`), so there is no row action path.
- Ages read as "6 days", not raw ticks; wait bars include the number in text. `fairness.waitTicks` is currently printed as ticks (`work-orders-desk.tsx:318-322`).
- Reduced motion: no reorder animation; the changed row is outlined. The juice policy caps decision surfaces at level 1 (`src/_astro/src/game/juice.ts:6-16`).
- Names match visible content: an order's accessible name includes enterprise and priority word, and a preemption entry reads both order names, not an arrow alone.
- At 360 px lanes stack with sticky headings and no horizontal scroll; priority and pause actions are 44 px targets. The current list has no explicit targets. Axe cleanliness is `unverified static` until run.
- Live results are announced politely; the toaster is the existing channel (`src/_astro/src/components/common/toaster.tsx`).

## Player mental model and learnability

- **Prerequisites:** the student knows a work order is and that one crew does one job at a time; the capacity pips teach the second (`work-orders-desk.tsx:180-206`).
- **Likely misconception:** a high-priority enterprise always wins, so the other never runs. The fairness readout's threshold sentence is the correction (`work-orders-desk.tsx:340-346, 361-364`).
- **First success:** raising a small enterprise's order and seeing it dispatched without breaking the harvest - currently impossible without a reorder control.
- **Teaching order:** queue -> priority word -> preemption -> fairness -> plan-to-queue.
- **Safe practice:** the session-start practice flag (`src/_astro/src/islands/PlayScreen.tsx:501-507`) can host a two-enterprise, no-weather-pressure seed; no such scenario exists today.

## Usability risks

- **A low-priority enterprise is silently starved** - prevention: Waiting-long lane and fairness row; recovery: bump action and an explanation of the blocker. Today the count strip exists but no bump action (`work-orders-desk.tsx:356-379`).
- **Preemption looks like a lost order** - prevention: displaced order in the ticker with preserved age; recovery: Resume and a journal link. Today there is no ticker.
- **The plan is assumed to be the queue** - prevention: plan panel splits intentions from queued orders; recovery: Send to queue with preview. No split exists (`finance-desk.tsx:698-828`).
- **Trust risk: dispatch counts look larger than settled work** - prevention: a reconcile view linking each dispatch to its ticket (`protocol.ts:1456-1474`); recovery: open the settlement.
- **A paused order is a dead row with no reason** - prevention: reason on the row and in its menu; recovery: Resume with the reason kept in the journal. The desk has a separate paused list only (`work-orders-desk.tsx:382-`).
- **A wait bar without a number reads as zero** - prevention: every bar carries its day count in text; recovery: the fairness readout gives the exact value. Today waits are tick counts in small text (`work-orders-desk.tsx:318-322`).
- **Local reorder implies control the engine does not give** - prevention: the preview is an engine dry run, not a local sort; recovery: a clear "engine kept your order" line. The current `queueRows` is explicitly a local mirror (`work-orders-desk.tsx:73-77`).

## Emotional experience and pacing

- **Before:** managerial eagerness with a worry that one enterprise will eat everything.
- **During:** the pleasure of tuning priorities and watching the queue respond; decision surfaces stay at level 1 (`juice.ts:6-16`).
- **After:** confidence in the crew and the plan; the suspicion of a hidden queue is gone.
- **Peak and ending:** the peak is a preemption that saves a harvest while the small enterprise still runs that week; the ending is a fairness readout with no red row. Remove the feeling of being second-guessed by a hidden queue.
- **Today:** the desk's own copy ("internal comparator is not published", "preemption reason is only the queue note") produces the opposite feeling - legible but invisible causality.

## Juice and feedback moments

- **Order dispatched** (level 2): a card slides from Queued to In progress with the crew name attached and the enterprise tag visible; reduced motion: instant move with a 120 ms outline; sound: short dispatch click, opt-in.
- **Preemption explained** (level 2): the ticker entry expands with an arrow from the urgent order to the displaced one and the words "progress kept"; reduced motion: static arrow and text; sound: none.
- **Fair week** (level 3): at week's end the fairness readout stamps "Every enterprise ran" with each enterprise's settled orders; reduced motion: static stamp; sound: quiet chime, opt-in. Manual and AI cap this at 1-0 (`juice.ts:6-16`).

## Open questions

- Is strict priority ever correct, or should the default be fair-share with urgency as a boost? The current desk mirrors the engine's priority value (`work-orders-desk.tsx:73-85`).
- How long should an enterprise wait before the UI calls it out? The engine publishes a starvation threshold in ticks (`protocol.ts:4649`).
- Should the player be allowed to pin a "never preempt" order, and what does that do to fairness? No pin field exists.
- Does showing the starvation threshold in ticks help or hurt a student who thinks in days (`work-orders-desk.tsx:318-322`)?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name. **Partial** - labels are humanised, but no reorder task exists.
- [ ] Every expensive or irreversible action has a preview and confirmation. **Unmet** - no priority preview (`action-dialog.tsx:474-506` is generic).
- [ ] The result is visible in the journal/inbox and inspectable. **Partial** - paused reasons exist, no dispatch/preemption receipt.
- [ ] Every queued order shows enterprise, priority and age before dispatch. **Partial** - enterprise and number exist, age is in ticks (`work-orders-desk.tsx:309-322`).
- [ ] A low-priority order eventually dispatches under a fixed seed, or the UI explains why not. **Partial** - the threshold rule is explained (`work-orders-desk.tsx:340-346`), no per-order proof.
- [ ] A preemption returns the displaced order with age and progress preserved and visible. **Unmet** - no preemption field (`work-orders-desk.tsx:345-346`).
- [ ] The fairness readout reconciles submitted, dispatched and still-waiting orders. **Unmet** - only count and longest wait (`work-orders-desk.tsx:366-377`).
- [ ] The priority preview names every mover and preempted order before the change. **Unmet**.
- [ ] A paused order shows its reason and Resume on the same row. **Unmet** - separate paused list (`work-orders-desk.tsx:382-`).
- [ ] Each dispatch and preemption links to its settlement receipt. **Unmet** - receipts exist but are unlinked (`protocol.ts:1456-1474`).
- [ ] Priority is number + word and ages are in days. **Unmet** - number-only and ticks.
- [ ] At 360 px lanes stack with sticky headings, targets are 44 px and axe is clean. **Unmet** - plain list, no targets.
- [ ] A test would fail if a low-priority enterprise starved under a fixed seed. **Unmet on the client** - no assertion against a published fairness outcome.

## Core dependencies (out of scope)

- The scheduler's comparator, preemption rules and aging policy are engine-owned; the UI displays decisions and never re-ranks locally (`work-orders-desk.tsx:73-77, 333-338`).
- Per-enterprise attribution must be carried in engine state; the view already has `enterpriseId` when available (`protocol.ts:4638-4639`).
- Real dispatch and settlement counts are engine values; projections are labelled estimates.
- A priority-change dry run, a dispatch event stream and plan-to-queue join are server capabilities not present today (`action-dialog.tsx:516-556` is a generic tool dry run).
- Any value the engine does not publish keeps an honest "not published" state instead of a UI estimate (`work-orders-desk.tsx:203-205`).
