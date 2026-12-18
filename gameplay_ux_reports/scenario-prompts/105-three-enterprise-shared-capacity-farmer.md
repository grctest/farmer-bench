# Three-enterprise shared-capacity farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/105-three-enterprise-shared-capacity-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, and the *scheduler* half is unusually mature. The Work Orders desk presents a single enterprise-tagged queue with priority chips, due days, a "Why this order?" explanation that names the engine comparator, a fairness-by-enterprise strip with longest wait, paused/overdue rows with auto-cancel countdowns, and a capacity board with crew slots, machine slots and trucks (`src/_astro/src/components/game/work-orders-desk.tsx:77-90,110-146,151-214,226-496`). The Farm desk lists active domains (`farm-desk.tsx:624-640`) and the season recap breaks out per-enterprise money with honest "unavailable" rows (`season-recap.ts:796-911`). Missing: there are no named Dairy/Greenhouse/Apiary lanes, no contention dialog showing two orders side by side, no shared-asset card debiting the cooler/generator once per use, and no settlement split table with a farm-level shared-cost line. The desk is assembled from Office tabs, not a single Capacity board on the map.

## What the prompt asks for

- Activate three enterprises and see each contribute daily ticks without starving the others.
- See one finite pool — hands, fleet hours and power — in a single strip, not three optimistic counters.
- Arbitrate fairly: understand why one order runs and another waits, with a real resume path.
- Share assets honestly: cooler and generator used once per use, with wear, fuel and power following the same state.
- Settle each enterprise once: separate receipts, shared costs posted once, NAV holding all three buckets without double count.
- Read the day at a glance — which enterprise is carried and which carries the farm.
- A Capacity board with three enterprise lanes, shared strip, contention dialog, shared-asset card and settlement split table; suggestion cards and journal lines.
- Priority as ranked list with move buttons, order picker grouped by enterprise with wait beside it, preview showing hours/kW/litres requested vs free and the loser's resume time.
- One shared strip with text equivalent ("Hands 38 of 40 hours used…"), no colour-only priority, units and tabular figures.
- 360 px three stacked lanes, axe-clean, 44 px priority buttons, reduced motion.

## Current UX support

Legend: yes = reachable and complete; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode has no such surface.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Capacity board / three enterprise lanes | partial | n/a | no | `work-orders-desk.tsx:226-496` one shared board; `farm-desk.tsx:624-640` active domain badges; no named lanes in `farm-board.tsx:480-585` |
| One shared pool strip (hands, fleet hours, power) | partial | partial | no | `work-orders-desk.tsx:151-214` (crew slots, machine slots, trucks, active/queued/paused); no kW bar |
| Order queue with enterprise tag, priority and wait | yes | partial | no | `work-orders-desk.tsx:110-146,291-354`; priority `order.priority`, `order.enterpriseId`, `fairness.waitTicks` at `:318-327` |
| Why an order lost / resume path | partial | partial | no | `work-orders-desk.tsx:328-349` "Why this order?" names comparator; `:340-348` fairness threshold; no two-order contention result |
| Fairness so no enterprise starves | yes | partial | no | `work-orders-desk.tsx:235-250,356-380` fairness by enterprise with longest wait and starvation threshold |
| Paused/overdue with resume window and auto-cancel | yes | partial | no | `work-orders-desk.tsx:382-454`, resume window `:414-424`, auto-cancel progress `:431-441` |
| Shared cooler/generator asset card with once-per-use debit | no | partial | no | `work-orders-desk.tsx:456` `CoverageReceipt`; `power-panel.tsx:130-286` generator facts; no shared-asset card with enterprise tags |
| Settlement split table with farm-level shared cost | partial | partial | no | `season-recap.ts:796-911` per-enterprise money; `season-recap.ts:210` settled NAV; no shared-cost line or "not split per enterprise" row |
| Priority move up/down controls | no | no | no | Queue is read-only (`work-orders-desk.tsx:291-354`); `PlanTray` moves *plan entries*, not order priority (`plan-tray.tsx:72-88`) |
| Contention preview before confirming priority | no | no | no | No contention dialog in `src/_astro/src/components/game` |
| In-dialog arbitration receipt | no | n/a | n/a | Generic `action-dialog.tsx:115,492`; no arbitration-specific result |
| Per-enterprise output receipts | partial | partial | no | `market-depth.tsx:764-844` itemised sale receipts; `season-recap.ts:874` enterprise money; no three-way split receipt |
| Suggestion when a lane waits too long | partial | n/a | no | `suggestions.ts:436-446` generic deadline; `work-orders-desk.tsx:356-380` fairness strip is the closest |
| Glossary for arbitration/preemption/shared capacity | no | no | no | `glossary.ts:560-571` crew-day/fatigue, `:625-635` span-of-control; no arbitration/preemption entry |
| AI scheduler view of rankings and rejected calls | no | no | partial | AI cockpit raw job/log stream (`job-list.tsx:26-71`); no ranking view |

## Gaps

- `src/_astro/src/components/game/farm-board.tsx:480-585` — the farmstead board has fields, herds, buildings and an apiary tile only; there are no Dairy/Greenhouse/Apiary lanes, so the prompt's three-lane board is not present.
- `src/_astro/src/components/game/work-orders-desk.tsx:328-349` — the "Why this order?" text says "the scheduler's internal comparator is not published in the observation, so this list mirrors those fields only"; a contention preview with requested-vs-free numbers cannot be built from this data.
- `src/_astro/src/components/game/work-orders-desk.tsx:151-214` — `CapacityBoard` shows crew/machine/truck slots but no kW or cooler-litres bar, so the "one finite pool" is only two-thirds visible.
- `src/_astro/src/components/game/work-orders-desk.tsx:291-354` — the queue is read-only; there are no move-up/move-down buttons on *orders*, only on plan entries (`plan-tray.tsx:72-88`), so arbitration is not player-actionable in this desk.
- No shared-asset card exists that debits the cooler/generator once per use with enterprise tags; `sale-gate-banner.tsx` and `power-panel.tsx` cover safety and power but not shared use accounting.
- `src/_astro/src/game/season-recap.ts:796-911` — per-enterprise recap exists but there is no farm-level shared-cost line or explicit "not split per enterprise" row on a settlement split table.
- `src/_astro/src/game/glossary.ts` — no arbitration, preemption or shared-capacity entries.
- `src/_astro/src/game/suggestions.ts:103-459` — no "Greenhouse order waited 2 days, window closes tomorrow" card; the fairness strip at `work-orders-desk.tsx:356-380` is desk-local.
- `src/_elysia/app/src/protocol.ts:4347,4766` — `CapacityView` covers crew/machine slots; no cooler-litre or power-share field is published in the shared capacity slice.

## Proposed UX

- **Capacity board:** keep the existing `WorkOrdersDesk` as the single board and add three enterprise lane headers (Dairy, Greenhouse, Apiary) above the queue, each showing today's orders, hours wanted, output and a "waiting since" chip. Lanes filter the same queue; they are not new desks. Reuse `farm-desk.tsx:624-640` domain badges.
- **Shared strip:** extend `CapacityBoard` (`work-orders-desk.tsx:151-214`) with one kW bar and one cooler-litre bar, plus the existing text equivalent: "Hands 38 of 40 hours used; power 44 of 50 kW; cooler 720 of 900 L." Committed and free segments are text plus bar.
- **Contention dialog:** when two orders in different lanes want the same resource, show them side by side with hours/kW/litres requested vs free, the arbitration result, the reason and the loser's resume time. Priority is a ranked list with move-up/move-down buttons (never a typed rank); the order picker is grouped by enterprise with wait beside it. Reuse `ChoreWizard` (`lease-renewal-wizard.tsx:61-144`) for the step flow and the action dialog for commit.
- **Arbitration timeline:** a day as ordered order blocks with preempted gaps and queued tails, with a top-to-bottom text list as the accessible alternative.
- **Shared-asset card:** cooler load/capacity, generator kW/fuel, wear since service and enterprise tags that used it, with a "debit once per use" line so no enterprise is charged twice.
- **Settlement split table:** each enterprise's revenue and direct costs, with shared costs as a farm-level line reading "not split per enterprise" whenever the engine does not publish an allocation — never a guessed percentage. Reconcile to the farm total from `season-recap.ts:874`.
- **Receipt:** after arbitration, the in-dialog result lists orders run, orders queued, the shared-resource debit once and each enterprise's settlement line, with "Adjust tomorrow".
- **Plan queue:** stage tomorrow's schedule via `PlanTray` (`plan-tray.tsx:15-125`), with reasons on waiting steps.
- **Empty state:** "One enterprise active. Add a second to see shared capacity start to bind."
- **Glossary + suggestions:** add arbitration/preemption/shared-capacity entries and a "lane waiting too long" suggestion that opens the contention dialog.

## Data and server needs

- Publish a three-lane enterprise view with activation state, today's needs, queued orders, hours wanted, output and a waiting-since chip; keep the engine's own priority values — the UI never re-ranks (`work-orders-desk.tsx:332-338`).
- Extend `CapacityView` (`protocol.ts:4766`) with power kW and cooler litres used/free so the shared strip is complete.
- Publish a contention record: two orders, resource requested vs free, winner, reason and loser's resume time; mark fields "not published" when the comparator is withheld.
- Publish shared-asset use events with once-per-use debit, enterprise tag, wear and fuel so the card can reconcile.
- Publish a settlement split with per-enterprise revenue/direct costs and a farm-level shared cost; if no allocation exists, send an explicit reason for "not split".
- Add a guided priority/arbitration verb with order and rank pickers; labels via `toolLabel` (`tool-labels.ts:51-67`).
- Apply `redactSeeds` (`observation.ts:269-278,5474`); hours, kW, litres, cents and days survive.
- No new desk is required — Work Orders, Farm desk and the shared action dialog are the surfaces.

## Accessibility

- Keyboard path: map → Work Orders → lane → order → contention dialog → priority move → Confirm; dialogs use `use-focus-trap.ts:7-58` and `action-dialog.tsx:312-313`.
- The settlement-desk and animals-desk tablists implement arrow/Home/End (`settlement-desk.tsx:383-389`, `animals-desk.tsx:1961-1979`); any lane tablist must do the same.
- No colour-only priority: ranks are numbers plus words, waiting chip carries a duration; `Badge` tones in `work-orders-desk.tsx:126-130` need text companions.
- Units everywhere with tabular figures: hours, kW, litres, dollars; the shared strip must have the text equivalent above.
- Contention dialog readable top to bottom without the timeline graphic; the "Why this order?" detail at `work-orders-desk.tsx:328-349` is the model.
- Reduced motion stops timeline blocks sliding; final order immediate (`juice.ts:4-16`).
- 360 px: lanes stack, shared strip becomes three labelled text bars, split table has no horizontal overflow, priority buttons ≥44 px.
- Axe-clean with the Capacity board and contention dialog open; names match visible labels ("Dairy", "Greenhouse", "Apiary").
- Tabular figures on split table; "unavailable" is text, not a blank cell.

## Player mental model and learnability

- **Prerequisites:** three enterprises exist; people and machines cannot be in two places at once; a cooler and a breaker panel are finite.
- **Likely misconception:** three enterprises mean three crews and three budgets. The single shared strip is the correction — today only crew/machine slots are shared (`work-orders-desk.tsx:151-214`), so the power/cooler bars must be added.
- **First success:** resolving the first contention and seeing both enterprises still function — the fairness strip at `:356-380` already shows "no enterprise starves".
- **Teaching order:** one enterprise → add a second → meet contention → set priority → read shared asset → read split.
- **Safe practice:** practice mode with a small cooler and generous crew; priorities reversible before the day advances (`action-dialog.tsx:264` dirty guard).

## Usability risks

- **Arbitration loser assumed broken** - prevention: "waiting for hands, resume at 14:00" chip; recovery: contention dialog reopens with same two orders.
- **Shared cost assumed split per enterprise** - prevention: split table labels shared cost "farm-level — not split"; recovery: farm total reconciles to ledger (`season-recap.ts:874`).
- **Capacity assumed to refresh per enterprise** - prevention: one strip, one total, three demands shown against it; recovery: strip explains shortfall.
- **Trust risk — per-enterprise profit looks authoritative** - prevention: show "unavailable" rather than allocating shared cost by guess; recovery: farm-level total always shown.
- **Waiting lane looks broken** - prevention: "waiting since 06:00 — resumes 14:00" chip naming the contended resource; recovery: one click reopens the contention dialog.
- **Per-enterprise shared cost shown as allocated** - prevention: "farm-level — not split" on the line; recovery: split table reconciles to farm total.
- **Disabled priority move with no visible reason** - prevention: a reason on the button face ("cannot promote past a fairness hold") linking to the fairness row; recovery: the queue keeps the reason after the dialog closes.

## Emotional experience and pacing

- **Before:** ambition — three enterprises feel like three chances.
- **During:** triage pressure, then the satisfaction of a schedule that fits.
- **After:** a balanced day feels earned; a starved lane feels like a real cost.
- **Peak and ending:** first day all three settle (juice 3); season split is the ending (juice 0), where the player decides which enterprise stays.
- **Feeling to remove:** that waiting is a bug. Every waiting chip names its resource and resume time.

## Juice and feedback moments

- **Contention resolves** (level 1): winning order slides into slot and loser gets a waiting chip; reduced motion: both states change at once; sound: none.
- **Shared asset stays green** (level 2): cooler and power bars settle under limits with final numbers; reduced motion: static bars; sound: soft hum, opt-in.
- **Three settlements post** (level 3): three enterprise lines settle in sequence, then shared cost; reduced motion: final table; sound: three soft chimes, opt-in.
- Decision surfaces (contention Review) stay at level 1 (`juice.ts:11-15`).

## Open questions

- Is three enterprises the right teaching load, or does two produce the same lesson with less noise?
- Should priority be manual, automatic, or a hybrid the player can override? Today the queue is read-only (`work-orders-desk.tsx:291-354`).
- Would a per-enterprise shared-cost allocation be worth engine work, or is farm-level honesty the better lesson?
- The UI explains that the internal comparator is unpublished (`work-orders-desk.tsx:332-338`); can a legible reason be published without exposing engine internals?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Hands, fleet hours and power shown as one shared pool across all three enterprises.
- [ ] A losing order shows why it lost and when it can resume.
- [ ] Shared cooler/generator debited once per use, visible in the card.
- [ ] Each enterprise settles once and NAV counts every asset bucket once.
- [ ] Per-enterprise shared cost shows "unavailable" if the engine does not publish a split.
- [ ] Retiring an enterprise releases its share and leaves no orphaned orders.
- [ ] No tool name, JSON or enterprise id on the board; lanes read "Dairy", "Greenhouse", "Apiary".
- [ ] Every number bounded and unit-labelled: hands-hours, kW, litres, dollars, tabular figures.
- [ ] Contention preview names winner, wait and risk before priority changes.
- [ ] Arbitration ends in an in-dialog result with shared debit once; axe clean; 360 px no horizontal overflow.
- [ ] A test names the loser's resume path and the once-per-use shared debit.

## Core dependencies (out of scope)

- Scheduler arbitration, capacity derivation and carry-over are engine rules; the UI explains decisions and never re-ranks (`work-orders-desk.tsx:332-338`).
- Labour hours, fatigue and qualification are engine rules; the UI displays results (`glossary.ts:560-571`).
- Power draw, cooler capacity and shared-asset wear are engine authority; the UI shows the same state to all lanes.
- Per-enterprise settlement and NAV are engine/scoring authority; the UI reconciles receipts to the ledger (`season-recap.ts:796-911`).
- The engine comparator is explicitly not published (`work-orders-desk.tsx:332-338`); a reason must be projected before a true contention dialog can show one.
