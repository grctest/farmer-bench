# Overhead reserve and capacity - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/operations/11-overhead-reserve-capacity-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine derives the reserve-adjusted crew hours, truck bounds and queue behaviour, and the Work Orders desk now shows slot pips and queue depth, but no surface shows the crew-hour bar, the reserve slice, per-phase boards, truck bound/free pips or the bind-or-queue footer the prompt is built around.

## What the prompt asks for

- A Capacity board at the top of Work Orders with a crew-hour bar split into "work" and "reserve" and a caption like "12 h total - 3 h reserve = 9 h schedulable".
- Truck-slot pips with a bound count ("1 of 2 bound") and the order holding each slot.
- A four-phase selector, each phase with its own board.
- A reserve popover explaining what the reserve pays for and how it was derived.
- An order-dialog footer that repeats the binding limit and says "will bind" or "will queue" with the deciding number.
- An overload queue listing orders stopped by a bound, with the reason and the phase they wait for.
- Hiring or dismissing crew updates the live numbers and the true schedulable gain, with the baseline overridden by live state.
- Honest "not available" states for any capacity number the engine cannot compute.
- The student learns what an operating reserve is and why a farm keeps one.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Crew-hour total, reserve and schedulable hours | no | partial | partial | `CapacityBoard` states the crew-hour bar and reserve are not published (`work-orders-desk.tsx:203-206`); `get_action_capacity` returns `crewHours`, `overheadReserveHours`, `availableCrewHours` and `schedulableCrew` (`scheduler.ts:268-295`) but only through the specialist tool |
| Reserve deducted before dispatch | yes (engine) | yes (engine) | yes (engine) | `overheadReserveHoursForState` (`capacity.ts:533-564`), `reservePhaseShareHours` (`:602-613`), `availableCrewHours` (`:616-628`), `crewHoursAfterReserves` (`:635-651`) |
| Reserve explained to the player | no | no | no | No overhead-reserve entry in `glossary.ts` (the only "Reserve" is money, `:831-836`); no reserve copy in `hints.ts` or `suggestions.ts` |
| Truck-slot pips, bound and free | partial | partial | partial | `CapacityView.serviceableTrucks` is the only truck number (`protocol.ts:3878`), read from `observe-views.ts:5349-5351`; dispatch counts and gates slots in `scheduler/index.ts:523-540,828-868`, but neither bound nor free is projected |
| Per-phase selector | no | no | no | `get_action_capacity` reads `state.clock.phase` with no phase argument (`scheduler.ts:196-198,211-212`); the board has no phase tabs |
| Bind-or-queue footer in the order dialog | no | no | no | `ActionDialog` has no capacity footer (`action-dialog.tsx`), and `dry_run` is skipped by the dialog input builder (`action-catalog.ts:2383`) even when a tool accepts it |
| Queue under overload with a reason | partial | partial | partial | Dispatch queues rather than over-binds (`scheduler/index.ts:828-868`); the desk lists queued orders with priority, due day and fairness (`work-orders-desk.tsx:293-356`) but not the bound that stopped them |
| Hire/dismiss changes the numbers | no | no | no | `WorkforcePanel` lists headcount, skill, wage, fatigue and morale (`workforce-panel.tsx:87-155`) with no hour or reserve effect |
| Live state overrides the baseline | partial | partial | partial | `capacityResourcesForState` prefers live crew, machines and trucks (`capacity.ts:362-421`), but no surface labels a number "live" or "baseline" |
| Honest unavailable state | partial | partial | partial | The board says "not published" for the reserve (`work-orders-desk.tsx:203-206`), but `numberOr(..., 0)` fills missing slots with zero (`observation.ts:5091-5096`) |

Legend: yes = present and complete; partial = present but incomplete, generic, or only on another surface; no = absent.

## Gaps

- The `CapacityView` projection is six scalars - `active`, `queued`, `paused`, `machineSlots`, `crewSlots`, `serviceableTrucks` (`protocol.ts:3871-3879`) - so the reserve, schedulable crew hours, truck bound/free and per-phase figures can never reach the board even though `get_action_capacity` computes them.
- `observation.ts:5091-5096` coerces missing capacity fields to `0`, so a partially published observation reads as "zero crew slots" instead of "not available".
- The Capacity board (`work-orders-desk.tsx:152-219`) draws pips for total slots only; the pip helper is passed the same count twice (`:184-192`), so it cannot show bound versus free.
- There is no phase selector anywhere: the phase is a badge on the Day Clock, and the capacity tool always reports the current phase (`scheduler.ts:211-212`).
- The order dialog (`action-dialog.tsx`) carries no "this phase: 4 h free, this order needs 2 h" line, and the plan tray summary counts chores, calls and rounds only (`plan-tray.tsx:28-60`).
- The overload queue is a generic queued list (`work-orders-desk.tsx:293-356`); it does not say "queued for crew hours" or "queued for a truck slot", and its own explanation admits the scheduler comparator is not published (`:330-351`).
- `get_action_capacity` is an uncurated specialist action (`action-catalog.ts:2657-2689`), so it is reached through the "More chores" disclosure rather than from the board itself.
- No copy anywhere names the reserve as care for chores, repairs and the unexpected, so a student can only read it as a hidden tax.

## Proposed UX

- **Capacity board at the top of Work Orders.** One crew-hour bar with two labelled segments, work and reserve, a caption "12 h total - 3 h reserve = 9 h schedulable - live crew", and truck pips "1 of 2 bound" beside it. The existing slot pips (`work-orders-desk.tsx:168-179`) become the truck row rather than a total-only decoration.
- **Phase tabs.** Morning / Afternoon / Evening / Night as a real tab list; each tab shows its own window hours, reserve share and free slots, and the current phase is announced.
- **Reserve popover.** "The reserve pays for chores, repairs and the unexpected. It is kept out of every phase's schedulable hours. Today: 2 workers + 1 machine + 40 head -> 3 h." The derivation names its inputs and reads as care, not a tax.
- **Order footer.** Under the confirm button: "This phase: 4 h free - this order needs 2 h. It will bind." or "No hours free - it will queue. The reserve is kept for chores." The number that decides it is always shown, and the receipt repeats the same line with the settled result.
- **Truck detail.** Each pip names what holds it ("T-01 - haul #18, returns this phase") and each empty pip says "free"; a bound truck is never invisible.
- **Overload queue.** A collapsed list under the board with position, needed hours, the bound that stopped the order ("crew hours" or "truck slot") and the phase it waits for; each row links to the order.
- **Hire preview.** "Hire Maya: total +8 h, reserve +1 h, schedulable +7 h" before confirm, so the true gain is visible and a hire is never sold as the raw total.
- **Source labels.** Every number carries "live crew" or "baseline default"; uncomputable numbers read "not available" with the reason, never 0 h.
- **Day close recap.** "Planned 7 of 9 h, kept 3 h reserve, used 1 of 2 truck slots."
- **Empty state.** "No crew hired yet. Hire a crew to unlock scheduling."
- Primary flow: read the board -> open an order -> read the footer -> confirm bind or queue -> watch the bar and pips update or the order enter the queue -> plan the next phase around the reserve.

## Data and server needs

- Extend `CapacityView` (`protocol.ts:3871-3879`) with `phase`, `windowHours`, `crewHours`, `reserveHours`, `schedulableCrewHours`, `truckSlots`, `boundTruckSlots`, `freeTruckSlots` and a `source: 'live' | 'baseline'` per figure; map it in `observation.ts:5086-5097` from the capacity block at `observe-views.ts:5341-5352` extended with `crewSlotsAfterReserves` (`capacity.ts:775-788`).
- Publish `capacityTruthView` (`capacity.ts:1075`) so the UI shows the same `dispatchSlots` the scheduler binds and the `governingConstraint` per order.
- Keep the nested `get_action_capacity` payload (`pausedOrders`, apiary and livestock chore capacity, `scheduler.ts:296-331`) in the tool result projection instead of reducing it to primitives.
- Type `WorkOrderView` with `queueReason` (crew hours / truck slot / machine / operator) and `queuePosition` so the overload queue can name its bound.
- Add a dry-run to `start_work_order`/`activate_work_order` so the footer can quote the engine's own bind-or-queue verdict; until then the footer must label its read as an estimate.
- The reserve derivation, truck bounds and binding decision stay engine authority (`capacity.ts`, `scheduler/index.ts`); the UI only displays them.

## Accessibility

- The crew-hour bar has a text equivalent ("9 of 12 h schedulable, 3 h reserve") and never relies on segment width or colour.
- Truck slots are pips plus a count ("1 of 2"), each pip with an accessible name; the pip row is not `aria-hidden` as it is today (`work-orders-desk.tsx:169`).
- Hours and slots use tabular figures with units ("3 h", "9 h"); the phase selector is a tab list with arrow keys and `aria-selected`.
- The reserve popover is focus-managed, dismissible with Escape and announced politely.
- Reduced motion: bars and pips update instantly; no filling animation is required.
- Sound is opt-in: a soft notch when a slot binds and a calm low tone when an order queues.

## Player mental model and learnability

- **Prerequisites:** the student knows crew and machines do the work and that a day has phases.
- **Likely misconception:** "The crew hours I see are the hours I can schedule." The reserve segment and the "9 h schedulable" caption correct it before the first order.
- **First success:** placing an order that binds exactly when the board said it would.
- **Teaching order:** total hours -> reserve -> schedulable -> truck pips -> bind or queue -> overload queue -> planning a day around the reserve.
- **Safe practice:** Practice mode; a queued order can be cancelled and the board returns to its prior state.

## Usability risks

- **Reported capacity exceeds what binds** - prevention: the board reads the scheduler's `dispatchSlots` (`capacity.ts:1075`); recovery: a mismatch report keeps phase and order id, and "Refresh" re-reads live state.
- **The reserve is invisible** - prevention: labelled segment plus popover, repeated in the order footer; recovery: the caption always shows total, reserve and schedulable together.
- **A missing number reads as zero** - prevention: "not available" instead of `0` from `observation.ts:5091-5096`; recovery: the AI cockpit view shows the raw tool payload.
- **Over-ordering silently over-binds** - prevention: dispatch queues (`scheduler/index.ts:828-868`) and the dialog says so; recovery: the overload queue lists every waiting order with its reason.
- **Trust risk - a stale default is shown as live capacity** - prevention: every number is labelled live or baseline; recovery: a refresh action and a mismatch report.

## Emotional experience and pacing

- **Before:** planning - the day's work is ahead and the board reads like a clean desk.
- **During:** clear-eyed constraint while the bar fills; the reserve reads as care for the farm, not a penalty.
- **After:** satisfaction when the plan fits exactly, patience when the queue is honest.
- **Peak and ending:** the peak is a fully bound phase that still keeps its reserve; the ending is the day's capacity recap. Remove the frustration of a hidden limit.

## Juice and feedback moments

- **Slot binds** (level 1): the bar advances one notch and a truck pip clicks; reduced motion: instant fill; sound: a soft notch, opt-in.
- **Reserve binds** (level 2): the reserve segment pulses once and the queue notice appears; reduced motion: static notice; sound: a gentle low tone, opt-in.
- **Phase fully planned** (level 2): the board settles with hours and slots aligned and the caption turns to a check; reduced motion: final board; sound: a short planning chime, opt-in.

## Open questions

- Should the reserve be a fixed number, a percentage, or a player setting?
- Should a student be able to override the reserve for a big push, and what would that teach?
- Is truck capacity a separate resource or a machine subtype in the player's mind?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The reserve is visible and deducted from every phase's usable hours.
- [ ] Reported crew hours and truck slots match what the scheduler can bind.
- [ ] Extra orders queue rather than over-bind, and the queue names its reason.
- [ ] Live state overrides capacity defaults, and the source of each number is labelled.
- [ ] Unavailable capacity numbers show an honest state, never a stale default.
- [ ] The order footer states bind or queue with the deciding number before confirm, and the receipt repeats it.

## Core dependencies (out of scope)

- The engine owns capacity derivation, the overhead reserve, crew-hour slots and truck bounds (`capacity.ts`, `scheduler/index.ts`); the UI displays them and never grants a slot itself.
- Hiring, morale and compensation determine the live crew; the board reflects the resulting state.
- The scheduler's binding decision is engine authority; the UI can only report bind or queue.
