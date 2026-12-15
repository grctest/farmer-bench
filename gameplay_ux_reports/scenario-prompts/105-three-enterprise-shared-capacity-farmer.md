# Three-enterprise shared capacity - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/105-three-enterprise-shared-capacity-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Crew tray already shows one capacity board with crew slots, machine slots, active/queued/paused counts and per-enterprise fairness on the work-order queue (`work-orders-desk.tsx:152-219`, `:235-379`), and the power seam is shared across the farm (`power-panel.tsx:124-265`), but there is no Capacity board on the map, no three enterprise lanes, no contention dialog, no priority control in Guided Farm, and no per-enterprise settlement split.

## What the prompt asks for

- Activate three enterprises and see each contribute its own daily ticks without starving the others.
- See one finite pool - hands, fleet hours and power - in a single strip, not three optimistic counters.
- Arbitrate fairly: understand why one order runs and another waits, and give the waiting order a real resume path.
- Share assets honestly: the cooler and generator are used once per use, and wear, fuel and power follow the same state.
- Settle each enterprise once: separate output receipts, shared costs posted once, and NAV holding all three buckets without double counting.
- Read the day: at a glance, which enterprise is being carried and which is carrying the farm.
- Screen furniture: three enterprise lanes, a shared-resource strip, a contention dialog, a shared-asset card and a settlement split table.
- Accessibility: a text equivalent for the strip, numeric ranks, units, reduced motion and first-use explanations of arbitration, preemption and shared capacity.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Capacity board with one shared pool | partial | partial | partial | Crew tray board: crew slots, machine slots, serviceable trucks, active/queued/paused (`work-orders-desk.tsx:152-219`); it admits the crew-hour bar and overhead reserve are not published (`:203-206`) |
| Three enterprise lanes with needs, orders, hours, output, waiting chip | partial | partial | partial | No lanes; work orders carry an `enterpriseId` badge (`work-orders-desk.tsx:121-123`, `:311-313`) and the fairness block aggregates queued count and longest wait per enterprise (`:235-247`, `:358-379`) |
| Shared strip: hands-hours, fleet-hours, power kW | partial | partial | no | Slots and counts (`work-orders-desk.tsx:182-206`); power load and generator kW in the power panel (`power-panel.tsx:173-201`); hands-hours per enterprise are not published |
| Contention dialog: winner, loser, wait, risk | no | no | no | No contention dialog anywhere in `src/_astro`; the queue's "Why this order?" explains the ordering after the fact (`work-orders-desk.tsx:330-351`) |
| Priority control with a resume chip | no | partial | no | `reorder_work_order` exists in the engine (`src/farmbench/tools/registry/scheduler.ts:548-600`) but has no entry in the game action catalog (`action-catalog.ts`); priority is a read-only chip (`work-orders-desk.tsx:126`, `:314`) |
| Pause or resume an order | partial | partial | no | Paused orders appear with a paused reason (`work-orders-desk.tsx:137-139`, `:12-23`); no pause/resume verb is offered on the desk |
| Shared cooler card: litres, capacity, wear, users | partial | partial | no | Cooler is a working/down boolean per dairy herd (`dairy-desk.tsx:83-85`, `:126-133`, `:331-362`); no litres, capacity or per-enterprise usage |
| Shared generator card: kW, fuel, wear, users | partial | partial | no | Capacity, fuel, load and reserve hours (`power-panel.tsx:173-228`); no condition or usage tags by enterprise |
| Settlement split table per enterprise | partial | partial | partial | NAV buckets and asset ledger in the finance desk (`finance-desk.tsx:754-757`, `:1307-1310`); the season recap states a herd total is not split per field (`season-recap.ts:577`); terminal priority/recovery lives in the settlement desk but is an insolvency view |
| Shared cost labelled farm-level, not guessed | partial | partial | no | Many "Not published" rows are honest (`work-orders-desk.tsx:203-206`); there is no per-enterprise shared-cost line to label |
| Retire an enterprise and release its share | partial | partial | no | Domain tools and records exist in the desk; no lane card with a retire path |
| Empty state: one enterprise active, add a second | no | n/a | n/a | No Capacity board to hold it |

Legend: yes = reachable and complete for the requirement; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode does not have that surface.

## Gaps

- Capacity is a count of slots, not a pool with committed and free segments; the player cannot see who wants the next hour or kW.
- The three enterprises never appear as lanes, so the "juggler" fantasy has no surface - only a per-enterprise fairness chip after queuing has already happened.
- No contention dialog: the player cannot compare two orders side by side, see the arbitration result or read the loser's resume time.
- Priority is unreachable: the engine tool exists but the catalog exposes no verb, so the waiting enterprise can only wait longer.
- Pause/resume is not offered on the order card even though paused orders are listed.
- The cooler has no capacity model on screen - only a binary working/down - so "1,100 L needed against 900 L" cannot be shown.
- No shared-asset usage log tagged by enterprise; the power panel shows aggregate load, not who used it.
- No per-enterprise settlement split, and no "farm-level - not split" row where the engine has none; the player cannot tell which enterprise earned its keep.
- No suggestion card when one lane waits too long; fairness shows the wait but does not act on it.
- No retire path on a lane, so dropping an enterprise is a catalog tool hunt.
- The AI view has no scheduler-focused grouping; the decision trace is generic per domain (`decision-trace-panel.tsx:163-238`).

## Proposed UX

- **Capacity board (Farm tray, top):** three lanes - Dairy, Greenhouse, Apiary - each with today's need, orders queued, hours wanted, output and a "waiting since" chip; below them one shared strip with three bars (hands-hours, fleet-hours, power kW), each showing committed, free and a text total.
- **Contention dialog:** two orders side by side, the resource they both want, the arbitration result, the reason, and the loser's resume time filled from the scheduler; priority is a ranked list with move-up/move-down, never a typed rank.
- **Shared-asset card:** cooler litres used and capacity, generator kW draw and fuel, wear since service, and enterprise tags for each use the engine can attribute.
- **Settlement split:** each enterprise's revenue and direct costs, then a farm-level shared-cost line that reads "not split per enterprise" when the engine publishes no allocation - never a guessed percentage.
- **Lane card:** a "Retire" verb that exits the domain, releases its share and lists any orphaned order first.
- **Empty state:** "One enterprise active. Add a second to see shared capacity start to bind."

## Data and server needs

- Expose committed and free hands-hours, fleet-hours and power in `CapacityView` (`protocol.ts:3838-3847`) or state in the strip which part is not published.
- Publish a per-order arbitration record (winner, loser, resource, resume tick) so the contention dialog can quote the scheduler instead of re-ranking.
- Add `reorder_work_order` (and pause/resume) to the game action catalog with order pickers and a bounded integer priority.
- Type the cooler capacity and per-enterprise usage (litres used, capacity, wear) in the dairy or infrastructure desk.
- Publish a per-enterprise settlement split, or an explicit `null` with the reason so the split table can say "farm-level".
- Keep `redactSeeds`; hours, kW, litres and cents must survive redaction.

## Accessibility

- The shared strip has a text equivalent: "Hands 38 of 40 hours used; power 44 of 50 kW; cooler 720 of 900 L."
- No colour-only priority: ranks are numbers and the waiting chip carries a duration.
- Units everywhere with tabular figures: hours, kW, litres, dollars.
- The contention dialog reads top to bottom without the timeline graphic.
- Reduced motion stops the timeline blocks sliding; the final order is immediate.
- 360 px: lanes stack and the strip becomes three labelled text bars; the dialog and split table have no horizontal overflow; priority buttons are 44 px.
- 8th-grade copy; arbitration, preemption and shared capacity are explained on first use.

## Player mental model and learnability

- **Prerequisites:** three enterprises exist, and people and machines cannot be in two places at once.
- **Likely misconception:** three enterprises mean three crews and three budgets. The single shared strip is the correction: one pool, one cooler, one power budget.
- **First success:** resolving the first contention and seeing both enterprises still function.
- **Teaching order:** one enterprise -> add a second -> meet contention -> set priority -> read the shared asset -> read the split.
- **Safe practice:** practice mode with a small cooler and a generous crew; priorities are reversible before the day advances.

## Usability risks

- **The arbitration loser is assumed broken** - prevention: the card says "waiting for hands, resume at 14:00" with a resume chip; recovery: the contention dialog reopens.
- **Shared cost is assumed split per enterprise** - prevention: the split table labels shared cost as farm-level when no split is published; recovery: the farm total reconciles to the ledger.
- **Capacity is assumed to refresh per enterprise** - prevention: one strip, one total, with the three demands shown against it; recovery: the strip explains the shortfall.
- **Trust risk: a per-enterprise profit number looks authoritative** - prevention: show "unavailable" rather than allocating shared cost by guess; recovery: the farm-level total is always shown.
- **The waiting lane looks broken** - prevention: a "waiting since 06:00 - resumes 14:00" chip naming the contended resource; recovery: one click reopens the dialog with the same two orders.
- **A per-enterprise shared cost is shown as if allocated** - prevention: "farm-level - not split" sits on the line; recovery: the table reconciles to the farm total.

## Emotional experience and pacing

- **Before:** ambition - three enterprises feel like three chances.
- **During:** triage pressure, then the satisfaction of a schedule that fits.
- **After:** a balanced day feels earned; a starved lane feels like a real cost.
- **Peak and ending:** the peak is the first day all three settle; the ending is the season split, where the player decides which enterprise stays. Remove the feeling that waiting is a bug.

## Juice and feedback moments

- **Contention resolves** (level 1): the winning order slides into its slot and the loser gets a waiting chip; reduced motion: both states change at once; sound: none.
- **Shared asset stays under its limit** (level 2): the cooler and power bars settle under their limits with final numbers; reduced motion: static bars; sound: opt-in soft hum.
- **Three settlements post** (level 3): the three enterprise lines settle in sequence, then the shared cost line; reduced motion: final table; sound: three soft chimes, opt-in.

## Open questions

- Is three enterprises the right teaching load, or does two produce the same lesson with less noise?
- Should priority be manual, automatic, or a hybrid the player can override?
- Would a per-enterprise shared-cost allocation be worth engine work, or is farm-level honesty the better lesson?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Hands, fleet hours and power are shown as one shared pool across all three enterprises.
- [ ] A losing work order shows why it lost and when it can resume.
- [ ] Priority can be changed from the board without hunting a tool.
- [ ] The shared cooler or generator is debited once per use, visible in the card.
- [ ] Each enterprise settles once and NAV counts every asset bucket once.
- [ ] Per-enterprise shared cost shows "unavailable" if the engine does not publish a split.
- [ ] Retiring an enterprise releases its share and leaves no orphaned orders.
- [ ] No tool name, JSON or enterprise id on the Capacity board; lanes read "Dairy", "Greenhouse" and "Apiary".
- [ ] Every number is bounded and unit-labelled, with the day's totals beside each demand.
- [ ] The contention preview names the winner, the wait and the risk before a priority changes.
- [ ] 360 px has no horizontal overflow and axe is clean.
- [ ] A test names the loser's resume path.

## Core dependencies (out of scope)

- Scheduler arbitration, capacity derivation and carry-over are engine rules; the UI explains their decisions and never re-ranks them itself.
- Labour hours, fatigue and qualification are engine rules; the UI displays the result.
- Power draw, cooler capacity and shared-asset wear are engine authority; the UI shows the same state to all three lanes.
- Per-enterprise settlement and NAV are engine and scoring authority; the UI reconciles receipts to the ledger.
