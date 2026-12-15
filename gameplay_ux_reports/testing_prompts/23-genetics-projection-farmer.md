# Genetics projection - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/23-genetics-projection-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Needs core work - the player can run a weigh session and read the growth curve, and the herd page shows a reproduction timeline, but there is no projection card, no mating board, no projected-versus-actual comparison and no evidence label; the engine's one herd-structure projection is computed in a derived view that no UI reads.

## What the prompt asks for

- A projection helper changes nothing: no birth, cull, replacement or death is posted.
- The advisory mortality projection never overwrites the calibrated growth or survivor authority; the curves stay separate and labelled.
- Herd composition changes only from recorded reproduction interventions.
- Head count and receivable buckets match the persisted herd after every tick.
- Every claim is labelled source-verified or runtime-probed, never inferred from a helper.
- Projected and actual sit side by side so the student sees the gap.
- Animals desk herd card, breeding planner, mating board, reproduction desk, herd inventory and journal evidence labels.
- Projection card with a "planning estimate" header and a footer saying no animals are created; growth curve card drawn separately; intervention calendar; evidence badge; empty state.
- Pre-commit: the projection is stamped "planning estimate - changes nothing", the intervention is a real record with cost and date.
- In-dialog receipt: "no state change" for a projection, the record and outcome for an intervention.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Projection changes nothing | partial | yes | no | `registry-livestock-depth.ts:198-211` `growth_curve` is a read-only report; no projection card exists |
| Growth curve readable | partial | yes | no | `action-catalog.ts:1044-1053` "Weigh and draft the herd, then read the growth curve"; `livestock-growth.ts:336-370` `speciesStageReport` |
| Separate calibrated and advisory curves | no | no | no | one report only; no curve is drawn anywhere in the herd UI |
| Mating selection | no | partial | no | `registry-livestock-depth.ts:243-270` and `999-1030`; no mating board, only the raw tool form |
| Composition changes only from recorded interventions | yes | yes | no | engine `livestock-growth.ts:419-490` reproduction advance; the UI has no projection that could mutate |
| Inventory matches persisted herd | partial | partial | no | `animals-desk.tsx:2956-3000` herd board head badge; no value, no receivable buckets |
| Evidence labels on claims | no | no | no | the crop desk has `RiskAuthority` labels (`crop-plan.ts:177,225`); herd surfaces carry none |
| Projected versus actual side by side | no | no | no | no compare view for a herd |
| Projection card with estimate header and footer | no | no | no | `replacementPressure` is computed at `observe-views.ts:1073` but `observability.ts:2338-2367` returns none of it |
| Intervention calendar | no | partial | no | breeding actions exist (`action-catalog.ts:435-445,489-507`); no calendar of scheduled records |
| Pre-commit labels | partial | yes | no | the generic receipt says `explainCode(lastResult.code)` (`action-dialog.tsx:940-950`); no estimate stamp |
| Receipt "no state change" | partial | yes | no | `outcome-banner.tsx:331-348` shows `before = after` when the engine returns hashes |

Legend: yes = the surface exists and reads the engine value; partial = reachable but buried, incomplete or only after the fact; no = absent from that surface.

## Gaps

- **No projection surface.** `projectHerdStructure` (`livestock-genetics.ts:390-435`) and `replacementPressureView` (`:648-724`) exist, and the latter is projected at `observe-views.ts:1073`, but the tool read at `observability.ts:2338-2367` returns only nectar, vernalization, drainage, population split and drift - the herd projection is dropped.
- **No curve drawing.** The `growth_curve` action returns numbers in a receipt; nothing plots a survivor curve or separates a calibrated line from an advisory one.
- **No mating board.** `selectMatings` returns ranked pairs with accepted/reasons (`livestock-genetics.ts:298-360`) but the UI has no sire/dam pickers, no relatedness flags and no saved plan.
- **No evidence labels.** The herd page never marks a number source-verified or runtime-probed; the crop desk's authority chips have no herd equivalent (`crop-plan.ts:177`).
- **No intervention calendar.** Breeding, sync and embryo actions are separate catalog entries with no shared dated record list.
- **Herd value is absent from the inventory card**, so "head count and value" cannot be shown together (`observe.ts:1418-1438`).
- **The herd genetics block is not rendered.** `HerdObservation.genetics` (`observe.ts:1485-1489`) never appears in `herdSections` (`herd-plan.ts:227-345`).

## Proposed UX

- **Herd card**: actual head, average value and total value from the observation, each with an evidence badge; beside it a smaller `Projection` chip that opens the planner rather than showing a second number on the card.
- **Breeding planner** (a tab on the herd page): horizon stepper bounded to the model's range (default one generation), a survivor curve drawn with the calibrated line solid and the advisory line dashed and labelled, and a footer `Planning estimate - no animals are created by this view`.
- **Mating board**: sire and dam pickers with availability and relatedness flags, unavailable animals disabled with the reason, ranked pairs with accepted/reasons, and a `Save plan` verb that writes a plan only.
- **Reproduction desk**: a dated intervention list (`breed`, `sync`, `embryo transfer`) with cost, date and outcome once resolved, and a `Schedule` action that opens the real record form.
- **Compare strip**: two columns, `Projected (estimate)` and `Actual (persisted)`, each with its evidence badge; the gap is shown as a number and a sentence.
- **Receipt**: a projection ends with `No state change - this was a planning estimate`; an intervention ends with its record id and outcome.

## Data and server needs

- Publish `replacementPressure` (or a herd projection readout) through a real tool read so the UI is not inventing the curve (`observe-views.ts:1073`, `observability.ts:2338-2367`).
- Surface the `genetics` block of `HerdObservation` (`observe.ts:1485-1489`) in the herd desk view.
- Publish `herd.valueCents` for the inventory card.
- Add an evidence-class field to each herd number (source-verified or runtime-probed), or reuse the crop `RiskAuthority` pattern (`crop-plan.ts:177`).
- Publish the scheduled reproduction records with date, method and herd so the calendar is real.

## Accessibility

- Keyboard path: herd card -> Breeding tab -> planner -> mating board -> calendar; the mating board's add/remove controls at least 44 px.
- Estimates and settled values are distinct in text and style, not colour alone (`estimate` tags already used in `PreviewPanel`).
- Head counts carry `head`, money carries a currency label, and curve axes stay readable at small sizes with a text summary of the curve.
- At 360 px the projected/actual columns stack under labelled headers with no horizontal overflow.
- Reduced motion: the projection curve appears fully drawn; the herd count steps without animation.

## Player mental model and learnability

- **Prerequisites:** a herd changes through births, deaths and sales, and a plan is not an action.
- **Likely misconception:** that the projection is the future inventory, or that selecting matings produces births.
- **First success:** projecting a huge herd, seeing inventory unchanged, then watching one real intervention add an animal.
- **Teaching order:** growth curve -> projection -> mating plan -> real intervention -> evidence labels.
- **Safe practice:** practice mode with a small herd; projections are free and interventions can be cancelled before they resolve.

## Usability risks

- **The projection is mistaken for inventory** - prevention: separate cards, an estimate label and a "no animals created" footer; recovery: the inventory card shows the persisted count.
- **A mating selection is assumed to produce births** - prevention: the `plan only` badge and a note on the board; recovery: the calendar shows what actually resolves.
- **An evidence class is inferred from a helper** - prevention: every number carries a source badge; recovery: the journal records the source.
- **Trust risk: a projected number appears in NAV** - prevention: NAV uses persisted inventory only and the projection card says so; recovery: the finance statement reconciles.
- **A disabled horizon hides its bound** - prevention: the stepper states the model's range; recovery: the default generation is shown.

## Emotional experience and pacing

- **Before:** the excitement of a plan - this herd could be huge.
- **During:** confusion as nothing changes, then clarity as the cards separate.
- **After:** satisfaction when a real intervention lands and the projection updates.
- **Peak and ending:** the peak is the first real birth from a recorded intervention; the ending is a projected-versus-actual reconciliation. Remove the feeling that planning is pointless - the plan's job is to choose the intervention.

## Juice and feedback moments

- **Projection curve draws** (level 1): the line appears with an `estimate` watermark; reduced motion: full curve immediately; sound: none.
- **A real intervention resolves** (level 3): the herd card gains an animal with a birth record and a date; reduced motion: static count and record; sound: a soft young-animal call, opt-in.
- **Held exploit: the projection mutates inventory** (level 3): a static "Finding: a planning helper changed the herd" banner holds the row until acknowledged; reduced motion: same banner; sound: none - never a reward.

## Open questions

- Should projections be shown at all if they cannot act, or only as a comparison after an intervention?
- How do we teach "helper versus mechanic" without a lecture?
- Should mating selections ever be directly actionable, or always need an intervention record?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal or receipt and can be inspected.
- [ ] No birth, cull, replacement or death is posted by a projection helper.
- [ ] The advisory curve does not overwrite the calibrated growth or survivor authority.
- [ ] Only recorded reproduction interventions change herd composition.
- [ ] Every claim is labelled source-verified or runtime-probed.
- [ ] The projection, mating board and inventory show no raw tool name, JSON or herd id; `projection` and `intervention` are explained in plain words.
- [ ] Head counts carry `head`, money carries a currency label, the horizon is bounded, and every projected value is labelled an estimate.
- [ ] Projected and actual sit side by side with their evidence class.
- [ ] A projection ends in a receipt that says `no state change`, and only a recorded intervention changes the inventory.
- [ ] At 360 px the comparison has no horizontal overflow, and axe reports no serious or critical violations with the calendar open.

## Core dependencies (out of scope)

- The herd projection and mating selection are advisory engine helpers with no live tick caller (`livestock-genetics.ts`).
- The calibrated survivor curve is engine authority; the advisory re-export is not the settlement authority.
- The canonical tick systems are the only authority that changes head counts (`livestock-growth.ts`).
- State invariants that reject projected head counts are engine checks.
- Publishing the replacement-pressure view is a server projection change; until then the UI cannot draw the curve from engine values.
