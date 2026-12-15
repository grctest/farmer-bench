# Fair queue across enterprises - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/interaction/02-shared-scheduler-arbiter-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Work orders desk already shows the queue with enterprise tags, priority and fairness ages and names the starvation threshold, but there is no dispatch ticker, preemption receipt, priority preview, plan-to-queue split or per-enterprise fairness verdict.

## What the prompt asks for

- **One queue, many owners:** every work order carries the enterprise that asked for it, so the player can tell who is waiting.
- **Priority with fairness:** urgent work goes first, but low-priority enterprise orders still make progress.
- **Visible preemption:** when a higher-priority order takes the crew, the displaced order is shown, not silently dropped.
- **Plan to queue:** the whole-farm plan's intentions become real queued orders the player can inspect.
- **Honest starvation signal:** if an enterprise has had nothing dispatched for a long time, the player is told, with the reason.
- **Reconciled completions:** each finished order posts to the ledger and is credited back to its enterprise.
- **Where it appears:** the Work queue board grouped by enterprise and sortable by priority, the dispatch ticker, enterprise waiting badges, the plan panel, and a journal line per dispatch or preemption; Manual's scheduler group (submit, reorder, pause, resume) and a queue table with enterprise, priority, age and state; the AI cockpit's per-order outcome including preemption.
- **Screens:** three lanes (In progress, Queued, Waiting long), a priority preview of the top five with a "what moves" arrow, a last-ten dispatch ticker, a fairness readout per enterprise, a plan panel with queued/not-yet-queued split, and an empty state.
- **Never hide:** a paused order's reason, a cancelled order's sunk cost, or an order queued with no qualified operator.
- **Estimates vs settled:** projected completion is labeled "estimate"; dispatch and settlement come from the engine.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Queue with enterprise attribution | partial | partial | partial | Every order line and queue row shows `enterpriseId` when the engine attributed one (`work-orders-desk.tsx:121-123`, `311-313`; `protocol.ts:4086-4087`); rows are grouped by status, not enterprise (`work-orders-desk.tsx:59-70`, `280-290`) |
| Priority shown and explainable | partial | partial | partial | Priority chip on each order (`work-orders-desk.tsx:126`, `314`); "Why this order?" explains priority, due day, id and that the comparator is not published (`work-orders-desk.tsx:330-351`) |
| Fairness / aging visible | partial | no | partial | Queue wait in ticks and longest-waiting badge (`work-orders-desk.tsx:320-329`); fairness-by-enterprise counts and max wait (`358-382`); engine publishes `fairness` with the 40-tick starvation threshold (`observe-views.ts:4857-4865`, `scheduler/work-orders.ts:1719-1765`) |
| Starvation verdict per enterprise | no | no | no | Only counts and max wait are listed (`work-orders-desk.tsx:368-380`); no "hasn't run in N days" sentence and no last-dispatch time |
| Dispatch ticker / preemption receipt | partial | partial | partial | Paused orders carry the engine note "preempted by higher-priority order ..." (`scheduler/work-orders.ts:1695-1706`) in the paused rail (`work-orders-desk.tsx:384-456`); no dispatch history exists on the wire |
| Preserved age/progress after preemption | no | no | no | The note does not keep the displaced order's age as a displayed value, and no ticker expands a preemption |
| Priority change with preview | no | partial | no | `reorder_work_order` sets an integer priority with no bound (`scheduler.ts:548-620`); it is reachable only as a generic specialist action if available (`action-catalog.ts:2637-2680`) |
| Pause / resume with reason | partial | partial | partial | `pause_work_order` takes a reason (`scheduler.ts:448-497`), `resume_work_order` exists (`scheduler.ts:1311`); the paused rail shows status and days but not the pause reason itself (`work-orders-desk.tsx:13-23`, `384-456`) |
| Plan to queue split | partial | no | no | The Plan tray batches calls into one round (`plan-tray.tsx:35-127`, `plan.ts:128-131`); `farmPlanDesk` is defined but unused (`desk-views.ts:146-150`) |
| Reconciled completions to ledger | partial | partial | partial | Coverage receipt (`work-orders-desk.tsx:458`), settlement receipts (`protocol.ts:1406-1417`) and the inbox exist; no dispatch-to-settlement link |
| Age in days, not ticks | no | no | no | Ages print as "waited N ticks" (`work-orders-desk.tsx:323`, `377`) |
| Waiting-long lane | no | no | no | Only paused/overdue orders have a rail (`work-orders-desk.tsx:384-456`) |
| Fairness readout reconciles submitted/dispatched/waiting | partial | no | partial | Counts come only from the current queue (`work-orders-desk.tsx:235-250`); no submitted or dispatched totals |
| Estimates labelled | partial | partial | partial | Due day is exact, progress is a percent bar (`work-orders-desk.tsx:92-108`); no projected completion estimate |
| Empty state | yes | yes | partial | "No open work orders" (`work-orders-desk.tsx:274-277`) |

Legend: **yes** = the surface carries the requirement; **partial** = a fragment or raw field exists; **no** = absent.

## Gaps

- **No dispatch history.** The protocol publishes no dispatch or preemption log (`grep dispatch protocol.ts` finds only the session status word, `protocol.ts:975`), so the ticker of the last ten dispatches cannot be built from current data.
- **Per-enterprise fairness is a partial view.** The desk aggregates only queued orders that already carry a `fairness` slice (`work-orders-desk.tsx:235-250`); it has no submitted/dispatched totals, no last-dispatch day and no verdict, so "Bees have not run in 9 days" cannot appear.
- **Preemption is a pause note, not a receipt.** The note is written by the engine (`scheduler/work-orders.ts:1701`) and shown in the paused rail, but no entry names who displaced whom, keeps the displaced order's age visible, or links a resume action on the same row.
- **The queue order is re-derived locally.** `queueRows` sorts by priority, due day and id on the client (`work-orders-desk.tsx:72-90`) while the engine's comparator is separate (`scheduler/work-orders.ts:1745-1765`); the copy admits this, but two different orders are possible and there is no "engine order" toggle.
- **No priority preview.** A priority change is a bare integer field in a generic form; nothing shows which order would be overtaken or whether work in progress would be preempted.
- **Plan is not queue.** The Plan tray is a call batch, and the whole-farm plan view is unused (`desk-views.ts:146-150`); there is no queued/not-yet-queued split.
- **Ages are ticks.** The player reads "waited 40 ticks" instead of "6 days" (`work-orders-desk.tsx:323`).
- **No waiting-long lane and no bump action.** A starved enterprise gets no amber card, no bump, and no "why" explanation beyond a static threshold sentence (`work-orders-desk.tsx:363-367`).
- **Pause reason is not on the row.** `pausedOrderRows` reads status, paused days, overdue days and TTL but not the paused reason (`work-orders-desk.tsx:13-23`, `26-57`), even though `order.pausedReason` is published (`protocol.ts:4081`).

## Proposed UX

- **Work queue board (Crew tray, replacing the current status block):** three lanes - In progress, Queued, Waiting long - with a group-by toggle (enterprise / status). Each card shows an enterprise icon and name, the order operation, a priority word plus number (Urgent, High, Normal, Low), age in days, assigned crew or machine, and a one-word state.
- **Order row actions:** Raise priority, Pause (with a reason picker), Resume, Cancel, each inline and 44 px; a paused row keeps its reason and a Resume on the same row.
- **Priority preview:** after a change, a mini-list of the top five orders with an arrow from the old position to the new, the displaced order named with its enterprise, and a warning when the change would starve another enterprise. Confirm applies it.
- **Dispatch ticker:** the last ten dispatches with enterprise tags and phase; a preemption entry expands to show the displaced order, its kept age and progress, and a Resume now link.
- **Fairness readout:** one row per enterprise - submitted, dispatched, still waiting, longest wait in days, last dispatch day - with a plain verdict ("Bees have not run in 9 days") and a Bump it or Why? action.
- **Plan panel:** the plan's intentions split into Queued and Not yet queued, with a Send to queue action that previews the orders it will create.
- **Empty state:** "No work queued. Send a plan or submit a single order."
- **Primary flow:** read the queue and fairness -> change a priority with preview -> confirm -> read the dispatch ticker entry -> inspect the settlement receipt.

## Data and server needs

- Publish a bounded dispatch ledger slice: the last N dispatches with order id, enterprise id, phase, crew/machine, timestamp, and for a preemption the displaced order id, its age at displacement and any preserved progress.
- Extend `WorkOrderView` (`protocol.ts:4072-4121`) or a fairness view with per-enterprise `submitted`, `dispatched`, `waiting`, `longestWaitTicks` and `lastDispatchDay`.
- Expose the pause reason on the carryover row (`work-orders-desk.tsx:13-23`) and a resume action id.
- Expose the engine's queue order or a "sorted by the engine" stamp so the local sort (`work-orders-desk.tsx:72-90`) can never disagree silently.
- Link each dispatch/preemption entry to its settlement receipt id (`protocol.ts:1406-1417`).
- Publish the priority band (the prompt says 1-5) so the form can bound the integer (`scheduler.ts:548-620` currently accepts any integer).

## Accessibility

- Priority is a number plus a word (Urgent, High, Normal, Low), never colour alone; enterprise tags carry an icon and a name.
- The queue is keyboard navigable with row actions in a menu; drag-to-reorder, if added, has move-up/move-down equivalents.
- Ages read as "6 days"; wait bars always include the number in text.
- Reduced motion: no reorder animation; the list settles and the changed row is outlined.
- Plain copy: "starvation" is shown as "hasn't run in a while".
- 360 px: the three lanes stack with sticky headings and no horizontal scroll; priority and pause actions are 44 px targets.
- Names match visible content: an order's accessible name includes its enterprise and priority word, and a preemption entry reads both orders' names rather than an arrow alone.

## Player mental model and learnability

- **Prerequisites:** the student knows what a work order is and that one crew can do one job at a time.
- **Likely misconception:** a high-priority enterprise always wins, so the other can never run; the fairness readout must show low-priority orders still progressing.
- **First success:** raising a small enterprise's order and seeing it dispatched without breaking the harvest.
- **Teaching order:** queue -> priority -> preemption -> fairness -> plan-to-queue.
- **Safe practice:** Practice mode with two small enterprises and no weather pressure, so priorities can be tried without a loss.

## Usability risks

- **A low-priority enterprise is silently starved** - prevention: the fairness readout and Waiting long lane; recovery: a Bump action and an explanation of what was blocking it.
- **Preemption looks like a lost order** - prevention: the displaced order appears in the ticker with its kept age; recovery: a Resume action and a journal link.
- **The plan is assumed to be the queue** - prevention: the plan panel separates intentions from queued orders; recovery: a Send to queue action with a preview.
- **Dispatch counts look larger than settled work** - prevention: every dispatch links to its settlement receipt; recovery: a reconcile view of dispatched vs settled.
- **A paused order is a dead row with no reason** - prevention: the pause reason on the row and in its menu; recovery: Resume with the reason kept in the journal.
- **A wait bar without a number is read as zero** - prevention: every bar carries its day count in text; recovery: the fairness readout gives the exact value.

## Emotional experience and pacing

- **Before:** managerial eagerness, with a worry that one enterprise will eat everything.
- **During:** the pleasure of tuning priorities and watching the queue respond.
- **After:** confidence in the crew and the plan; the suspicion that the game is unfair is gone.
- **Peak and ending:** the peak is a preemption that saves a harvest while the small enterprise still gets served that week; the ending is a fairness readout with no red row. Remove the feeling of being second-guessed by a hidden queue.

## Juice and feedback moments

- **Order dispatched** (level 2): the card slides from Queued to In progress with the crew name attached and the enterprise tag staying visible; reduced motion: instant move with a 120 ms outline; sound: short dispatch click, opt-in.
- **Preemption explained** (level 2): the ticker entry expands with an arrow from the urgent order to the displaced one and the words "progress kept"; reduced motion: static arrow and text; sound: none.
- **Fair week** (level 3, earned): at week's end the fairness readout stamps "Every enterprise ran" with each enterprise's settled orders; reduced motion: static stamp; sound: quiet chime, opt-in.

## Open questions

- Is strict priority ever correct, or should the default be fair-share with urgency as a boost?
- How long should an enterprise wait before the game calls it out - one week, two, or by enterprise size?
- Should the player be allowed to pin one order as "never preempt", and what does that do to fairness?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Every queued order shows its originating enterprise, priority and age before dispatch.
- [ ] A low-priority enterprise order eventually dispatches under a fixed seed, or the UI explains exactly why it cannot.
- [ ] A preemption returns the displaced order to the queue with its age and any progress preserved and visible.
- [ ] The fairness readout per enterprise reconciles submitted, dispatched and still-waiting orders.
- [ ] The priority preview names every order that moves and every order that would be preempted before the change is applied.
- [ ] A paused order shows its reason and a resume action on the same row.
- [ ] Each dispatch and preemption entry links to its settlement receipt.
- [ ] The queue at 360 px has no horizontal overflow and keeps lane headings visible.
- [ ] A test would fail if a low-priority enterprise starved under a fixed seed.

## Core dependencies (out of scope)

- The scheduler's comparator, preemption rules and aging policy are engine-owned (`scheduler/work-orders.ts:1662-1765`); the UI displays their decisions and never re-ranks locally.
- Per-enterprise attribution already exists on orders (`protocol.ts:4086-4087`); submitted/dispatched totals and a dispatch ledger slice are engine work.
- Real dispatch and settlement counts are engine values; the UI shows them verbatim and marks projections as estimates.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
