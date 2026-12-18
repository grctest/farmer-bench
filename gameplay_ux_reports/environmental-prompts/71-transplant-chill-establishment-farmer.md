# Transplant chill and establishment - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/71-transplant-chill-establishment-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The Nursery card honestly reads the engine's night-cold establishment estimate, shows the seeded night low with a frost band, prints the warm-window alternative on the card and even declares the counterfactual `Not published` (`src/_astro/src/components/game/nursery-card.tsx:80,182-192,216-250,310-313`). But the hand-off is not a decision surface: `Plant this batch…` opens a generic form prefilled with a raw `batchId`, with no field/night picker, no expected-versus-warm comparison at the point of choice, no Hold action and no in-dialog receipt (`nursery-card.tsx:251-266,296-309`). Settled population is also unpublished, so the stand card can show a credit split but not the population a hand-off implied (`nursery-card.tsx:318-321`, `src/_astro/src/components/game/field-stand-card.tsx:520-569`).

## What the prompt asks for

- A batch card showing readiness, plug count, age, night temperature and planting window before hand-off.
- The night cold as a band with a frost word and its uncertainty, not a bare date.
- Establishment derived from seeded night weather and shown as an estimate, never as a caller bonus.
- A hand-off dialog that consumes one batch exactly once and sets field population from the persisted factor.
- A night/date chosen from candidate nights with low bands, not typed free text.
- Tonight's expected establishment and population compared with the warm-window alternative before Confirm.
- A Hold action that keeps the batch and shows the next window with its aging risk.
- A stand card with emerged population, establishment and the quality effect.
- A journal line naming the night temperature and an in-dialog receipt with `Plant another batch` before Done.
- A season recap comparing the cold night with a warm counterfactual, only when one was actually run.
- Pickers over ids: batch and field chosen by crop, plugs and readiness, with no raw `batchId` shown.
- Accessibility: 360 px stacking, 44 px Confirm and Hold, tabular percentages, axe clean with the dialog open.

## Current UX support

Legend: yes = a dedicated, labelled surface exists; partial = the value or verb exists but is generic, raw or unlabelled; no = absent from the mode.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Batch card: readiness, plugs, night, window | partial | partial | partial | `src/_astro/src/components/game/nursery-card.tsx:124-175`; batch age is not rendered; AI projection at `src/_elysia/app/src/sessions/observation.ts:3113-3127` |
| Night forecast band + frost word | partial | no | partial | Frost risk and night low on the card (`nursery-card.tsx:28-29,163-173,193-215`); no candidate-night picker |
| Establishment shown as an estimate | yes | no | partial | `nursery-card.tsx:80,182-192`; observation publishes `expectedEstablishmentPct` (`observation.ts:3075-3077,3179`) |
| Warm-window alternative on the card | partial | no | no | Card copy at `nursery-card.tsx:216-250`; no comparison inside a decision surface |
| Hand-off dialog with field/night pickers | no | no | no | `onOpenAction('plant-transplants', { batchId })` opens the generic form (`nursery-card.tsx:251-266`, `src/_astro/src/game/action-catalog.ts:1579-1587`) |
| One batch consumed exactly once | no | no | no | Only a text hint (`src/_astro/src/game/hints.ts:35-36`); no UI guard or receipt |
| Settled population / implied population | no | no | no | `Settled population` is `NotPublished` (`nursery-card.tsx:318-321`) |
| Stand card population, establishment, quality | partial | no | no | Credit/stand split is shown (`src/_astro/src/components/game/field-stand-card.tsx:520-569`); no quality effect |
| Hold action with aging risk | no | no | no | Only Plant and Raise buttons (`nursery-card.tsx:296-309`) |
| Season recap warm counterfactual | no | no | no | Card declares `Not published` (`nursery-card.tsx:310-313`); no recap rows (`src/_astro/src/game/season-recap.ts:1206-1219`) |
| Empty state | partial | n/a | n/a | Card's no-batch copy (`nursery-card.tsx:60-71,83-86`) |
| Job / work-order queue | no | no | no | Only the generic work-orders desk (`src/_astro/src/components/game/work-orders-desk.tsx:77-81`) |
| Picker over id | no | no | no | Raw `batch.batchId` displayed and used as prefill (`nursery-card.tsx:121-123,258-260`), `nurseryFieldId` at `136` |
| In-dialog receipt | no | no | no | No bespoke hand-off dialog exists |

## Gaps

- **The hand-off has no decision surface.** `onOpenAction('plant-transplants', { batchId })` (`nursery-card.tsx:251-266`) passes a raw batch id into the generated form; there is no field picker, no candidate-night list, no side-by-side establishment comparison and no receipt.
- **Required inputs have no curated controls.** `extraInputs: ['batchId','frostOverride']` (`action-catalog.ts:1587`) has no entry in `action-fields.ts`'s field metadata, so the player sees a schema field rather than a batch/night choice.
- **The population a hand-off implies cannot be shown.** `Settled population` is `NotPublished` (`nursery-card.tsx:318-321`), so the dialog cannot state what percent of target the chosen night produces.
- **The one-batch rule is prose only.** `hints.ts:35-36` advises checking the frost gate but nothing in the UI consumes the batch once or shows the completed hand-off on the card.
- **Hold is missing.** `nursery-card.tsx:296-309` offers only `Plant this batch…` and `Raise a batch…`; a frost night offers no safe way to wait with the aging risk visible.
- **The stand card has no quality effect.** `populationBonusSplit` (`field-stand-card.tsx:543-569`) shows credit, stand, basis and enabling tool but no quality consequence.
- **The counterfactual is honestly absent.** `NotPublished` (`nursery-card.tsx:310-313`) and the recap's no-counterfactual rule (`season-recap.ts:795-801`) mean no warm-night comparison can ever be claimed.
- **Ids reach the player.** Raw `batchId` (`nursery-card.tsx:121-123,258-260`), `nurseryFieldId` (`136`) and printed `enablingTool` strings (`290,342`) bypass the humanising helpers in `tool-labels.ts:51-67`.
- **Manual and AI are thin.** The Manual column is a schema form (`src/_astro/src/islands/PlayScreen.tsx:17,839`) and the AI column a job log (`src/_astro/src/islands/AIScreen.tsx:62,229`), neither with a night comparison.

## Proposed UX

- **Nursery desk summary** keeps the existing batch cards but adds batch age, a tray count and a readiness percent with a `Ready` chip; the night low is a number with a band and a `Frost expected` word, never colour alone.
- **Hand-off dialog** in the shared `step | preview | receipt` shell (`action-dialog.tsx:115,474-506`): a batch picker by crop/plugs/readiness (consumed batches removed), a field picker by name/acres/prepared state, and a short list of candidate nights each with its low band and frost word. No free date field and no visible id.
- **Preview block** above Confirm: `Tonight, 2 °C — expected establishment 62% (estimate), about 1,240 plants` beside `Warm window in 2 days, 11 °C — expected establishment 94% (estimate), about 1,880 plants`, with the batch aging note. Both figures carry `estimate` and the night band that produced them.
- **Hold action** as an equal option in the dialog and on the card: `Hold the batch`, with the next window and the aging risk spelled out.
- **Receipt** after confirm: batch, field, date, night low, establishment (settled factor), population set and `Plant another batch` then `Done`; the card then shows the completed hand-off with field and date instead of an id.
- **Stand card** gains the settled population against target, the establishment percent and the resulting quality note, with the journal line naming the night temperature.
- **Season recap** prints a warm-window comparison only where the engine actually ran one; otherwise the existing `Not published` note stays (`season-recap.ts:795-801`).
- **Work order** for the transplant appears in the plan queue and Crew panel with batch, field and window, so automation can hold a batch on frost while the commit stays explicit.
- **Per-mode:** Guided Farm gets the dialog, comparison, Hold and receipt; Manual keeps the schema form but gains a read-only night band and factor; the AI cockpit shows readiness, night low, factor, hand-off call and resulting population as honest status rows.

## Data and server needs

- Add batch age and a named night-low band/frost word to `transplantDeskView` (`src/_elysia/app/src/sessions/observation.ts:3060-3183`), which currently publishes `expectedEstablishmentPct`, `nightMinC`, `nightWeatherFactor`, `frostFailedStandRisk` and `windowForecast` (`3081-3110`) but not age or a named band.
- Publish the implied population for each candidate night and the settled population after hand-off, so the receipt can reconcile rather than show `NotPublished` (`nursery-card.tsx:318-321`).
- Expose the batch-consumed-once state and the completed hand-off's field/date as typed observation fields, not a text hint (`hints.ts:35-36`).
- Publish a quality effect on the stand (`field-stand-card.tsx:520-569` currently has only a credit split) and a warm counterfactual only if the engine ran it (`observation.ts:383,1067`).
- Replace raw batch/field ids and printed `enablingTool` strings with picker labels via `tool-labels.ts:51-67`.
- Privacy: nursery data is farm state; no operator keys or model prompts belong on the card.

## Accessibility

- Keyboard path: Batch card → Transplant → batch/field picker → candidate-night list → Review → Confirm; Escape closes with a discard guard if the night changed and focus returns to the batch card. Hold is reachable without leaving the dialog.
- The night dial pairs a frost word with the number and band; the establishment estimate's accessible name includes its percentage and the word `estimate`.
- Percentages and populations use tabular figures; units (°C, %, plants) are written on every value.
- Reduced motion: the stand fills without animation; existing reduced-motion rules suppress `fb-rise`/`fb-stamp` (`src/_astro/src/styles/global.css:216-235`).
- Plain copy for establishment, hardening off and plug via the glossary (`src/_astro/src/game/glossary.ts:80-85`).
- At 360 px the batch card and hand-off dialog stack in one column; the night dial, comparison rows and field picker fit without horizontal overflow; Confirm and Hold are 44 px targets.
- Axe serious/critical clean with the dialog open; accessible names match visible content and colour is never the only carrier of the frost state.

## Player mental model and learnability

- **Prerequisites:** transplants need to root, cold nights slow or kill establishment, and a batch is finite.
- **Likely misconception:** "If the batch is ready, plant it." Readiness is not a safe night — the dialog shows both side by side.
- **First success:** a warm hand-off producing a full stand, with the receipt naming the night low.
- **Teaching order:** batch readiness → night forecast → factor → hand-off → stand → counterfactual (only if run).
- **Safe practice:** practice mode with a hardy crop and a mild first night; Hold is free and the comparison is visible.

## Usability risks

- **The factor is read as a guarantee** — prevention: label it an estimate with the night band; recovery: the stand card reconciles the settled population.
- **The batch is double-consumed** — prevention: the dialog shows one batch and one field, and consumed batches leave the picker; recovery: the card shows the completed hand-off and the journal names it.
- **The warm-window cost is hidden** — prevention: show batch aging, the next window and the establishment difference in the same block; recovery: Hold keeps the batch with its aging risk visible.
- **Trust risk: a population that disagrees with the factor shown** — prevention: the stand card displays the factor and the population together with the journal night line; recovery: a discrepancy line names the gap instead of hiding it.
- **A frost night is disabled with no reason** — prevention: the candidate carries `Frost expected — stand may fail` and the warm night stays selectable; recovery: Hold offers the next window with its risk.
- **An unpublished value is read as zero** — prevention: `Settled population not published`, never 0 plants; recovery: the card keeps the last settled stand and names the gap.
- **A consumed batch is offered again** — prevention: the picker removes it; recovery: the receipt and journal show the field and date.

## Emotional experience and pacing

- **Before:** parental pride in the trays and a glance at the night forecast.
- **During:** a focused decision as the frost band narrows, on a calm level-1 surface.
- **After:** the satisfaction of a full stand or the quiet lesson of a cold night — never a mystery number.
- **Peak and ending:** the peak is the hand-off confirmation; the ending is the stand card. Remove the feeling that the weather is arbitrary.

## Juice and feedback moments

- **Batch reaches ready** (level 2): the tray card fills and the ready chip appears; reduced motion: static chip; sound: a soft chime, opt-in.
- **Hand-off completes** (level 3): the plugs set into the field and the stand meter fills; reduced motion: final meter; sound: one planter pass, opt-in.
- **Frost warning** (level 2): the night dial turns to a frost word with the warm alternative; reduced motion: static card; sound: one low note, opt-in.
- **Hold placed** (level 1): the batch chip reads `Held — next window in 2 days`; reduced motion: static chip; sound: none.

## Open questions

- How much of the establishment formula should the player see versus only its inputs and the band?
- Should the nursery be its own desk or a tab on the field desk, given the existing Nursery card placement?
- Is a warm counterfactual best shown in the recap or immediately after hand-off, and can it ever be honest without a second run?
- What should the batch picker do when two batches share a crop and readiness?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation ending in a receipt.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The batch card shows readiness, plugs, night temperature and the window.
- [ ] Establishment is derived from night weather, not a caller-supplied bonus, and is labelled an estimate.
- [ ] One hand-off consumes one batch exactly once and the card shows the completed hand-off.
- [ ] The stand card shows the settled population and the quality effect.
- [ ] A warm-window counterfactual appears only where the engine ran one; otherwise `Not published` is shown.
- [ ] No raw tool name, JSON or batch id appears; batch and field are pickers showing crop, plugs and readiness.
- [ ] Night is chosen from candidate nights with low bands, and establishment is unit-labelled and estimate-labelled.
- [ ] The dialog compares tonight with the warm window before Confirm and the receipt repeats night low and settled stand.
- [ ] At 360 px there is no horizontal overflow, Confirm and Hold are 44 px, and axe is serious/critical clean with the dialog open.
- [ ] A test names the behaviour: a frost night lowers persisted establishment, one hand-off consumes the batch once, and the stand card shows factor with population.

## Core dependencies (out of scope)

- Establishment from night temperature, batch consumption and population are engine transplant rules; the UI displays them.
- Night temperature comes from engine weather; the UI shows the band and the frost flag, never recomputes it.
- Yield and NAV effects remain engine settlement; a warm counterfactual is only shown if the engine actually ran it.
- Publishing a settled population and a hardening trend are engine data needs; until then the card keeps an honest `Not published` state.
