# Work-order lifecycle - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/operations/03-work-order-lifecycle-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The Work Orders desk now gives each open order a status group, a progress bar, a priority chip, a pause reason, a fairness-aware ranked queue with a "Why this order?" disclosure, a paused/overdue rail and an embedded coverage receipt. That covers *reading* a job well. It does not cover the lifecycle the prompt asks for: statuses print as raw engine words, the work-order verbs are a detached six-button row rather than legal next steps on a card, and there is no job drawer, transition timeline, itemized completion receipt, sealed terminal record or duplicate-as-new. Since the last audit the language catalogue has gained several work-order refusal sentences and `NightCloseView` now carries cancelled and paused orders, but neither produces a per-order paper trail.

## What the prompt asks for

- Each order shows its current status in plain language and what can happen next.
- The verbs offered are exactly the transitions the engine permits; everything else is explained, not hidden.
- An illegal move is a calm domain message, never a crash or a system error.
- A done or cancelled order cannot be rebound; the player starts a new order instead.
- Completion produces one receipt, and retrying does not pay out twice.
- Crew hours, seed and costs settle exactly once, so the ledger matches the work.
- The status vocabulary shown matches the engine's full set, with no invented or missing statuses.
- A board grouped by status (Waiting, Working, Paused, Finished) with a status stamp and legal next verbs per card.
- A job drawer holding the timeline, completion receipt and sealed record.
- Pause with a visible reason, cancel with partial costs, and a sealed banner with "Duplicate as new".
- A history filter by status, field or day, and an empty state that teaches the first order.
- An order completed by a night pass is stamped as such so automation is distinguishable from a player action.

## Current UX support

Legend: **yes** = present and complete for this mode; **partial** = present but generic, raw or only on another surface; **no** = absent from the player-facing surface.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Readable status and next step | partial | partial | partial | Status groups print the raw word (`work-orders-desk.tsx:278-284`); plain "next step" words exist only in the Equipment desk (`machine-dossier.ts:542-576`) |
| Status vocabulary matches engine | partial | partial | partial | Groups are built from `order.status` verbatim (`work-orders-desk.tsx:59-70`); `WorkOrderView.status` is a plain `string` (`src/_elysia/app/src/protocol.ts:4628`) |
| Only legal verbs offered | partial | partial | n/a | Verbs are filtered to `available` and sliced to six (`work-orders-desk.tsx:254-259`, `:478-492`); they are not attached to a selected card |
| Clean domain refusals | yes | yes | partial | Held-code classification (`outcome-banner.tsx:32`, `:79`, `:120-128`) and work-order sentences (`game/language.ts:1036-1046`) |
| Terminal means terminal | partial | no | no | The served context publishes only `workOrders` (`protocol.ts:4765`), so a finished order is absent rather than sealed; empty state says "No open work orders" (`work-orders-desk.tsx:272-275`) |
| Settle once, retry-safe | partial | partial | partial | "Already settled" language (`language.ts:419`); the only receipt is the generic envelope receipt (`journal-panel.tsx:344-374`) |
| Itemized completion receipt | no | no | partial | Night close lists operation, id and acres (`day-recap-dialog.tsx:184-193`); the dialog receipt stage is generic (`action-dialog.tsx:1043-1082`) |
| Board grouped by status | yes | no | no | One collapsible group per status with counts (`work-orders-desk.tsx:278-288`) |
| Job card with stamp and next verb | partial | no | no | `orderLine` shows id, operation, field, progress, priority and reason (`work-orders-desk.tsx:110-150`); verbs are a separate button row (`:478-492`) |
| Job drawer with timeline | no | no | partial | No per-order view exists in `WorkOrdersDesk` (`work-orders-desk.tsx:226-496`); timeline surfaces are session-wide |
| Preview before a transition | partial | partial | partial | The shared dialog has step → preview → receipt stages (`action-dialog.tsx:115`, `:476-506`); no per-work-order dry-run semantics are documented |
| Pause / resume with a visible reason | partial | partial | no | `pausedReason` prints on the line (`work-orders-desk.tsx:137-139`) and the rail shows TTL (`work-orders-desk.tsx:382-454`); plain resume words exist in `machine-dossier.ts:553-556` |
| Cancel with partial costs shown | partial | partial | no | Cancel arrives as a generic form verb (`work-orders-desk.tsx:478-492`); the button cannot name cash because no flat price is published (`action-intents.ts:104-116`) |
| Duplicate as new | no | no | no | No duplicate-as-new control exists in any surveyed surface |
| History filter by status, field, day | no | no | partial | No per-order history slice is published; the run transcript filters by kind only |
| Night-settled attribution | partial | no | partial | Night close lists completed orders without naming the pass (`day-recap-dialog.tsx:184-193`; `protocol.ts:4292-4297`) |
| Queue and fairness explanation | yes | no | partial | Ranked rows, longest-wait badge and a "Why this order?" disclosure (`work-orders-desk.tsx:291-354`, `:356-380`) |

## Gaps

- `src/_astro/src/components/game/work-orders-desk.tsx:59-70` builds groups from the raw `order.status` word, and `:280-282` prints it as the group heading. There is no icon-plus-word stamp, no plain-language gloss and no grayscale-safe encoding on the board itself.
- `src/_astro/src/components/game/work-orders-desk.tsx:110-150` `orderLine` has no primary verb and no "what happens next" line. The six work-order actions at `:478-492` are a detached row, so the player must guess which applies to which card.
- `src/_astro/src/components/game/work-orders-desk.tsx:226-496` contains no job drawer: no transition timeline, no result chips, no sealed record, no history filter, no receipt stage scoped to one order.
- `src/_elysia/app/src/protocol.ts:4624-4673` `WorkOrderView` carries status, progress, priority, due day, pause reason, machine, operator, acres, fairness and coverage — but no legal next transitions, no plain-language status label, no seed/crew-hour/cost fields and no receipt id. A per-order itemized receipt cannot be built from the published view.
- `src/_elysia/app/src/protocol.ts:4765` publishes `workOrders` as the only order slice; there is no terminal/history slice, so a finished order disappears rather than being sealed and readable forever.
- `src/_astro/src/components/game/day-recap-dialog.tsx:184-193` is the closest receipt, but it lists operation, id and acres with no seed bags, crew hours, yield, cost, terminal stamp or copyable receipt id.
- `src/_astro/src/game/action-intents.ts:104-116` states the engine publishes no flat cash price per action, so a card's primary verb can only say "1 round · priced in preview". The prompt's priced verb needs settlement data at the button, not an invented number.
- `src/_astro/src/game/language.ts:1036-1046` explains work-order refusal codes generically, but there is no "already finished - start a new job" or "can't move a paused job straight to done" sentence and therefore no inline recovery copy.
- No "Duplicate as new" verb exists; no sealed banner explains why a finished order has no verbs.
- `src/_astro/src/game/machine-dossier.ts:542-576` already maps eight statuses to plain "next step" words, but only for machine-bound orders in the Equipment desk — the vocabulary exists and is not reused on the Work Orders board.

## Proposed UX

- **Work Orders board (reuse existing desk, no new desk):** status groups with an icon plus word — Waiting, Working, Paused, Finished — each counted. The stamp carries text and position, so it survives grayscale. Reuse the `Badge` and progress-bar primitives already in `work-orders-desk.tsx:92-108`.
- **Job card:** operation and field in words, crew/machine chips, age and a primary verb with its honest price line — "Resume · 3.5 crew hours" where the engine publishes hours, otherwise "priced in preview" (`action-intents.ts:104-116`). One line "what happens next" in plain words, reusing `machine-dossier.ts:542-576` vocabulary where it applies.
- **Job drawer:** opens from the card; a vertical timeline newest first ("Day 40, morning · started by crew 2"), a result chip per entry, the current status stamp, and only the legal verbs. Escape closes and returns focus to the card. This is a drawer on the existing desk, not a new screen.
- **Completion receipt:** itemized seed bags, crew hours, yield and cost, with the terminal stamp and day/phase. The seal is shown only after the lines reconcile; the receipt text is copyable so a retry can be matched to it. Reuse the shared `ReceiptStage` (`action-dialog.tsx:1043-1082`) with work-order lines instead of generic envelope lines.
- **Sealed banner:** "This job is finished. Its record cannot be changed." with "Duplicate as new" beside it, opening a fresh order prefilled from the field picker and the operations legal on that field — no typed ids.
- **Pause and resume:** a short reason picker (weather, operator, zone block, priority) defaulted to the most common reason with an optional note; the card and timeline show it in words. Resume names the crew that returns.
- **Cancel:** a confirmation that names partial costs and seed already spent, then "Cancelled · seed used: 12 bags · crew hours: 3.5".
- **History filter:** by status, field or day inside the drawer, reading from a server history slice.
- **Night attribution:** an order completed by a night pass is stamped "settled at night · pass N" in the receipt and the recap.
- **Empty state:** "No work orders yet. Create one from a field to start the season." with a link to the field desk.
- **Manual:** the work-order tool form opens from the same card; the operation picker only offers legal operations for the selected order. **AI cockpit:** the call log shows each status transition, its operation and the resulting order state as sober rows at level 0-1.

## Data and server needs

- Extend `WorkOrderView` (`protocol.ts:4624-4673`) with a plain-language status label, the engine's legal next transitions, and the seed/crew-hour fields a receipt needs. Do not re-derive legality in the UI.
- Publish terminal orders behind an explicit history read with their sealed record and receipt id; currently `protocol.ts:4765` carries only open orders.
- Project the completion settlement (seed, crew hours, yield, cost, receipt id, night-pass id) into a typed receipt view rather than leaving it in primitive envelope details (`journal-panel.tsx:344-374`).
- Type the pause-reason vocabulary so the picker default is honest; today it is a schema field on a generic form.
- Add a duplicate-as-new intent that maps to the existing create path, with the engine's operation set deciding legality.
- Keep `redactSeeds` unchanged: receipt amounts are not the run seed.

## Accessibility

- Status is icon plus text plus position, never colour alone; the stamp must read in grayscale. The progress bar is currently the only colour carrier (`work-orders-desk.tsx:92-108`), so the word must remain.
- The timeline is a keyboard-navigable list; each entry is announced as "day, phase, action, result".
- Receipts are copyable as plain text and use tabular figures with units.
- Reduced motion: the card changes group without sliding and the stamp appears in place; no count-up that changes a settled number.
- Sound is opt-in: a soft stamp on transition and a warmer seal on completion, never the only signal.
- At 360 px the board is one status group per row and the drawer is full-width with no horizontal overflow; stamps and verbs keep 44 px targets. Axe clean (no serious/critical) with the drawer open.

## Player mental model and learnability

- **Prerequisites:** the student knows work takes time, can be interrupted, and consumes crew and seed.
- **Likely misconception:** "Cancel and reopen is the same job" or "I can edit a finished job." The sealed banner and duplicate-as-new correct both.
- **First success:** moving one job from waiting to working and seeing the timeline entry.
- **Teaching order:** status stamp → legal verbs → timeline → pause reason → completion receipt → sealed record.
- **Safe practice:** Practice mode; cancelling is receipted and the field can be replanned without penalty beyond the shown partial costs.

## Usability risks

- **A terminal order looks editable** - prevention: terminal orders render only the sealed banner, timeline read verbs and duplicate-as-new; recovery: the fresh order is linked from the sealed record.
- **An illegal transition crashes the session** - prevention: only legal verbs render and the dialog validates before submit; recovery: a domain error names the current status and allowed steps in words.
- **Completion settles twice on retry** - prevention: the button becomes "Sealed" after one settlement and the receipt carries an id; recovery: the ledger shows one line per order and a retry resolves to the same receipt.
- **Trust risk - the stamp says done but the work was not paid** - prevention: the receipt reconciles seed, crew hours and yield before the seal shows; recovery: "Report this job" keeps the record and flags it.
- **Disabled-option risk - a verb is absent with no reason** - prevention: an illegal verb is shown greyed with "Not available from Paused - resume first"; recovery: the legal verb is highlighted in the drawer.
- **Raw status words read as errors** - prevention: one gloss per status beside the raw word; recovery: the drawer's "what this status means" line.

## Emotional experience and pacing

- **Before:** orderliness — the board is a plan, not a pile.
- **During:** steady agency while moving one job at a time, with no fear of breaking it.
- **After:** closure when the stamp lands and the receipt balances.
- **Peak and ending:** the peak is the completion seal; the ending is a cleared board at day close. Remove the anxiety of "did that count twice?" by making the receipt exact.

## Juice and feedback moments

- **Status stamp** (level 1): the new status presses into the card with the verb name; reduced motion: instant text swap; sound: one soft stamp, opt-in. Manual keeps this at level 0-1.
- **Job completed** (level 2, Guided Farm milestone): receipt lines settle one by one and the seal closes; reduced motion: final receipt; sound: a two-note completion, opt-in.
- **Board cleared** (level 3, Guided Farm milestone only, rare and player-caused): finished cards file away together at day close; reduced motion: cards simply group under Finished; sound: a quiet page-turn, opt-in. The AI cockpit never uses this beat; Manual stays at level 1.

## Open questions

- Should students see raw status words at all, or only plain labels with the word in a details disclosure?
- Should a cancelled order's partial work stay visible on the field, or only in the journal?
- Can a sealed order ever be corrected by a teacher, and if so how is that shown without reopening the record?
- Does a night-settled completion need a distinct receipt id, or is the pass number enough to reconcile a retry?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Only legal operations are offered for an order's current status, and an illegal attempt is a domain message, not a crash.
- [ ] A done or cancelled order offers no rebind verb, and duplicate-as-new is the visible alternative.
- [ ] Completion settles exactly once and produces an itemized receipt.
- [ ] The status vocabulary shown matches the engine's full set — no invented or missing statuses.
- [ ] The primary verb states the crew hours, seed and cash the transition will move, or says the preview holds them.
- [ ] Completion produces one itemized, copyable receipt, and a retry is matched to the same receipt id.
- [ ] A sealed order shows no mutating verb except duplicate-as-new.
- [ ] Every number is bounded, unit-labelled and defaulted where safe; estimates are labelled and missing is not zero.
- [ ] At 360 px the board and drawer have no horizontal overflow and stamps and verbs keep 44 px targets.
- [ ] Axe reports no serious or critical violations with the drawer open; status stamps are icon plus word, readable in grayscale.
- [ ] A regression test fails if a terminal order reappears with a mutating verb.

## Core dependencies (out of scope)

- The engine owns the work-order status and operation sets and the legal transition table; the UI renders them and never invents an edge.
- Completion, settlement, idempotency and terminal immutability are engine authority; the receipt reports them.
- Error classification (domain error versus harness fault) is engine/runner behaviour; the UI can only present the code it receives.
- Exposing terminal orders, their sealed records and a per-order settlement breakdown requires new engine observation projections; the current `WorkOrderView` does not carry them.
- A per-order expected cost on the button needs engine-published settlement data; no flat cash price exists today.
