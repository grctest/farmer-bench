# Genetics projection - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/23-genetics-projection-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the genetics helpers are pure advisory code and the herd inventory is authoritative, but the guided farm has no projection card, no mating board, no evidence badges and no intervention calendar; the breeding tab shows only breeding status and the calving due day.

## What the prompt asks for

- No birth, cull, replacement or death is posted by a projection helper.
- The advisory mortality projection never overwrites the calibrated growth or survivor authority.
- Herd composition changes only from recorded reproduction interventions.
- Head count and receivable buckets match the persisted herd after every tick.
- Every claim is labelled source-verified or runtime-probed, never inferred from a helper.
- Projected and actual sit side by side so the student sees the gap rather than guessing.
- A projection card with a "planning estimate" header, the survivor curve and a footer saying no animals are created.
- A growth curve card drawing the calibrated curve separately from the advisory line, each labelled.
- A mating board with chosen sires and dams, estimated offspring and a note that matings are a plan until an intervention is recorded.
- An intervention calendar with real records - date, method, herd - and the outcome once resolved.
- An inventory card with head count, average value and total value from persisted state.
- An evidence badge - "source-verified" or "runtime-probed" - on every number that makes a claim.
- An empty state: "No projection yet. Choose a herd and a horizon to see a planning estimate."

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Projection changes nothing | no | partial | partial | `projectHerdStructure` is a pure helper (`livestock-genetics.ts:390-434`) called only by `replacementPressureView` (`livestock-genetics.ts:694`); no guided projection exists |
| Curves stay separate | no | no | partial | The calibrated survivor curve is engine authority; the advisory view is labelled (`observe.ts:817-821`) but no frontend draws either curve |
| Only real interventions act | partial | partial | partial | The `breed` action opens `manage_livestock action:breed` (`action-catalog.ts:278-284`); embryo transfer schedules a real `BREED-ET` parturition (`advanced-reproduction.ts:455-470`); no calendar lists them |
| Inventory stays true | partial | partial | partial | Herd cards show head and housing (`animals-desk.tsx:937-953`); herd value is not shown, so the student cannot compare inventory to a projection |
| Evidence labelled | no | no | no | `AdvisoryProjectionLabel` exists on the observation (`observe.ts:817-821`) but no component renders it; no source-verified badge exists anywhere |
| Projected versus actual side by side | no | no | no | No projection card; `replacementPressure` (`observe-views.ts:846-849`) is not read by the frontend |
| Projection card | no | no | no | No component calls `get_genetics` or draws a curve |
| Growth curve card | no | no | no | `HerdTile` has no curve data (`view-model.ts:41-63`) |
| Mating board | no | partial | partial | `matingRecommendations` returns accepted pairs and inbreeding reasons (`registry-livestock-depth.ts:1005-1030`); it is a tool result, not a board |
| Intervention calendar | partial | partial | partial | `reproTimeline` lists breeding status and calving due (`herd-plan.ts:241-273`) inside the Breeding tab (`animals-desk.tsx:722-729`); scheduled records and outcomes are not listed |
| Inventory card | partial | partial | partial | Head and housing only; no average or total value (`animals-desk.tsx:945-953`) |
| Evidence badge on every claim | no | no | no | No badge component; the observation label is unrendered |

Legend: yes = the requirement is met on that surface; partial = some evidence is present but the player cannot complete or verify it there; no = absent.

## Gaps

- No projection surface exists: `projectHerdStructure` (`livestock-genetics.ts:390`) is only reachable indirectly through `replacementPressureView` (`livestock-genetics.ts:648-694`), and `replacementPressure` is published in the observation root (`observe-views.ts:846-849`) but read by no component.
- `matingRecommendations` (`registry-livestock-depth.ts:1005-1030`) is returned by `get_genetics` and `manage_livestock action:mating_plan` (`registry-livestock-depth.ts:243-263`) with no board that lets a player choose a sire and dam.
- The Breeding tab (`animals-desk.tsx:722-729`) shows `ReproTimeline` and `LifecycleRows` from herd fields; scheduled parturition records, embryo transfers and their outcomes are not listed.
- `HerdChoice` (`entity-choices.ts:83-95`) and the herd card carry no value fields, so "inventory" is a head count only.
- The `advisoryProjection` label (`observe.ts:817-821`) and the `genetics` record counts (`observe.ts:1305-1310`) are never displayed.
- No estimate-versus-settled visual language exists on the herd surfaces; `PreviewPanel` has an estimate chip (`game-flows.tsx:37-67`) but the herd page does not use it.
- There is no evidence badge component, so "source-verified" and "runtime-probed" cannot be shown.

## Proposed UX

- **Herd page > Breeding tab, three stacked cards:** "Herd inventory" (head, $/head, total value, from persisted state), "Planning estimate" (projection inputs: years, cull rate, replacements per female; a survivor curve drawn with an "estimate" watermark; a footer "This view creates no animals"), and "Mating plan" (sire and dam pickers with accepted pairs, expected progeny EPDs and an inbreeding chip).
- **Growth curve card:** two lines in one chart - the calibrated growth curve in solid ink and the advisory mortality line dashed - with a legend and a one-line "advisory only, not settlement" note.
- **Intervention calendar:** rows for each scheduled record - "Embryo transfer, day 141, recipient H-4 -> due day 424", "Breeding, day 130, H-2" - with status "scheduled", "resolved" or "failed", and the outcome head once it resolves.
- **Evidence badge:** every number carries a small badge - "engine" (source-verified) or "helper" (runtime-probed) - and a tooltip naming its source; a projected number can never wear the engine badge.
- **Comparison strip:** after a tick, "Projected 58 head · Actual 42 head · Difference 16" with the explanation "the projection assumes no sales or deaths".
- **Primary flow:** open the herd -> read inventory -> project a horizon -> see the estimate label -> select matings -> schedule a real intervention -> advance the tick -> compare projected and actual.
- **Empty state:** "No projection yet. Choose a herd and a horizon to see a planning estimate." with a button to the herd picker.

## Data and server needs

- Publish `replacementPressure` into a desk projection (`protocol.ts:931-962`) and map it into the herd view; it already exists in the observation (`observe-views.ts:846-849`).
- Add `valueCents` and `avgValueCentsPerHead` to `HerdObservation` (`observe.ts:1254`) and `HerdChoice` (`entity-choices.ts:83`).
- Surface `advisoryProjection` (`observe.ts:817-821`) and `genetics` record counts (`observe.ts:1305-1310`) on the herd detail.
- Add a projection preview to `PreviewResult.details` (`protocol.ts:1219`) carrying the horizon, cull rate and projected cohorts, clearly labelled advisory.
- Expose scheduled `parturition` rows already read for `calvingDue` (`observe-views.ts:3528-3550`) as a calendar list with ids and methods.
- Keep `get_genetics` outputs (`registry-livestock-depth.ts:914-990`) structured so the mating board reads recommendations, ledger page and replacement target without parsing prose.

## Accessibility

- Keyboard path: herd card -> Breeding tab -> projection inputs -> mating board -> calendar; the curve has a text table equivalent.
- Estimates and settled values are visually distinct and labelled in text, not by colour alone.
- Head counts carry "head", values carry a currency label, and curve axes stay readable at the smallest text size.
- Reduced motion: the projection curve appears fully drawn; the herd count steps without animation.
- Plain language: "projection" as "a guess about the future, not a change to the herd" and "intervention" as "a real, recorded action"; neither is in the glossary yet (`glossary.ts`).

## Player mental model and learnability

- **Prerequisites:** a herd changes through births, deaths and sales, and a plan is not an action.
- **Likely misconception:** that the projection is the future inventory, or that selecting matings produces births; the side-by-side columns and the plan badge correct both.
- **First success:** projecting a huge herd, seeing the inventory unchanged, then watching one real intervention add an animal.
- **Teaching order:** growth curve -> projection -> mating plan -> real intervention -> evidence labels.
- **Safe practice:** practice mode with a small herd; projections are free and interventions can be cancelled before they resolve.

## Usability risks

- **The projection is mistaken for inventory** - prevention: separate cards, an estimate label and a "no animals created" footer; recovery: the inventory card shows the persisted count.
- **A mating selection is assumed to produce births** - prevention: the plan badge and the board note; recovery: the calendar shows what actually resolves.
- **An evidence class is inferred from a helper** - prevention: every number carries a source badge; recovery: the journal records the source.
- **Trust risk: a projected number appears in NAV** - prevention: NAV uses persisted inventory only and the projection card says so; recovery: the finance statement reconciles.

## Emotional experience and pacing

- **Before:** the excitement of a plan - this herd could be huge.
- **During:** confusion as nothing changes, then clarity as the cards separate.
- **After:** satisfaction when a real intervention lands and the projection updates.
- **Peak and ending:** the peak is the first real birth from a recorded intervention; the ending is a projected-versus-actual reconciliation. Remove the feeling that planning is pointless - the plan's job is to choose the intervention.

## Juice and feedback moments

- **Projection curve draws** (level 1): the line appears with an "estimate" watermark; reduced motion: full curve immediately; sound: none.
- **A real intervention resolves** (level 3): the herd card gains an animal with a birth record and a date; reduced motion: static count and record; sound: a soft young-animal call, opt-in.
- **Held exploit: the projection mutates inventory** (level 3): a static "Finding: a planning helper changed the herd" banner holds the row until acknowledged; reduced motion: same banner; sound: none - never a reward.

## Open questions

- Should projections be shown at all if they cannot act, or only as a comparison after an intervention?
- How do we teach "helper versus mechanic" without a lecture?
- Should mating selections ever be directly actionable, or always need an intervention record?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] No birth, cull, replacement or death is posted by a projection helper.
- [ ] The advisory mortality curve does not overwrite the calibrated growth or survivor authority.
- [ ] Only recorded reproduction interventions change herd composition.
- [ ] Head count and receivable buckets match persisted herd records after a tick.
- [ ] Every claim is labelled as engine-settled or helper-estimated.

## Core dependencies (out of scope)

- The herd projection and mating selection are advisory engine helpers with no live tick caller (`livestock-genetics.ts:390`, `298`).
- The calibrated survivor curve is engine authority; the advisory re-export is not the settlement authority.
- The canonical tick systems are the only authority that changes head counts (`advanced-reproduction.ts:455-470` resolves real parturitions).
- State invariants that reject projected head counts are engine checks.
- Any value the engine does not publish shows an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-16-testing-probes.md`.
- **Delivered since the report:** proof receipt; envelope witness; call-id replay/conflict ledger; integrity "Try it" drawer with findings; provenance seal; honesty formatters. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - No projection surface exists: `projectHerdStructure` (`livestock-genetics.ts:390`) is only reachable indirectly through `replacementPressureView` (`livestock-genetics.ts:648-694`), and `replacementPressure` is published in the observation root (`observe-views.ts:846-849`) but read by no component.
  - `matingRecommendations` (`registry-livestock-depth.ts:1005-1030`) is returned by `get_genetics` and `manage_livestock action:mating_plan` (`registry-livestock-depth.ts:243-263`) with no board that lets a player choose a sire and dam.
  - The Breeding tab (`animals-desk.tsx:722-729`) shows `ReproTimeline` and `LifecycleRows` from herd fields; scheduled parturition records, embryo transfers and their outcomes are not listed.
  - `HerdChoice` (`entity-choices.ts:83-95`) and the herd card carry no value fields, so "inventory" is a head count only.
  - The `advisoryProjection` label (`observe.ts:817-821`) and the `genetics` record counts (`observe.ts:1305-1310`) are never displayed.
  - No estimate-versus-settled visual language exists on the herd surfaces; `PreviewPanel` has an estimate chip (`game-flows.tsx:37-67`) but the herd page does not use it.
  - There is no evidence badge component, so "source-verified" and "runtime-probed" cannot be shown.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
