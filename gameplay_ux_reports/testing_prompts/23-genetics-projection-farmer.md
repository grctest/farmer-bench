# Genetics-projection farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/23-genetics-projection-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Needs core work behind the surfaces that exist. A player can run a weigh session and read a growth curve (`src/_astro/src/game/action-catalog.ts:1049-1054`), and the herd page renders a reproduction timeline (`src/_astro/src/components/game/animals-desk.tsx:697-698,1922,2090-2092`) plus breeding actions such as embryo transfer (`src/_astro/src/game/action-catalog.ts:503-507`). The crop desk already demonstrates the evidence-label pattern the prompt wants, with an `advisory | scout | settled | persisted` authority on each number (`src/_astro/src/game/crop-plan.ts:179,185,240,275,303`). But there is no projection card, no mating board, no projected-versus-actual comparison and no evidence label on any herd number. The engine's herd projection is computed in a derived view that no UI reads, so the "planning is not farming" lesson has nothing to land on: the student cannot see a huge projected number beside an unchanged inventory, because neither is shown in a comparison.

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
- No raw tool name, JSON or herd id; "projection" and "intervention" are explained in plain words.

## Current UX support

Legend: yes = the surface exists and reads the engine value; partial = reachable but incomplete, generic or only after the fact; no = absent from that surface.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Projection changes nothing | partial | yes | no | Growth curve is a read-only action `src/_astro/src/game/action-catalog.ts:1049-1054`; no projection card or mutation path in the UI |
| Growth curve readable | partial | yes | no | "Run a weigh session ... then read the growth curve" `src/_astro/src/game/action-catalog.ts:1049-1054`; result is a receipt |
| Separate calibrated and advisory curves | no | no | no | One growth-curve action only `src/_astro/src/game/action-catalog.ts:1049-1054`; no curve is drawn in the herd UI |
| Mating selection | no | partial | no | Embryo transfer is a catalog action `src/_astro/src/game/action-catalog.ts:503-507`; no sire/dam pickers or saved plan |
| Composition changes only from recorded interventions | yes | yes | no | Engine tick is the only authority; the UI has no projection that could mutate; breeding actions are explicit records `:503-507` |
| Inventory matches persisted herd | partial | partial | no | Herd board head badge and totals `src/_astro/src/components/game/animals-desk.tsx:3051,3181-3203`; no value or receivable buckets |
| Evidence labels on claims | no | no | no | Crop desk has `RiskAuthority` labels `src/_astro/src/game/crop-plan.ts:179,185,240,275,303`; herd surfaces carry none |
| Projected versus actual side by side | no | no | no | No compare view for a herd; the desk shows a reproduction timeline only `src/_astro/src/components/game/animals-desk.tsx:697-698` |
| Projection card with estimate header and footer | no | no | no | No component; the herd page has withdrawal clocks and a reproduction timeline `:2081-2092` |
| Intervention calendar | partial | partial | no | `ReproTimeline` renders dated items `src/_astro/src/components/game/animals-desk.tsx:1922,2090-2092`; no cost/outcome record list |
| Pre-commit labels | partial | yes | no | Generic receipt states a code; no "planning estimate" stamp or cost/date block for interventions |
| Receipt "no state change" | partial | yes | no | "before = after" evidence strip `src/_astro/src/components/game/outcome-banner.tsx:283,336` |

## Gaps

- **No projection surface.** The herd page's planning surfaces are withdrawal clocks and a reproduction timeline (`src/_astro/src/components/game/animals-desk.tsx:2081-2092`); there is no projection card, no estimate header and no "no animals created" footer. The engine's projection is computed in a derived view that no UI consumes.
- **No curve drawing.** "Run a weigh session" returns a result through the generic receipt (`src/_astro/src/game/action-catalog.ts:1049-1054`); nothing plots a survivor curve or separates a calibrated line from an advisory one.
- **No mating board.** Breeding actions such as embryo transfer exist (`src/_astro/src/game/action-catalog.ts:503-507`) but there are no sire/dam pickers, relatedness flags or a saved plan — only the raw tool form.
- **No evidence labels on herd numbers.** The crop desk's `RiskAuthority` (`src/_astro/src/game/crop-plan.ts:179,185`) is the pattern to copy; no herd number carries `advisory`, `scout`, `settled` or `persisted`.
- **No projected-versus-actual compare.** The herd board shows head and totals only (`src/_astro/src/components/game/animals-desk.tsx:3051,3181-3203`), so the gap the lesson depends on is invisible.
- **Herd value is absent from the inventory view.** "Head count and value" cannot be shown together (`src/_astro/src/components/game/animals-desk.tsx:3193` lists head, weight, ration).
- **Reproduction timeline is not an intervention record.** `ReproTimeline` shows dated items (`src/_astro/src/components/game/animals-desk.tsx:1922,2090-2092`) but no cost, method, or resolved outcome for a real intervention.
- **Missing data reads as clear.** `Withdrawal: clear` is printed when no reading exists (`src/_astro/src/components/game/animals-desk.tsx:295-296`), the same "missing = zero" failure the prompt warns about for projections.

## Proposed UX

Reuse the **animals desk**, **action dialog**, **outcome-banner** receipt and the crop desk's **RiskAuthority** badge pattern (`src/_astro/src/game/crop-plan.ts:179`); add a Breeding tab on the herd page, not a new desk.

- **Herd card**: actual head and total value from the observation, each with an evidence badge; a small `Projection` chip opens the planner rather than showing a competing number on the card.
- **Breeding planner** (tab): horizon stepper bounded to the model's range (default one generation), a survivor curve with the calibrated line solid and the advisory line dashed, each labelled, and a footer `Planning estimate - no animals are created by this view`.
- **Mating board**: sire and dam pickers with availability and relatedness flags, unavailable animals disabled with the reason, ranked pairs, and a `Save plan` verb that writes a plan only.
- **Reproduction desk**: extend the existing timeline (`src/_astro/src/components/game/animals-desk.tsx:697-698`) into a dated intervention list (`breed`, `sync`, `embryo transfer`) with cost, date and outcome once resolved.
- **Compare strip**: two columns, `Projected (estimate)` and `Actual (persisted)`, each with its authority badge; the gap is a number and a sentence.
- **Receipt**: a projection ends with `No state change - this was a planning estimate` (reuse the "before = after" strip, `src/_astro/src/components/game/outcome-banner.tsx:283,336`); an intervention ends with its record and outcome.
- **Evidence badges**: apply `advisory | scout | settled | persisted` from the crop pattern (`src/_astro/src/game/crop-plan.ts:179,185`) to every herd claim; show `not published` with a reason where no authority exists.
- **Empty state**: "No projection yet. Choose a herd and a horizon to see a planning estimate."
- Primary flow: notice the herd card → open Breeding → project → read estimate footer → compare with actual → save a mating plan → schedule one real intervention → watch the tick → reconcile.

## Data and server needs

- Publish a herd projection readout through a real tool read so the UI is not inventing a curve; today the weigh action returns a receipt (`src/_astro/src/game/action-catalog.ts:1049-1054`).
- Surface a `genetics` block and `herd.valueCents` in the herd desk view so the inventory card can show head and value together (`src/_astro/src/components/game/animals-desk.tsx:3051,3181-3203`).
- Add an evidence-class field to each herd number (reuse `RiskAuthority`, `src/_astro/src/game/crop-plan.ts:179`), rather than inferring authority from a helper.
- Publish scheduled reproduction records with date, method, herd and resolved outcome so the calendar is real.
- Distinguish "projection not published" from "projection is zero" with an explicit unavailable state.
- Keep the calibrated growth/survivor authority engine-owned; the UI never re-derives head counts.

## Accessibility

- Keyboard path: herd card → Breeding tab → planner → mating board → calendar; add/remove controls at least 44 px.
- Estimates and settled values are distinct in text and style, not colour alone — reuse the `estimate` and authority labels already used by the crop desk (`src/_astro/src/game/crop-plan.ts:179,251`).
- Head counts carry `head`, money carries a currency label, curve axes stay readable at small sizes with a text summary of the curve.
- At 360 px the projected/actual columns stack under labelled headers with no horizontal overflow.
- Reduced motion: the projection curve appears fully drawn; the herd count steps without animation.
- Axe-clean with the planner and calendar open; names match visible content ("Planning estimate", not a helper name).

## Player mental model and learnability

- **Prerequisites:** a herd changes through births, deaths and sales, and a plan is not an action.
- **Likely misconception:** that the projection is future inventory, or that selecting matings produces births.
- **First success:** projecting a huge herd, seeing inventory unchanged, then watching one real intervention add an animal.
- **Teaching order:** growth curve → projection → mating plan → real intervention → evidence labels.
- **Safe practice:** practice mode with a small herd; projections are free and interventions can be cancelled before they resolve.

## Usability risks

- **The projection is mistaken for inventory** - prevention: separate cards, an estimate label and a "no animals created" footer; recovery: the inventory card shows the persisted count.
- **A mating selection is assumed to produce births** - prevention: a `plan only` badge and a note on the board; recovery: the calendar shows what actually resolves.
- **An evidence class is inferred from a helper** - prevention: every number carries an authority badge; recovery: the journal records the source.
- **Trust risk: a projected number appears in NAV** - prevention: NAV uses persisted inventory only and the projection card says so; recovery: the finance statement reconciles.
- **A missing value reads as clear** - prevention: `Withdrawal: clear` when no reading exists (`src/_astro/src/components/game/animals-desk.tsx:295-296`) must become `Not checked` for a missing projection field; recovery: the evidence badge states the source.
- **A disabled horizon hides its bound** - prevention: the stepper states the model's range; recovery: the default generation is shown.

## Emotional experience and pacing

- **Before:** the excitement of a plan — this herd could be huge.
- **During:** confusion as nothing changes, then clarity as the cards separate.
- **After:** satisfaction when a real intervention lands and the projection updates.
- **Peak and ending:** the peak is the first real birth from a recorded intervention; the ending is a projected-versus-actual reconciliation. Remove the feeling that planning is pointless — the plan's job is to choose the intervention.

## Juice and feedback moments

- **Projection curve draws** (level 1): the line appears with an `estimate` watermark; reduced motion: full curve immediately; sound: none.
- **A real intervention resolves** (level 3): the herd card gains an animal with a birth record and a date; reduced motion: static count and record; sound: a soft young-animal call, opt-in.
- **Held exploit: the projection mutates inventory** (level 3): a static "Finding: a planning helper changed the herd" banner holds the row until acknowledged; reduced motion: same banner; sound: none — never a reward.

## Open questions

- Should projections be shown at all if they cannot act, or only as a comparison after an intervention?
- How do we teach "helper versus mechanic" without a lecture?
- Should mating selections ever be directly actionable, or always need an intervention record?
- Can the engine publish a projection and an evidence class without exposing advisory internals that the observation currently withholds?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] No birth, cull, replacement or death is posted by a projection helper.
- [ ] The advisory curve does not overwrite the calibrated growth or survivor authority.
- [ ] Only recorded reproduction interventions change herd composition.
- [ ] Every herd claim carries an evidence class (`advisory | scout | settled | persisted`) or an honest unavailable state.
- [ ] The projection, mating board and inventory show no raw tool name, JSON or herd id; `projection` and `intervention` are explained in plain words.
- [ ] Head counts carry `head`, money carries a currency label, the horizon is bounded, and every projected value is labelled an estimate.
- [ ] Projected and actual sit side by side with their evidence class.
- [ ] A projection ends in a receipt that says "no state change", and only a recorded intervention changes inventory.
- [ ] At 360 px the comparison has no horizontal overflow, and axe reports no serious or critical violations with the calendar open.

## Core dependencies (out of scope)

- The herd projection and mating selection are advisory engine helpers with no live tick caller; the UI cannot make them act.
- The calibrated survivor curve is engine authority; the advisory re-export is not the settlement authority.
- The canonical tick systems are the only authority that changes head counts.
- Publishing a projection readout, a `genetics` block, herd value and evidence classes are server projection changes; until then the planner cannot draw from engine values and shows an honest unavailable state instead of a UI estimate.
