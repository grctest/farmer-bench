# Spray-ticket writer farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/85-spray-ticket-writer-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The current dashboard has the ingredients of a spray ticket but not the ticket: `spray_field` and `scout_field` actions, curated rate/water-volume/nozzle hints, a Crop Protection decision drawer with a disabled reason, a Coverage Receipt that prints exact engine coverage with an "exact engine value" guarantee, and work orders with coverage notes. There is no Ticket composer with required fields and a completeness meter, no stop-rule card, no read-back comparison, no drift-exposure band, and no activate/pause/verify controls in the Guided Farm catalog. The receipt is generic and cannot price a breach or show instruction quality.

## What the prompt asks for

- See inputs: crop stage, scouting, trafficability, wind/rain, buffers, sensitive neighbours, inventory and qualified operators.
- A Ticket composer with grouped fields (What, Where, How much, Safety), required fields actually required, and a completeness meter naming each missing field.
- Drift-exposure preview labelled estimate with a band that changes with ticket completeness.
- A stop-rule card with wind/rain/visibility thresholds and a will-pause/will-continue state.
- A read-back that compares the ticket identity and day before activation.
- Execution board with machine, operator, start time, coverage, costs and pause/resume/cancel.
- A breach receipt with crossing time, observed weather and charge.
- Coverage verification comparing planned and applied; harvest/sale residue and quality gates.
- In-dialog receipts for booking and execution with `Do another`.
- No raw ticket/machine id as a primary label; blank optional fields say "not set", not zero.

## Current UX support

Legend: yes = named surface; partial = generic/flat; no = nothing in the dashboard.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Field inputs: pressure, stage, wind, trafficability | partial | partial | partial | `src/_astro/src/components/game/pest-desk.tsx:1484` FieldConditionCard; facts `:236-249` |
| Scout action | yes | partial | partial | `scout_field` `src/_astro/src/game/action-catalog.ts:245-249` |
| Ticket composer with required fields | no | no | no | no composer in `src/_astro/src/components/game/pest-desk.tsx` or `field-desk.tsx` |
| Completeness meter naming missing fields | no | no | no | no such component in `src/_astro/src/components/` |
| Rate / buffer / stop thresholds bounded and defaulted | partial | partial | partial | `spray_field` hints `src/_astro/src/game/action-fields.ts:565-577`; no stop-rule fields |
| Drift-exposure estimate band | no | partial | no | no drift band in any view |
| Stop-rule card with current reading | no | no | no | no stop-rule component |
| Read-back identity/day comparison | no | no | no | no read-back surface |
| Book pass | partial | partial | partial | `spray_field` `src/_astro/src/game/action-catalog.ts:235-239`; drawer `src/_astro/src/components/game/pest-desk.tsx:1454-1470` |
| Activate / pause / resume / cancel | no | no | no | zero catalog entries for activate_work_order / pause_work_order |
| Coverage verification planned vs applied | partial | partial | no | `src/_astro/src/components/game/coverage-receipt.tsx:39-80, 192-301` |
| Coverage stated as exact engine value | yes | no | no | `src/_astro/src/components/game/coverage-receipt.tsx:180` |
| Breach receipt with reading, time, charge | no | no | no | no breach component |
| Qualified operator shown / unavailable with reason | partial | partial | no | worker options with groups at `src/_astro/src/game/entity-options.ts:24-30` |
| In-dialog receipt with `Do another` | partial | partial | partial | `src/_astro/src/components/game/action-dialog.tsx:1043-1133` generic |
| Residue/quality at harvest and sale | partial | partial | no | residue test action `src/_astro/src/game/action-catalog.ts:910-914` |

## Gaps

- No Ticket composer exists. `src/_astro/src/components/game/pest-desk.tsx:1390-1494` is an option comparison drawer, not a field-by-field ticket with required markers and a completeness meter.
- No completeness meter names missing fields; the closest is `requiredInputsOf` in `src/_astro/src/components/game/action-dialog.tsx:943`, which marks fields required but does not show a meter or "not set" wording.
- `spray_field` field hints expose only rate, water volume and nozzle (`src/_astro/src/game/action-fields.ts:565-577`); buffer metres, stop thresholds, read-back and map reference are not curated, so they fall into the generic schema form.
- There is no drift-exposure band anywhere; the engine's drift inputs are not projected as an estimate with a range.
- No stop-rule card exists. `activate_work_order`, `pause_work_order`, `verify_field` and `get_verification_status` have zero Guided Farm catalog entries, so execution control is unavailable in Guided Farm.
- No read-back comparison surface exists.
- The Coverage Receipt is the strongest related surface (`src/_astro/src/components/game/coverage-receipt.tsx:192-301`) but it shows worked vs planned acres for a running zoned pass, not a ticket quality grade or a breach.
- The receipt is generic (`src/_astro/src/components/game/action-dialog.tsx:984-1007, 1043-1133`) and cannot show instruction text as advisory when the engine does not consume it.
- A blank optional field is not named "not set"; the schema form shows "(unset)" for enums (`src/_astro/src/components/forms/schema-form.tsx:409`) but numeric blanks can read as zero.
- FieldPassPlanner (`src/_astro/src/components/game/field-pass-planner.tsx:204-260`) handles stone/weed/cover-mix, not a spray ticket - reusing it without relabelling would be misleading.

## Proposed UX

- **Ticket composer** as a dialog over the Pests desk: four grouped sections (What, Where, How much, Safety) with a completeness meter that names each missing field in place. Every required field blocks the review step; blank optional fields read "not set" and offer a map-derived default with its source.
- **Drift-exposure preview**: buffer, wind, downwind deposition estimate and a labelled band, placed beside a complete-ticket band so a vague ticket's higher priced exposure is a visible choice. Reuse `PreviewPanel` style but keep decision surfaces at level 1.
- **Stop-rule card**: wind, rain and visibility thresholds as bounded numbers with units and sensible defaults, each with the current reading and a will-pause/will-continue state.
- **Read-back confirmation**: a two-column text table comparing ticket identity and day with what the applicator read; activation stays disabled until it matches.
- **Execution board** on the existing Work Orders desk: machine and operator pickers where unavailable choices stay listed with reasons (serviced, off shift, unqualified), start time, coverage so far and costs, plus pause/resume/cancel controls routed through new catalog actions.
- **Breach receipt**: crossing time, observed weather, charge and any complaint, with `Do another`; attribute the charge to the pass, not the worker.
- **Coverage verification** reuses `CoverageReceipt` and adds planned vs applied with a pass or finding, keeping the "exact engine value" note.
- **Reused building blocks**: Office dialog, Shop, Records, More Tools, plan queue, suggestions, inbox, farm map, holdings, crew panel, weather, action dialog, schema-driven forms, entity pickers, AI cockpit.

## Data and server needs

- Expose `book_work_order`, `activate_work_order`, `pause_work_order` and `verify_field` in the Guided Farm catalog with order/machine/operator prefill keys.
- Publish ticket completeness, required-field names, instruction-text advisory status and the drift term (with band) in the result/projection; never derive a UI grade when the engine does not score instruction text.
- Publish stop-rule readings and breach events (time, observed weather, charge, complaint) in the work-order view.
- Publish qualified operators and machine readiness with reasons in `entity-options.ts`-compatible grouped options.
- Keep the exact-coverage guarantee from `src/_astro/src/components/game/coverage-receipt.tsx:180` - the UI must not recompute a percentage.
- Server projections pass through `src/_elysia/app/src/redact.ts:47-95`; machine and ticket ids stay secondary text, never primary labels.

## Accessibility

- Completeness meter names each missing field; no colour-only red field.
- Rates show units (L/ac), money is tabular, estimates are labelled.
- Composer is keyboard-complete with field-level errors announced via the action dialog (`src/_astro/src/components/game/action-dialog.tsx:1227-1239`).
- Read-back comparison is a two-column text table; reduced motion removes coverage animations (`src/_astro/src/styles/global.css:216`).
- 360 px: grouped fields, stop-rule card and read-back table stack to one column; 44 px targets on Book, Activate and pause/resume; names match visible labels; axe clean.
- A blank optional field reads "not set"; the drift band carries "estimate" and its range.

## Player mental model and learnability

- **Prerequisites:** a ticket tells someone else what to do.
- **Likely misconception:** a blank ticket is harmless, or the read-back is a formality. Show the drift term and identity check before the first pass.
- **First success:** write a complete ticket and see a clean pass with no breach.
- **Teaching order:** required fields → read back → book → execute → verify.
- **Safe practice:** practice mode; tickets editable before activation; a cancelled pass keeps its record.

## Usability risks

- **A vague ticket looks fine** - prevention: completeness meter and named missing fields; recovery: fill them.
- **A breach is discovered only at the end** - prevention: stop-rule state visible during execution; recovery: pause and rebook.
- **The instruction grade is assumed to matter** - prevention: "advisory" labelled when it is; recovery: the drift term shown when it changes.
- **The buffer is copied wrong** - prevention: map-derived default with source; recovery: recompute from the map.
- **Trust risk: a breach charge is read as a worker fine** - prevention: receipt attributes it to the pass; recovery: no worker-blaming copy.
- **Book is disabled with no visible reason** - prevention: the missing required field is named beside the button; recovery: the link focuses that field.
- **A blank optional field reads as zero** - prevention: "not set" plus an offered default; recovery: the field names its source once filled.

## Emotional experience and pacing

- **Before:** focus - the field is waiting and the wind is moving.
- **During:** careful writing and the tension of watching the stop rule; decision surfaces at level 1.
- **After:** pride in a clean pass; a lesson in a priced breach.
- **Peak and ending:** the peak is a pass stopped just in time; the ending is the season ticket book. Remove pointless paperwork: every field must visibly change what the pass costs or does.

## Juice and feedback moments

- **Ticket completes** (level 2): the completeness meter closes and Book enables; reduced motion: static meter; sound: none.
- **Pass executes** (level 2): coverage fills along the field and cost settles; reduced motion: final coverage; sound: soft engine pass, opt-in.
- **Breach priced** (level 2): a calm receipt card shows reading and charge; reduced motion: static card; sound: one low tone, opt-in.

## Open questions

- How much field detail belongs on one ticket screen?
- Should a blank ticket be blocked outright, or allowed with a higher priced risk?
- How do we teach stop rules without making the player afraid to ever spray?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The composer names each missing field and shows completeness before booking.
- [ ] Drift exposure is labelled estimate and changes with completeness.
- [ ] A stop-rule breach produces a receipt with reading, time and charge.
- [ ] The read-back is compared to ticket identity and day.
- [ ] If instruction text is advisory, the UI says so instead of a fake grade.
- [ ] Coverage verification compares planned and applied values.
- [ ] No raw tool name, JSON, ticket id or machine id is a primary label.
- [ ] Rate, buffer, stop thresholds and acres are bounded, unit-labelled and defaulted.
- [ ] Booking and execution end in receipts with `Do another`; a breach receipt carries reading, time and charge.
- [ ] The composer renders at 360 px without horizontal overflow and passes axe clean.
- [ ] A test names the behaviour: booking with a missing buffer names the field and prices the higher band, never 0 m.

## Core dependencies (out of scope)

- Ticket parsing, completeness scoring and drift multipliers are engine rules.
- Stop-rule weather and breach pricing are engine/weather settlement.
- Scheduler execution, coverage, efficacy and residue sale gates are engine truth.
- Exposing execution controls in the Guided Farm catalog is a frontend/server action-surface change; the engine tools already exist.
