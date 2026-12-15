# Work-order lifecycle - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/operations/03-work-order-lifecycle-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Work Orders desk now groups open orders by status with progress, a fairness-aware queue, a paused/overdue TTL rail, a coverage receipt and a capacity board, but statuses stay raw engine words, terminal orders vanish instead of sealing, and there is no job drawer, transition timeline, itemized completion receipt or duplicate-as-new.

## What the prompt asks for

- Each order shows its current status in plain language and what can happen next.
- The verbs offered are exactly the transitions the engine permits; everything else is explained, not hidden.
- An illegal move is a calm domain message, never a crash or a scary system error.
- A done or cancelled order cannot be rebound; the player starts a new order instead.
- Completion produces one receipt, and retrying does not pay out twice.
- Crew hours, seed and costs settle exactly once, so the ledger matches the work.
- The student learns that a work order is a contract with stages, not a text field.
- A board grouped by status (Waiting, Working, Paused, Finished) with a status stamp and legal next verbs per card.
- A job drawer with timeline, completion receipt and sealed record.
- Pause with a visible reason; cancel with its partial costs; a sealed banner with "Duplicate as new".
- A history filter by status, field or day, and an empty state that teaches the first order.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Readable status and next step | partial | partial | partial | `work-orders-desk.tsx:59-70,279-291` groups by the engine's raw status word; `machine-dossier.ts:553-590` has plain-language next steps but only for machine-bound orders in the Equipment desk; `WorkOrderView` is typed at `protocol.ts:4105-4154` |
| Status vocabulary matches the engine | partial | partial | partial | The engine has ten statuses (`scheduler/work-orders.ts:127-138`); the desk prints raw ids like `paused_weather`, and only `machine-dossier.ts` maps eight of them to words |
| Only legal verbs offered | partial | partial | n/a | Work-order tools come from the action catalog, filtered to available and sliced to six (`work-orders-desk.tsx:254-261,480-494`); the dialog re-validates input (`action-catalog.ts:2506-2588`) but no verb is attached to a selected card |
| Clean domain refusals | yes | yes | partial | `outcome-banner.tsx:20-28,120-160` classifies held codes and `language.ts` explains many codes; an unknown code falls back to title-cased text |
| Terminal means terminal | partial | no | no | The engine's terminal set is enforced (`observe-views.ts:35-39`) by filtering terminal orders out of the observation (`observe-views.ts:4843-4845`); no sealed banner or duplicate action exists because finished orders are never shown |
| Settle once, retry-safe | partial | partial | partial | Engine idempotency and `seedSettled` stamps (`registry-work-order-planting.ts:1509-1513`); the only receipt is the generic turn receipt (`journal-panel.tsx:194-252`) |
| Itemized completion receipt | no | no | partial | Night close lists completed orders as operation, id and acres (`day-recap-dialog.tsx:180-193`, `protocol.ts:3816-3821`); no seed, crew hours, yield or cost receipt per order |
| Board grouped by status | yes | no | no | `work-orders-desk.tsx:279-291` renders one collapsible group per status with counts; the header counts open and paused/overdue (`264-271`) |
| Job card with stamp and next verb | partial | no | no | `orderLine` (`work-orders-desk.tsx:110-150`) shows id, operation, field, progress, priority, due day and pause reason, but no icon-plus-word stamp and no next verb |
| Job drawer with timeline | no | no | partial | No per-order view exists; the Office History timeline (`history-desk.tsx:794-880`) and run timeline (`RunDetail.tsx:550-575`) are session-wide, not per order |
| Pause/resume with a visible reason | partial | partial | no | `pausedReason` is printed on the order line (`work-orders-desk.tsx:137-139`) and the paused rail shows TTL and bump data (`384-456`); `pause_work_order` takes a reason (`registry/scheduler.ts:454-500`) through a generic form |
| Preview before a transition | partial | partial | partial | `action-dialog.tsx:86,435-505` has a preview stage; the scheduler domain advertises dry-run (`registry.ts:234-252`), but no per-tool dry-run semantics are documented, and the receipt stage is generic (`942-944`) |
| Pause reason picker with default | no | partial | no | The reason is a schema field in the generic form, not a short picker with the most common reason defaulted |
| Cancel with partial costs shown | partial | partial | no | `cancel_work_order` exists (`registry/scheduler.ts:500`); the confirmation shows the generic preview, no explicit "seed used / crew hours" line |
| Duplicate as new | no | no | no | No duplicate verb exists; `verify_field`'s `duplicate: true` (`registry/scheduler.ts:720`) is an idempotent retry, not a new order |
| History filter | no | no | partial | No per-order history; the run transcript is filterable only by kind in `RunDetail.tsx:523-590` |
| Night-settled stamp | partial | no | partial | The recap lists settled orders (`day-recap-dialog.tsx:180-193`) without attributing them to the night pass that did it |
| Queue and fairness explanation | yes | no | partial | `work-orders-desk.tsx:293-382` shows queue order, wait ticks, longest-waiting, starvation threshold and a "Why this order?" disclosure |

Legend: yes = present and complete; partial = present but incomplete, generic, or only on another surface; no = absent.

## Gaps

- `src/_astro/src/components/game/work-orders-desk.tsx:279-291` prints the raw status as the group heading (`<details>` summary), and `:404` prints it again as a badge; there is no icon-plus-word stamp, no grayscale-safe encoding and no plain-language gloss on the board itself.
- `src/_astro/src/components/game/work-orders-desk.tsx:110-150` has no primary verb per order and no "what happens next" line; the six work-order actions are a detached button row at `:480-494`.
- `src/_astro/src/components/game/work-orders-desk.tsx` has no job drawer: no transition timeline, no result chips, no sealed record, no history filter.
- `src/farmbench/engine/observe-views.ts:4843-4845` filters terminal orders out of the observation, so a finished job is invisible rather than sealed; there is no way to read its final record or start a fresh order from it.
- `src/_astro/src/components/game/day-recap-dialog.tsx:180-244` is the closest receipt, but it lists operation, id and acres per settled order with no seed, crew hours, yield, cost, terminal stamp or copyable receipt id.
- `src/_astro/src/game/action-intents.ts:108-120` states that the engine publishes no flat cash price per action, so a card's primary verb can only say "1 round · priced in preview" - the crew hours, seed and cash the prompt wants on the button are not available to the chip.
- `src/_astro/src/components/game/outcome-banner.tsx:561-596` handles truncation and details generically; nothing reconciles a completion's seed, crew hours and yield before showing a terminal state.
- `src/_astro/src/game/language.ts` has no work-order-specific refusal sentences ("already finished", "can't move a paused job to done"), so those come out as generic code text.
- No "Duplicate as new" action exists anywhere, and no sealed banner explains why a finished order has no verbs.
- The AI cockpit transcript records tool names and codes per entry (`protocol.ts:570-580`) but not the resulting order state, so a transition log cannot be read there.

## Proposed UX

- **Work Orders board (Crew tab, above the queue):** status groups with an icon plus word stamp - ⏳ Waiting, ⚙ Working, ⏸ Paused, ✓ Finished - each group counted; the stamp also carries position and text, so grayscale keeps the meaning.
- **Job card:** order id in small mono, field and operation in words, crew/machine chips, age, and a primary verb with its price line ("Resume - 3.5 crew hours"), plus one line "what happens next" (for example "Resume - the crew returns and hours start again").
- **Job drawer:** opens from the card; a vertical timeline newest first ("Day 40, morning - started by crew 2"), a result chip per entry, the current status stamp, and the legal verbs only. Escape closes and returns focus to the card.
- **Completion receipt:** itemized seed bags, crew hours, yield, costs and the terminal stamp with day and phase; the seal is shown only when the lines reconcile, and the receipt id is copyable so a retry can be matched.
- **Sealed banner:** "This job is finished. Its record cannot be changed." with "Duplicate as new", which opens a fresh order prefilled with the field and the operations legal on that field.
- **Pause/resume:** pause asks for a reason from a short picker (weather, breakdown, priority, staffing) with the most common defaulted and an optional note; the card and timeline show it. Resume names the crew that returns.
- **Cancel:** a confirmation that names the partial costs and the seed already spent, then "Cancelled. Seed used: 12 bags; crew hours: 3.5."
- **History filter:** by status, field or day inside the drawer.
- **Night attribution:** an order completed by a night pass is stamped "settled at night · pass 2" in the receipt and the recap list.
- **Empty state:** "No work orders yet. Create one from a field to start the season." with a link to the field desk.
- **Primary flow:** notice the stamp → open the card → read the next verb and price → confirm after the preview → watch one timeline entry land → read the receipt at completion → duplicate as new when the field needs more work.

## Data and server needs

- `WorkOrderView` (`protocol.ts:4105-4154`) already carries status, progress, priority, due day, pause reason, machine and operator; add the plain-language status label, the legal next transitions (engine-owned) and the seed/crew-hour fields a receipt needs.
- Publish terminal orders behind an explicit opt-in slice (or a `get_work_order_history` read) with their sealed record and receipt id; today they are filtered at `observe-views.ts:4843-4845`.
- Project the completion settlement (seed, crew hours, yield, cost, receipt id, night-pass id) into a typed receipt view rather than leaving it in primitive envelope details.
- Type the pause reason vocabulary so the picker can default honestly.
- Add a `duplicate_work_order` intent that maps to the existing create path; the engine's operation set already decides legality.
- Keep `redactSeeds` unchanged - receipt amounts are not seed-bearing.

## Accessibility

- Status is icon plus text plus position, never colour alone; the stamp must be readable in grayscale (the current `Badge` is text already, the progress bar is the only colour carrier at `work-orders-desk.tsx:92-108`).
- The timeline is a keyboard-navigable list; each entry is announced as "day, phase, action, result".
- Receipts are copyable as plain text and use tabular figures with units.
- Reduced motion: the card changes group without sliding, the stamp appears in place, and `fb-stamp` is suppressed by `global.css:263-269`.
- Sound is opt-in: a soft stamp on transition and a warmer seal on completion.
- At 360 px the board is one status group per row and the drawer is full-width with no horizontal overflow; stamps and verbs keep 44 px targets.

## Player mental model and learnability

- **Prerequisites:** work takes time, can be interrupted, and consumes crew and seed.
- **Likely misconception:** "Cancel and reopen is the same job" or "I can edit a finished job." The sealed banner and duplicate-as-new correct both.
- **First success:** moving one job from waiting to working and seeing the timeline entry.
- **Teaching order:** status stamp → legal verbs → timeline → pause reason → completion receipt → sealed record.
- **Safe practice:** Practice mode; cancelling is receipted and the field can be replanned without penalty beyond the shown partial costs.

## Usability risks

- **A terminal order looks editable** - prevention: terminal orders render only the sealed banner, the timeline read verbs and duplicate-as-new; recovery: the fresh order is linked from the sealed record.
- **An illegal transition crashes the session** - prevention: only legal verbs render and the dialog validates before submit; recovery: a domain error names the current status and the allowed steps.
- **Completion settles twice on retry** - prevention: the button becomes "Sealed" after one settlement and the receipt carries an id; recovery: the ledger shows one line per order and a retry is matched to the receipt id.
- **Trust risk - the stamp says done but the work was not paid** - prevention: the receipt must reconcile seed, crew hours and yield before the seal shows; recovery: "Report this job" keeps the record and flags it.
- **Raw status words read as errors** - prevention: one gloss per status beside the raw id; recovery: the drawer's "what this status means" line.

## Emotional experience and pacing

- **Before:** orderliness - the board is a plan, not a pile.
- **During:** steady agency while moving one job at a time, with no fear of breaking it.
- **After:** closure when the stamp lands and the receipt balances.
- **Peak and ending:** the peak is the completion seal; the ending is a cleared board at day close. Remove the anxiety of "did that count twice?" by making the receipt exact.

## Juice and feedback moments

- **Status stamp** (level 1): the new status presses into the card with the verb name; reduced motion: instant text swap; sound: one soft stamp, opt-in.
- **Job completed** (level 2): the receipt lines settle one by one and the seal closes; reduced motion: final receipt; sound: a two-note completion, opt-in.
- **Board cleared** (level 3): finished cards file away together at day close; reduced motion: cards simply group under Finished; sound: a quiet page-turn, opt-in.

## Open questions

- Should students see raw status ids at all, or only the plain-language labels with the id in a drawer?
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
- [ ] The primary verb states the crew hours, seed and cash the transition will move, or says the preview holds them.
- [ ] Completion produces one itemized, copyable receipt, and a retry is matched to the same receipt id.
- [ ] A sealed order shows no mutating verb except duplicate-as-new.
- [ ] At 360 px the board and drawer have no horizontal overflow and stamps and verbs keep 44 px targets.
- [ ] Axe reports no serious or critical violations with the drawer open; status stamps are icon plus word, readable in grayscale.

## Core dependencies (out of scope)

- The engine owns the work-order status and operation sets and the legal transition table (`scheduler/work-orders.ts`); the UI renders them and never invents an edge.
- Completion, settlement and terminal immutability are engine authority; the receipt reports them.
- Error classification (domain error versus harness fault) is engine/runner behavior; the UI can only present the code it receives.
- Exposing terminal orders and their sealed records requires an engine observation slice.
