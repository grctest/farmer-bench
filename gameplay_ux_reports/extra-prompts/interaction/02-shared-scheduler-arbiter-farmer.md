# Fair queue across enterprises - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/interaction/02-shared-scheduler-arbiter-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the scheduler already attributes orders to enterprises, sorts fair-share, rotates a starved enterprise and records preemptions, but the dashboard shows only a raw work-order list and a machine-dossier queue, with no Work queue board, dispatch ticker or fairness readout.

## What the prompt asks for

- **One queue, many owners:** every work order carries the enterprise that asked for it, so the player can tell who is waiting.
- **Priority with fairness:** urgent work goes first, but low-priority enterprise orders still make progress instead of waiting forever.
- **Visible preemption:** when a higher-priority order takes the crew, the displaced order is shown, not silently dropped.
- **Plan to queue:** the whole-farm plan's intentions become real queued orders the player can inspect.
- **Honest starvation signal:** if an enterprise has had nothing dispatched for a long time, the player is told, with the reason.
- **Reconciled completions:** each finished order posts to the ledger and is credited back to its enterprise.
- **Where it appears:** Guided Farm's Work queue board, dispatch ticker, enterprise waiting badges, plan panel and journal lines; Manual's scheduler tool group and queue table; the AI cockpit's per-order dispatch outcome.
- **Core loop:** notice per-enterprise groups -> set a priority and see where it lands -> confirm with orders ahead and preemption preview -> read the dispatch ticker -> plan from the fairness line.
- **Screens:** three lanes (In progress, Queued, Waiting long) with enterprise icon, order name, priority, age and crew; priority preview; last-ten dispatch ticker; fairness readout with a plain verdict; plan queued/not-yet split; empty state.
- **Never hide:** a paused order's reason, a cancelled order's sunk cost, or an order queued with no qualified operator.
- **Estimates vs settled:** projected completion is labelled an estimate; dispatch and settlement are engine values.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Orders carry enterprise identity | partial | partial | no | `enterpriseId` is in the work-order observation (`observe-views.ts:4208-4210`) but is not shown anywhere; `PlayScreen` lists orders as raw summaries (`PlayScreen.tsx:558-563`, `:1114-1145`) |
| Queue view grouped by enterprise | no | no | no | No grouping or filter exists; the entity list truncates at 20 (`PlayScreen.tsx:1136`) |
| Priority visible and editable | partial | partial | no | Priority is a number in the machine dossier queue (`machine-dossier.ts:471-560`); `reorder_work_order` and pause/resume exist as tools (`scheduler.ts:440-560`) but are not in the Guided catalog |
| Fair-share ordering across enterprises | no | no | no | Implemented engine-side as round-robin within a priority (`work-orders.ts:1489-1560`); the UI sorts by priority and due day only (`machine-dossier.ts:500-504`) |
| Starvation rotation | no | no | no | `STARVATION_WAIT_TICKS = 40` and `selectNextQueuedOrder` (`work-orders.ts:1677-1710`); no signal reaches the player |
| Visible preemption | no | no | no | The engine marks the displaced order paused and stale with a reason (`work-orders.ts:1636-1645`); the UI shows only a paused status word |
| Preemption keeps age/progress | no | no | no | Preserved engine-side; no view exposes the preserved age or progress after preemption |
| Plan to queue | no | no | no | The plan tray is a local batch of calls (`plan-tray.tsx:35-122`), not a persistent queue; `record_farm_plan` has no UI (`farm-plan.ts:22-40`) |
| Fairness readout per enterprise | no | no | no | `longestWaitingQueued` and `queueWaitTicks` exist (`work-orders.ts:1648-1680`) but the observation publishes no age field |
| Dispatch ticker | no | no | partial | AI cockpit log stream shows tool calls (`AIScreen.tsx` log view); no per-order enterprise/preemption entries |
| Paused reason and no-operator state | partial | partial | no | `pausedReason` and gate fields are observed (`observe-views.ts:4182-4215`); only summarized in the dossier (`machine-dossier.ts:510-540`) |
| Reconcile dispatch to settlement | no | no | no | Journal and ledger entries exist separately; nothing links a dispatched order to its posted result |
| Empty state | partial | partial | no | "No work orders." (`PlayScreen.tsx:561-563`) |

Legend: **yes** = the surface carries the requirement; **partial** = a fragment or raw data exists; **no** = absent.

## Gaps

- Enterprise attribution is observed (`observe-views.ts:4208-4210`) but never surfaced. The Guided farm has no enterprise tag, badge or lane, so "who is waiting" is invisible.
- There is no Work queue board. The only queue-like UI is the machine dossier's per-machine list (`machine-dossier.ts:471-560`), which is sorted differently from the dispatcher (priority then due day, not fair-share) and cannot show cross-enterprise fairness.
- Age is not published. `WorkOrderObservation` carries priority, dueDay, status and progress, but not `createdTick`, so `queueWaitTicks` and the 40-tick starvation rule (`work-orders.ts:1648-1710`) cannot be explained to the player.
- Preemption is recorded in engine state (`work-orders.ts:1636-1645`) but not in any view: no displaced-order entry, no preserved age, no resume action in context.
- The plan tray is a one-shot batch (`plan-tray.tsx:35-122`), so the prompt's "plan to queue" has no representation; the whole-farm plan tools (`farm-plan.ts:22-105`) are not wired to the dashboard.
- No dispatch ticker and no fairness verdict exist; `capacity` in the observation only counts active/queued/paused (`observe-views.ts:4667-4675`).
- Priority controls live in Manual's tool browser as `reorder_work_order` (`scheduler.ts:534`), with no row-level control and no "what moves" preview.
- The AI cockpit's log stream has no structured order events, so it cannot say which order was preempted for which.

## Proposed UX

- **Work queue board (Farm board card or Office > Crew):** three lanes - In progress, Queued, Waiting long. Each card: enterprise icon + name, order operation, priority as a number plus a word (Urgent, High, Normal, Low), age in days, assigned machine or hand, and progress for active orders.
- **Priority control:** a row menu with Raise, Lower, Pause and Resume. A small preview above the list shows the top five orders after the change, a "what moves" arrow, and an amber note when the change would starve another enterprise.
- **Dispatch ticker:** the last ten dispatches with enterprise tags. A preemption entry expands into an arrow from the urgent order to the displaced one, with "progress kept: 2 days" and a Resume action.
- **Fairness readout:** one row per enterprise - submitted, dispatched, still waiting, longest wait - plus a plain verdict ("Bees have not run in 9 days because no operator is qualified"). A bump action appears on any amber row.
- **Plan panel:** the recorded plan's intentions split into "queued" and "not yet queued", with a Send to queue action and a preview of the resulting orders.
- **Completion reconciliation:** a dispatched order's ticker entry links to its settlement receipt and journal line.
- **Empty state:** "No work queued. Send a plan or submit a single order."
- **Primary flow:** open the queue -> read the groups and the oldest order -> raise a small enterprise's priority -> read the preview and the starvation warning -> confirm -> watch the ticker dispatch or preempt -> read the fairness line -> plan the next submission.

## Data and server needs

- Publish `createdTick` (or `ageDays`) and `preemptedBy` / `preemptedAtTick` on each `WorkOrderObservation` (`observe-views.ts:4182-4215`), plus `progressKeptPct` for a resumed order.
- Publish the scheduler's fairness constants (starvation wait, bump cap, auto-cancel horizon) as read-only context so the UI explains engine decisions instead of inventing thresholds (`work-orders.ts:1677-1710`, `carry-over.ts:117-130`).
- Add a dispatch event projection with `orderId`, `enterpriseId`, `operation`, `phase`, `crewOrMachine`, `outcome` and, for a preemption, `displacedOrderId` and preserved age/progress.
- Add a per-enterprise fairness aggregate (submitted, dispatched, waiting, longest wait, last dispatch day) - engine-owned so the UI never re-ranks locally.
- Expose `record_farm_plan` / `get_farm_plan_status` results in a plan panel, with a queued/not-queued split.
- Add `reorder_work_order`, `pause_work_order`, `resume_work_order` and `get_action_capacity` to the Guided catalog, and a row-context menu in Manual.
- Map scheduler error codes and gate reasons to plain copy in `language.ts`.
- Keep seed redaction unchanged.

## Accessibility

- Priority is a number plus a word, never colour alone; enterprise tags carry an icon and a name.
- The queue table is keyboard navigable with row actions in a context menu; drag-to-reorder is optional and has Move up / Move down equivalents.
- Ages read as "6 days", not a raw tick count; wait bars repeat the number in text.
- Reduced motion: no reorder animation - the list settles and the changed row is outlined (`global.css:216-227`).
- Plain copy: "starvation" is shown as "hasn't run in a while"; "preemption" as "was set aside".

## Player mental model and learnability

- **Prerequisites:** the student knows what a work order is and that one crew can do one job at a time.
- **Likely misconception:** a high-priority enterprise will always win, so the other can never run. The fairness readout must show low-priority orders still progressing.
- **First success:** raising a small enterprise's order and seeing it dispatch without breaking the harvest.
- **Teaching order:** queue -> priority -> preemption -> fairness -> plan-to-queue.
- **Safe practice:** Practice mode with two small enterprises and a seed with no weather pressure, so priorities can be experimented with without a loss.

## Usability risks

- **A low-priority enterprise is silently starved** - prevention: the Waiting long lane and the fairness readout surface it; recovery: a bump action and an explanation of what was blocking it.
- **Preemption looks like a lost order** - prevention: the displaced order appears in the ticker with its preserved age and progress; recovery: a Resume action and a journal link.
- **The plan is assumed to be the queue** - prevention: the plan panel separates intentions from queued orders; recovery: a Send to queue action with a preview.
- **Trust risk: dispatch counts look larger than settled work** - prevention: every dispatch links to its settlement receipt; recovery: a reconcile view showing dispatched vs settled.

## Emotional experience and pacing

- **Before:** managerial eagerness, with a worry that one enterprise will eat everything.
- **During:** the pleasure of tuning priorities and watching the queue respond.
- **After:** confidence in the crew and the plan; the suspicion that the game is unfair is gone.
- **Peak and ending:** the peak is a preemption that saves a harvest while the small enterprise is still served that week; the ending is a fairness readout with no amber row. Remove the feeling of being second-guessed by a hidden queue.

## Juice and feedback moments

- **Order dispatched** (level 2): the card slides from Queued to In progress with the crew name attached and the enterprise tag staying visible; reduced motion: instant move with a 120 ms outline; sound: short dispatch click, opt-in.
- **Preemption explained** (level 2): the ticker entry expands with an arrow from the urgent order to the displaced one and the words "progress kept"; reduced motion: static arrow and text; sound: none.
- **Fair week** (level 3): at week's end the fairness readout stamps "Every enterprise ran" with each enterprise's settled orders; reduced motion: static stamp; sound: quiet chime, opt-in.

## Open questions

- Is strict priority ever correct, or should the default be fair-share with urgency as a boost?
- How long should an enterprise wait before the game calls it out - one week, two, or by enterprise size?
- Should the player be able to pin one order as "never preempt", and what does that do to fairness?
- Which enterprise should a field-only order belong to when `enterpriseId` is absent and `fieldId` is the fallback?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Every queued order shows its originating enterprise, priority and age before dispatch.
- [ ] A low-priority enterprise order eventually dispatches under a fixed seed, or the UI explains exactly why it cannot.
- [ ] A preemption returns the displaced order to the queue with its age and any progress preserved and visible.
- [ ] The fairness readout per enterprise reconciles submitted, dispatched and still-waiting orders.

## Core dependencies (out of scope)

- The scheduler's comparator, preemption rules and aging policy are engine-owned; the UI displays their decisions and never re-ranks locally.
- Per-enterprise attribution of work orders must be carried in engine state for the queue and fairness readout.
- Real dispatch and settlement counts are engine values; the UI shows them verbatim and marks projections as estimates.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-04-information-integrity-interaction-validity.md`.
- **Delivered since the report** (wave run, per the area plan): evidence drawer, release panel + `GET /release`, integrity and run-verify tabs (Boundaries/Records/Money), info workbench, scheduler fairness.
- **Still open:**
  - Enterprise attribution is observed (`observe-views.ts:4208-4210`) but never surfaced. The Guided farm has no enterprise tag, badge or lane, so "who is waiting" is invisible.
  - There is no Work queue board. The only queue-like UI is the machine dossier's per-machine list (`machine-dossier.ts:471-560`), which is sorted differently from the dispatcher (priority then due day, not fair-share) and cannot show cross-enterprise fairness.
  - Age is not published. `WorkOrderObservation` carries priority, dueDay, status and progress, but not `createdTick`, so `queueWaitTicks` and the 40-tick starvation rule (`work-orders.ts:1648-1710`) cannot be explained to the player.
  - Preemption is recorded in engine state (`work-orders.ts:1636-1645`) but not in any view: no displaced-order entry, no preserved age, no resume action in context.
  - The plan tray is a one-shot batch (`plan-tray.tsx:35-122`), so the prompt's "plan to queue" has no representation; the whole-farm plan tools (`farm-plan.ts:22-105`) are not wired to the dashboard.
  - No dispatch ticker and no fairness verdict exist; `capacity` in the observation only counts active/queued/paused (`observe-views.ts:4667-4675`).
  - Priority controls live in Manual's tool browser as `reorder_work_order` (`scheduler.ts:534`), with no row-level control and no "what moves" preview.
  - The AI cockpit's log stream has no structured order events, so it cannot say which order was preempted for which.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
