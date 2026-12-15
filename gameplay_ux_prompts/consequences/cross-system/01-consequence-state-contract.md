# Consequence state contract - gameplay UX prompt

> Adapted from `prompts/consequences/cross-system/01-consequence-state-contract.md`. Focus: how a player sees, trusts and reconciles the farm's memory of every consequence.

## Player fantasy

You want the farm to remember what happened to it. A missed feed, a wet bin, a broken pump, a held lot - each leaves a stamped, attributable record you can open, trace and reconcile, so nothing quietly heals at midnight or at the year line and nothing charges you twice.

## Goals

- **One record per consequence:** cause, source entity, severity, clock, spread links, recovery stamps, residual damage, valuation, settlement and the latest observation on one page.
- **Attributable:** every effect names the herd, field, lot, machine, order or buyer that caused it and the entities it reached.
- **Bounded and honest:** each value is a settled engine number, a labelled estimate, or an honest "not published" state - never a UI-invented number.
- **Persistent:** the record survives ticks, phases, lot splits, herd replacement, snapshots and the day-365 rollover.
- **Exactly once:** a repeated or replayed action shows "already settled" with the original receipt instead of posting again.
- **Recoverable:** the record links the paid recovery, its once-only stamp, its bounded gain and the residual damage it leaves behind.
- **Refusable:** the same record explains why a sale or donation was refused and which action releases it.
- **Legible to a student:** plain-language labels in front of internal names, with the technical id one layer down.

## Where it appears

- **Guided Farm:** the Records directory (Consequence records), the entity drawer on every desk, the Journal, the Settlement desk reconciliation and the year-boundary summary.
- **Manual:** the domain read tools and schema-driven forms, filtered by entity id - brief.
- **AI cockpit:** the job view lists each call, the record id it touched and any rejected code - brief.

## Core loop

1. **Notice** a badge or journal line saying something changed on a herd, field, lot, machine or buyer.
2. **Choose** the record and read the summary: cause, severity, clock and affected ids.
3. **Confirm** what is settled versus estimated, and what the enabling action would cost.
4. **Act or defer**, then see the record update and the alert clear only if the underlying field cleared.
5. **Reconcile** at settlement or at the year boundary, and keep the receipt.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open record | Badge, journal line, entity drawer | Record id | Full timeline; no mutation |
| Filter | Records directory | Entity type, desk, open or closed, severity | Narrowed list |
| Compare | Record header | Two dates or two snapshots | Before/after values with their basis |
| Follow spread | Record > Spread | Linked id | Opens the downstream record |
| Recover | Record > Recovery | Quoted action | Posts once and keeps the residual |
| View refusal | Sale gate | Outlet | Code, plain reason, release action |
| Reconcile | Settlement desk | Period | Ticket lines matched to records |
| Plan follow-up | Record footer | Day | Plan-queue chip |
| Retry safely | Record footer | None | "Already settled" receipt, no second post |

- **Control specificity:** Filter is a set of named facets (entity type, desk, open/closed, severity) with a default of open records ranked by nearest deadline - never a raw query field; Compare is two date pickers bounded to the record's own lifetime, defaulted to first day and today.
- **Picker over id:** opening a record from the directory or a journal line selects an entity from the farm's own list; a typed record id is accepted only as a search term and resolves to the same record, never to a different one.
- **Bounds, units and defaults:** every number in the field table carries a unit and one of three basis chips (settled, estimate, not published); count-ups end on the settled value; no field shows a placeholder zero.

## Screens and panels

- **Record header:** entity chip, cause, severity, state (active, recovering, residual, closed), first day, last change and basis chip.
- **Consequence timeline:** trigger, immediate effect, delayed degradation, spread, recovery, valuation, settlement - each with its day and its source.
- **Field table:** label, value, unit, basis (settled, estimate, not published), since when and a plain "why it changed" line.
- **Spread panel:** affected ids as chips, each linking to its own record, grouped by pen, field, bin, machine or buyer.
- **Recovery card:** action, quote, once-only stamp, expected gain and a residual warning before confirmation.
- **Valuation and refusal card:** outlet, code, discount and the release action.
- **Settlement ticket:** lines carrying record ids, amounts and whether each line is posted or still an estimate.
- **Year-boundary card:** what carries, what expires and what is re-issued in the new year.
- **Honest unavailable state:** "The engine does not publish a value for this field yet." with no placeholder number.
- **Empty state:** "No consequence records yet. They appear after an animal, field, lot, machine or buyer is affected."

## Feedback and consequences

- **Before commitment:** the quote, expected effect, residual and whether the action is once-only.
- **After commitment:** a journal line with cause and record id, an updated record and an alert that clears only when the field clears.
- **Never hide:** a downgraded value, a compounding fee, a refusal, a partial recovery or a carried year-boundary state.
- **Basis is always visible:** estimate and settled are visually distinct, and count-ups end on the settled value.
- **Duplicate attempts:** "This treatment was already applied on day 128; the receipt is in the journal" - no second charge.
- **Cross-desk consistency:** the same record id shows the same number on every desk and in the AI cockpit.
- **Receipt in the dialog:** recovery and retry keep their result on the record - gain, once-only stamp, residual, and the "already settled" line with the original receipt - rather than a toast that leaves the record unchanged-looking.
- **The deal before commitment:** the recovery quote, expected gain, residual damage and once-only status sit beside the confirm button; the comparison of settled versus estimated lines is visible before the player pays.

## Progression and unlocks

- **New player:** one record from a missed chore; read the cause and fix it.
- **Mid game:** several records per entity, spread links and recovery with residual damage.
- **Later:** year-boundary carryover, reconciliation across desks and refusal codes.
- **Mastery:** the player predicts which records will carry and budgets for them before the boundary.

## Failure and recovery

- "This effect has no record because it is still only a notice. Nothing has changed on the farm yet." -> Inspect the notice.
- "The engine does not publish a severity for this field; the record shows 'not reported'." -> Open the domain read tool.
- "This value is an estimate for the rest of today and will settle on the next tick." -> Wait for settlement.
- "Recovery already posted. Retrying will not heal the animal again." -> View the receipt.
- "The sale was refused: withdrawal active for 5 more days." -> Wait or treat under the vet plan.
- "At the year boundary this record carried: 2 fields, 1 herd and a payable." -> Open the carryover card.
- Every refusal keeps the record selected and names the next valid action.

## Workers and automation

- Crew chores create records under the worker and work order that performed them.
- AI jobs and plan-queue steps link to the same records; the cockpit shows the calls it made.
- Automation that skips work leaves a "skipped" record rather than silence.

## Accessibility and comfort

- Keyboard path: Records -> filter -> record -> tab -> action -> confirm, with focus restored on close.
- Tables expose row and column headers; severity, hold and basis are icon plus text, never color alone.
- Units (kg, L, bu, days, dollars) are always shown with tabular figures.
- Reduced motion turns the timeline into a plain list; no count-up is required to read a value.
- Plain 8th-grade copy; a domain term is explained in a tooltip on first use.
- Keyboard: directory -> filter -> record -> tab -> action -> confirm works without a pointer, Escape closes the record with focus returned to its row, and the timeline is reachable by tab order.
- At 360 px the record header, field table and timeline stack in one column with no horizontal overflow (the field table becomes labelled rows, not a sideways scroll); action buttons are 44 px targets and axe reports no serious or critical violations with the record open.

## Player mental model and learnability

- **Prerequisites:** actions have effects, effects can persist, and a record is evidence rather than a warning.
- **Likely misconception:** "If the alert is gone, the damage is gone." The correction: an alert clears only when the underlying field clears, and residual damage stays on the record.
- **First success:** opening one record and following the cause all the way to its receipt.
- **Teaching order:** notice -> record -> recovery -> refusal -> settlement -> year-boundary carryover.
- **Safe practice:** practice mode; records are read-only except for the explicit action buttons.

## Usability risks

- **A notice is mistaken for persisted state** - prevention: records label "notice" versus "persisted field"; recovery: open the underlying entity from the record.
- **An estimate is read as settled** - prevention: a basis chip on every number; recovery: compare against the settlement ticket.
- **A retry is feared to double-charge** - prevention: the "already settled" receipt with the original id; recovery: the journal keeps the single posting.
- **Trust risk: two desks show different numbers** - prevention: one record id and one basis everywhere; recovery: the reconciliation view shows both sides side by side.
- **A missing value is read as zero** - prevention: the field table says "not published" in words with no placeholder number, and the basis chip is always present; recovery: the domain read tool is offered in the same row.
- **A disabled recovery has an invisible reason** - prevention: the button stays visible with "already recovered on day 128" or "needs cash" written under it; recovery: the message links to the original receipt.
- **The record traps focus on mobile** - prevention: the record opens as a sheet with Close, Escape and focus return to the directory row; recovery: the selected record stays highlighted after closing.

## Emotional experience and pacing

- **Before:** mild suspicion - will the game actually remember this?
- **During:** focus while tracing one chain from cause to consequence.
- **After:** trust when the receipt matches what was promised.
- **Peak and ending:** the peak is a carried record that explains a year-boundary price; the ending is a clean reconciliation. Remove the feeling of being punished by an invisible system.

## Juice and feedback moments

- **Record stamps in** (level 2): the header settles from "pending" to "active" with the day; reduced motion: static header; sound: one soft stamp, opt-in.
- **Timeline trace** (level 1): one segment advances as the player selects it; reduced motion: instant highlight; sound: none.
- **Receipt reconciles** (level 2): the lines align and the delta reads zero; reduced motion: final numbers; sound: one quiet click, opt-in.
- **Year-boundary carry** (level 3, milestone): the carryover card counts the carried records and the NAV effect once; reduced motion: final card; sound: a low seasonal chime, opt-in.

## Open questions

- Should a record be per entity or per event when one event touches several entities?
- How much internal field detail is useful before the record becomes a debug screen?
- What default sort helps a student most: severity, recency or nearest deadline?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Every record names its cause, severity, affected ids, clock and basis.
- [ ] Persisted state, notices and advisory projections are visually distinct.
- [ ] A retried action shows an "already settled" receipt and never posts twice.
- [ ] A record survives the year boundary and shows exactly what carried.
- [ ] No field displays a UI-invented number; unavailable values are stated honestly.
- [ ] The same record id and value appear on every desk and in the cockpit.
- [ ] Recovery shows its cost, once-only stamp and residual damage.
- [ ] No raw tool name, JSON or id appears as a label; ids appear only in a title or a disclosure.
- [ ] Every number carries a unit and a basis chip (settled, estimate, not published); a count-up ends on the settled value.
- [ ] The recovery or retry ends in an in-dialog receipt, and a duplicate shows the original receipt without a second post.
- [ ] A disabled action states its reason in text, and a missing value is stated rather than shown as zero.
- [ ] The record is keyboard-complete and readable at 360 px with no horizontal overflow; axe reports no serious or critical violations with the record open.
- [ ] A test names the behaviour: retry posts once, and basis changes when a value settles.

## Core dependencies (out of scope)

- The persisted fields, stamps and writers behind each record are engine state; the UI reads and displays them.
- Settlement, NAV and idempotency keys are engine truth; the UI reconciles but never recomputes.
- Grades, holds, withdrawal windows and buyer refusal codes come from the engine and catalog.
- Evidence classes and run identity are audit metadata; the player UI shows basis (settled, estimate, not published) instead.
