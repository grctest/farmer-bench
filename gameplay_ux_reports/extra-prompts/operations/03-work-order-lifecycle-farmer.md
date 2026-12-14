# Work-order lifecycle - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/operations/03-work-order-lifecycle-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine has a rigorous status machine, a legal-transition table and terminal sealing, but Guided Farm renders work orders as a generic id list: there is no status board, job drawer, timeline, completion receipt or sealed record, and the work-order verbs have no dry-run preview.

## What the prompt asks for

- Each order shows its status in plain language and what can happen next.
- Only the verbs the engine permits are offered; everything else is explained, not hidden.
- An illegal move is a calm domain message, never a crash or a system error.
- A done or cancelled order cannot be rebound; the player starts a new order instead.
- Completion produces one receipt, and retrying does not pay out twice.
- Crew hours, seed and costs settle exactly once so the ledger matches the work.
- The student learns that a work order is a contract with stages, not a text field.
- A Work Orders board grouped by status, a job drawer with timeline and receipt, and a sealed banner with "Duplicate as new".
- Pause reasons, cancellation costs, and terminal stamps stay readable forever.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Readable status per order | partial | partial | partial | `protocol.ts:1201` types work orders as `unknown[]`; the only list is `PlayScreen.tsx:558-563`; the equipment desk shows bound orders only (`equipment-desk.tsx:1146-1160`) |
| Only legal verbs offered | partial | yes | n/a | The engine owns the transition table (`work-orders.ts:548-567`); tools exist only for start/activate/pause/cancel/reorder (`registry/scheduler.ts:340-575`), but the forms ask for an order id rather than acting on a selected card |
| Clean domain refusals | partial | partial | partial | `OutcomeBanner` explains codes (`outcome-banner.tsx:179-237`); `language.ts:5-30` has no work-order entries, so unknown codes fall back to title-cased text |
| Terminal stays terminal | no | no | no | `complete/cancelled/failed` have no outgoing transitions (`work-orders.ts:564-566`, `1558-1562`), but the UI shows no sealed banner and offers no duplicate-as-new |
| Settle once, retry-safe | partial | partial | partial | `completeWorkOrder` returns the same order when already complete (`work-orders.ts:1482-1490`); `assertTransition` rejects illegal moves (`work-orders.ts:1786-1795`); no receipt is shown to the player |
| Itemized completion receipt | no | no | no | No component reads completion settlement; the journal only renders primitive envelope details (`journal-panel.tsx:200-225`) |
| Board grouped by status | no | no | no | No Work Orders board exists under `src/_astro/src/components/game/`; status groups never appear |
| Job drawer with timeline | no | no | no | No per-order history view; `RunDetail` transcript shows tool names per tick only (`protocol.ts:270-277`) |
| Pause/resume with a visible reason | partial | partial | n/a | `pause_work_order` accepts a reason (`registry/scheduler.ts:440-485`); `pausedReason` is stored on the order (`work-orders.ts:484-500`) but never rendered as a card |
| Preview before a transition | no | no | no | None of the scheduler tools declares `acceptsDryRun` (`registry/scheduler.ts:340-575`), so the action dialog has no engine preview to show |
| Duplicate as new | no | no | no | No duplicate work-order verb exists; `verify_field`'s `duplicate: true` (`registry/scheduler.ts:720`) is a different idempotent-retry case |
| Night-settled orders stamped | no | no | no | Night passes settle orders in the scheduler (`scheduler/index.ts`), but no receipt attributes them to a night pass in the UI |

Legend: yes = present and complete; partial = present but incomplete, generic, or only on another surface; no = absent.

## Gaps

- `src/_astro/src/components/game/` has no Work Orders board, no status groups and no job drawer; the only Guided Farm view of an order is the PlayScreen `EntityList` (`PlayScreen.tsx:558-563`) and the equipment booking board (`equipment-desk.tsx:1146-1160`).
- `src/_elysia/app/src/protocol.ts:1201` keeps orders as `unknown[]`, so `src/_astro/src/game/` cannot type a status stamp, timeline entry or receipt; `view-model.ts` never touches work orders.
- `src/_astro/src/game/action-catalog.ts` defines no work-order verbs, so activate/pause/cancel arrive as humanized "specialist" tools under "More chores" (`action-catalog.ts:1250-1275`, `GameScreen.tsx:866-880`) with no order context and no legal-verb filtering.
- `src/_astro/src/components/game/action-dialog.tsx` can only show an engine preview when a tool accepts `dry_run`; the scheduler tools do not, so the confirmation cannot name the target status, crew hours or seed that will move.
- `src/_astro/src/components/game/journal-panel.tsx:200-225` is the only receipt-like surface, and it shows whatever primitive fields the envelope carried - not an itemized seed/crew/yield settlement with a terminal stamp.
- No component renders `pausedReason`, `progressPct`, `priority`, `machineId`, `operatorId` or `dueDay` as a coherent card; the records dialog shows at most four detail keys (`records.ts:46-62,169-175`).
- There is no "Duplicate as new" action and no sealed-record banner, so a finished order looks like any other row in a list.
- The AI cockpit transcript records tool names and error codes (`dispatcher.ts:985-992`, `protocol.ts:270-277`) but not the resulting order state, so the call log cannot show a transition.

## Proposed UX

- **Work Orders board (Office tab):** four status groups - Waiting, Working, Paused, Finished - with counts; each card shows the order id, field, operation, crew/machine chip, age and a status stamp as icon plus word.
- **Job card:** the next legal verb as the primary button and a one-line "what happens next" ("Resume - the crew returns and hours start again").
- **Job drawer:** a vertical timeline newest-first ("Day 40, morning - started by crew 2"), a result chip per entry, and the completion receipt.
- **Completion receipt:** itemized seed, crew hours, yield, costs and the terminal stamp with day and phase; the seal closes only when the lines reconcile.
- **Sealed banner:** "This job is finished. Its record cannot be changed." with "Duplicate as new" beside it, which opens a fresh order prefilled from the old one.
- **Pause/resume:** a pause asks for a reason from a short list (weather, breakdown, priority) and the card shows it; resume names the crew that returns.
- **Cancel:** a confirmation that names the partial costs and the seed already spent, followed by "Cancelled. Seed used: 12 bags; crew hours: 3.5." 
- **History filter:** by status, field or day.
- **Empty state:** "No work orders yet. Create one from a field to start the season."
- Primary flow: scan the board -> open a job -> read the legal next verb -> confirm the preview -> watch the timeline grow -> read the receipt when it seals -> duplicate if the field needs more work.

## Data and server needs

- Replace `workOrders: readonly unknown[]` (`protocol.ts:1201`) with a typed `WorkOrderView` carrying `id`, `operation`, `fieldId`, `status`, `pausedReason`, `progressPct`, `priority`, `machineId`, `operatorId`, `dueDay`, `createdTick`, `startedTick` and the queue rank.
- Expose a queue position (derived from `sortWorkOrders`, `work-orders.ts:1512-1530`) because the state stores priority, not position.
- Add a `WorkOrderHistoryView` from the work-order transition log or the journal entries keyed by order id; `RunDetail` already shows per-tick tool calls, so the data exists in principle but is not keyed to an order.
- Add a completion receipt projection from the settlement line items (seed, crew hours, cash) with an idempotency id so a retry is visibly the same receipt.
- Add an `OrderTransitionRequest` route that takes `{ orderId, verb, reason? }` and maps to the existing activation/pause/cancel tools, so the drawer acts on a selected order instead of a free-text id.
- Add `acceptsDryRun` to the scheduler tools (engine work), or a read-only `preview_work_order_transition` projection in the app layer.

## Accessibility

- Status is icon plus text plus board position, never colour alone; the stamp must read in grayscale.
- The timeline is a keyboard-navigable list with each entry announced as "day, phase, action, result".
- Receipts are copyable as plain text and use tabular figures with units.
- Reduced motion: the card changes group without sliding; the stamp appears in place.
- Sound is opt-in: a soft stamp on transition and a warmer seal on completion.

## Player mental model and learnability

- **Prerequisites:** work takes time and can be interrupted.
- **Likely misconception:** "Cancel and reopen is the same job" or "I can edit a finished job." The sealed banner and duplicate-as-new correct both.
- **First success:** moving one job from waiting to working and seeing the timeline entry.
- **Teaching order:** status stamp -> legal verbs -> timeline -> pause reason -> completion receipt -> sealed record.
- **Safe practice:** Practice mode; cancelling is receipted and the field can be replanned without penalty beyond the shown partial costs.

## Usability risks

- **A terminal order can be rebound** - prevention: no rebind verb exists on sealed orders and the banner says so; recovery: duplicate-as-new creates a clean order.
- **An illegal transition crashes the session** - prevention: only legal verbs are rendered; recovery: a domain error names the current status and the allowed steps.
- **Completion settles twice on retry** - prevention: the button becomes "Sealed" after one settlement and the receipt carries an id; recovery: the ledger shows one line per order.
- **Trust risk - the stamp says done but the work was not paid** - prevention: the receipt must reconcile seed, crew hours and yield before the seal shows; recovery: "Report this job" keeps the record and flags it.

## Emotional experience and pacing

- **Before:** orderliness - the board is a plan, not a pile.
- **During:** steady agency while moving one job at a time, with no fear of breaking it.
- **After:** closure when the stamp lands and the receipt balances.
- **Peak and ending:** the peak is the completion seal; the ending is a cleared board at day close. Remove the anxiety of "did that count twice?" by making the receipt exact.

## Juice and feedback moments

- **Status stamp** (level 1): the new status presses into the card with the verb name; reduced motion: instant text swap; sound: one soft stamp, opt-in.
- **Job completed** (level 2): the receipt lines settle one by one and the seal closes; reduced motion: final receipt; sound: a two-note completion, opt-in.
- **Board cleared** (level 3): finished cards file away together at day close; reduced motion: cards group under Finished; sound: a quiet page-turn, opt-in.

## Open questions

- Should students see raw status ids at all, or only the plain-language labels?
- Should a cancelled order's partial work stay visible on the field, or only in the journal?
- Can a sealed order ever be corrected by a teacher, and if so how is that shown?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Only legal operations are offered for an order's current status, and an illegal attempt is a domain message, not a crash.
- [ ] A done or cancelled order offers no rebind verb, and duplicate-as-new is the visible alternative.
- [ ] Completion settles exactly once and produces an itemized receipt.
- [ ] The status vocabulary shown matches the engine's full set - no invented or missing statuses.

## Core dependencies (out of scope)

- The engine owns the work-order status and operation sets and the legal transition table (`work-orders.ts:548-567`); the UI renders them and never invents an edge.
- Completion, settlement and terminal immutability are engine authority (`work-orders.ts:1482-1490`); the receipt reports them.
- Error classification (domain error versus harness fault) is engine/runner behaviour; the UI can only present the code it receives.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-03-observability-operations-spatial.md`.
- **Delivered since the report** (wave run, per the area plan): notices/domains/capacity/cash-flow/spatial projections, Farm Desk shell, Zone Board with quality, Work Orders desk with coverage receipt, Grid telemetry drawer, Day Clock/sleep dialog, Night desk, spatial evidence card.
- **Still open:**
  - `src/_astro/src/components/game/` has no Work Orders board, no status groups and no job drawer; the only Guided Farm view of an order is the PlayScreen `EntityList` (`PlayScreen.tsx:558-563`) and the equipment booking board (`equipment-desk.tsx:1146-1160`).
  - `src/_elysia/app/src/protocol.ts:1201` keeps orders as `unknown[]`, so `src/_astro/src/game/` cannot type a status stamp, timeline entry or receipt; `view-model.ts` never touches work orders.
  - `src/_astro/src/game/action-catalog.ts` defines no work-order verbs, so activate/pause/cancel arrive as humanized "specialist" tools under "More chores" (`action-catalog.ts:1250-1275`, `GameScreen.tsx:866-880`) with no order context and no legal-verb filtering.
  - `src/_astro/src/components/game/action-dialog.tsx` can only show an engine preview when a tool accepts `dry_run`; the scheduler tools do not, so the confirmation cannot name the target status, crew hours or seed that will move.
  - `src/_astro/src/components/game/journal-panel.tsx:200-225` is the only receipt-like surface, and it shows whatever primitive fields the envelope carried - not an itemized seed/crew/yield settlement with a terminal stamp.
  - No component renders `pausedReason`, `progressPct`, `priority`, `machineId`, `operatorId` or `dueDay` as a coherent card; the records dialog shows at most four detail keys (`records.ts:46-62,169-175`).
  - There is no "Duplicate as new" action and no sealed-record banner, so a finished order looks like any other row in a list.
  - The AI cockpit transcript records tool names and error codes (`dispatcher.ts:985-992`, `protocol.ts:270-277`) but not the resulting order state, so the call log cannot show a transition.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
