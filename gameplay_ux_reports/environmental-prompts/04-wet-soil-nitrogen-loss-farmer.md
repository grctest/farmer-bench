# Wet-soil nitrogen loss - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/04-wet-soil-nitrogen-loss-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The current Crop desk does publish the pieces the prompt needs — a per-field Nitrogen planner with soil N pools (`soilNitrateKgHa`, `soilAmmoniumKgHa`, `activeOrganicNKgHa`, `residueKgHa`), the daily flux split into `mineralisationKgHa`, `denitrificationKgHa` and `leachingKgHa`, an uptake gauge with the engine's sufficiency word, and the MRTN band (`src/_astro/src/game/input-plan.ts:527-655`; `src/_astro/src/components/game/crop-desk.tsx:1252-1381`). A plain-language leaching warning already appears when leaching is positive (`src/_astro/src/components/game/crop-desk.tsx:1347-1359`), and the glossary defines Nitrogen, Leaching, Split application and MRTN (`src/_astro/src/game/glossary.ts:729-760`). But the prompt's core fantasy — a readable bank balance with a saturation state, a four-row flux ledger, a mass-balance receipt with a residual, a drainage interaction and an honest wet-spring retention note — has no dedicated surface. Fluxes are collapsed into one joined line with no day or cause, soil N is shown in lb/ac while pool/flux use kg/ha on the same card, the field is a raw monospace id, and no balance/residual or retention state is projected anywhere. The seasonal flip side is a single "Soil N … lb/ac · credit … uptake" line in the recap (`src/_astro/src/game/season-recap.ts:461-502`). This is learnability and honesty support with the explanation layer still missing.

## What the prompt asks for

- Read mineral N and a saturation band per field before any application decision.
- Attribute warm, wet days to mineralization into the plant-available pool.
- Show denitrification and leaching as separate named loss pathways, never one silent "N decreased".
- Show tile drainage as a lever on waterlogging and loss timing.
- Reconcile applied N, uptake, export and losses against the measured pool change, with a visible residual.
- Show wet-spring retention state at application time, including "not applied" when the engine does not pass it.
- Keep the application preview honest: product, nutrient units, cost, retention state, expected pool change, labelled as an estimate where it is one.
- Surface saturated-spell, leaching-rate and pool-below-demand warnings with field and number.
- Keep the result in an in-dialog receipt and the journal, not a vanishing toast.
- Connect loss pathways to yield and profit in the season recap so timing is a lesson.
- Cover Manual soil/fertilize forms and an AI cockpit view of the N calls and rejected codes.
- Meet named-field, unit, 360 px, 44 px, axe-clean and reduced-motion standards.

## Current UX support

Legend: yes = a dedicated, labelled player-facing surface; partial = the value is reachable only through a generic list, card or log; no = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Mineral N pool before applying | partial | partial | partial | `src/_astro/src/game/input-plan.ts:595-598,618-626` projects nitrate/ammonium/organic/residue kg/ha; `src/_astro/src/components/game/crop-desk.tsx:1280-1293,1327-1331` renders one "Soil pool kg/ha" line. The same card shows `soil N … lb/ac` (`crop-desk.tsx:1298-1302`) — two unit systems in one view. |
| Saturation band per field | partial | partial | partial | `src/_astro/src/components/game/field-desk.tsx:1035-1064,1137-1142` publishes `pondedMm` and `pondedModelled`; `:1258-1262` prints "No ponding reported." or a depth. No dry/moist/saturated/ponded band with a reason. |
| Mineralization shown as a gain | partial | partial | partial | `src/_astro/src/game/input-plan.ts:599,624`; `src/_astro/src/components/game/crop-desk.tsx:1269-1279,1347-1359` lists "mineralisation …" in a joined daily-flux line with no sign, day or cause. |
| Denitrification as its own row | partial | partial | partial | `src/_astro/src/game/input-plan.ts:600,625`; `src/_astro/src/components/game/crop-desk.tsx:1273-1275,1355` — a label inside one line, not a row with an icon and signed number. |
| Leaching as its own row | partial | partial | partial | `src/_astro/src/game/input-plan.ts:601-603,626`; `src/_astro/src/components/game/crop-desk.tsx:1276-1278,1355` plus the warning `src/_astro/src/components/game/crop-desk.tsx:1356-1358`. |
| Drainage influence on saturation/loss | partial | partial | partial | `src/_astro/src/components/game/field-desk.tsx:1042-1043,1088,1143-1148,1263-1269` shows a drainage-retained fraction and basis; `src/_astro/src/components/game/water-desk.tsx:353,469-474,1777,1911-1931` lists drainage records. No link from drainage to the N flux line. |
| Balance receipt with residual | no | no | no | No receipt builder exists for a nutrient mass balance; the generic receipt is `src/_astro/src/components/game/action-dialog.tsx:1043-1102` and settlement details are flattened in `src/_elysia/app/src/sessions/preview-details.ts:20-64`. |
| Wet-spring retention state / "not applied" | no | no | no | No retention member in `NitrogenPlannerView` (`src/_astro/src/game/input-plan.ts:527-558`); the glossary's split-application entry (`src/_astro/src/game/glossary.ts:746-751`) is advice, not a per-application state. |
| Fertilize preview with nutrient units + pool change | partial | partial | partial | `src/_astro/src/game/action-fields.ts:578-584` has a rate in lb/ac with min 0 and no max/step; N-P-K itemization appears only in advisory copy (`src/_astro/src/components/game/crop-desk.tsx:888-901`). The dialog preview stage is `src/_astro/src/components/game/action-dialog.tsx:477-524`. |
| In-dialog receipt persisted after confirm | partial | partial | partial | `src/_astro/src/components/game/action-dialog.tsx:1043-1102` keeps a ReceiptStage with `ToolReceipt` and `onDoAnother`, but its lines come from settled tool details, not a before→after pool or retention line. |
| Saturated-spell / leaching warnings | partial | partial | partial | Leaching warning exists (`src/_astro/src/components/game/crop-desk.tsx:1356-1358`); saturated soil copy exists in `src/_astro/src/game/language.ts:921`, but no spell length, leaching-rate norm or pool-vs-demand warning is bound to a field and number. |
| Season N ledger linking to yield | partial | partial | partial | `src/_astro/src/game/season-recap.ts:461-502` shows advisory soil N/credit/uptake and explicitly says "yield response and retention are not published per field" (`:499`). Weather rows are farm-level (`season-recap.ts:393-427`). |
| Named entities, units, 360 px | no | partial | partial | Raw field ids are rendered in font-mono (`src/_astro/src/components/game/crop-desk.tsx:1297`; `src/_astro/src/game/input-plan.ts:587-591`). `FieldTile.label` exists but falls back to id (`src/_astro/src/game/view-model.ts:163-221`). Buttons are 24-36 px (`src/_astro/src/components/ui/button.tsx:21-31`). |
| Empty state | no | n/a | n/a | The planner renders nothing when views are empty (`src/_astro/src/components/game/crop-desk.tsx:1253`), with no "no fluxes yet" explanation. |
| AI cockpit N calls and rejections | partial | partial | partial | The cockpit is a live log/timeline (`src/_astro/src/components/ai/live-output.tsx:71-99`); it does not group soil-N, drainage or fertilize calls by field. |

## Gaps

- **No pool card and no saturation state.** `fieldEnvironmentRows` (`src/_astro/src/components/game/field-desk.tsx:1066-1188`) publishes ponding but never a saturation band or its reason; `FieldEnvironmentBoard` (`:1198-1309`) prints a depth or "No ponding reported." The Nitrogen planner (`src/_astro/src/components/game/crop-desk.tsx:1252-1381`) shows kg/ha pools and an uptake gauge but no mineral-N headline or state chip.
- **The flux list is one line.** `nitrogenPlannerViews` carries mineralization, denitrification and leaching (`src/_astro/src/game/input-plan.ts:599-603`) but the renderer joins them into a single sentence (`src/_astro/src/components/game/crop-desk.tsx:1269-1279,1347-1359`) with no sign, icon, day or spell. A cause cannot be read from it.
- **No mass balance or residual.** Nothing reconciles applied N, uptake, export and the measured pool change. `attributeLosses` sums *loss percentages* from linked records (`src/_astro/src/game/harvest-attribution.ts:239-289`), which is a different accounting and cannot stand in for a kg/ha balance.
- **No drainage↔N interaction at the point of decision.** Drainage retention lives on the Field environment board (`src/_astro/src/components/game/field-desk.tsx:1263-1269`) and Water desk (`src/_astro/src/components/game/water-desk.tsx:1911-1931`); the N flux line sits elsewhere with no cross-link.
- **Retention cannot be shown honestly because it is not published.** `NitrogenPlannerView` has no retention member (`src/_astro/src/game/input-plan.ts:527-558`) and the fertilizer preview never mentions it; a "not applied" state therefore has nowhere to come from.
- **Unit inconsistency on one card.** Soil N is lb/ac (`src/_astro/src/components/game/crop-desk.tsx:1298-1302`) while pool, flux and uptake are kg/ha (`:1327-1331,1320-1325,1347-1359`). The prompt requires one unit across pool, receipt and journal.
- **No wet-spell card or season N ledger.** `weatherRows` reports only farm maximum rain, a gap to regional normal, regime and dome armed state (`src/_astro/src/game/season-recap.ts:393-452`); `inputRows` reports advisory N and uptake and disclaims per-field yield response (`:461-502`).
- **Raw tool names and ids can leak.** The Winter wheat card prints `get_field_status` in player copy (`src/_astro/src/components/game/winter-wheat-card.tsx:304`) and `enablingTool` values verbatim (`:324-327`); the planner shows raw field ids (`src/_astro/src/components/game/crop-desk.tsx:1297`).
- **Unbounded rate.** `fertilise_field.rate_lb_ac` has `min: 0` but no maximum or step (`src/_astro/src/game/action-fields.ts:578-584`), so "bounded and defaulted" is not met.

## Proposed UX

- **Reuse the Crop desk, no new desk.** Add a `Nitrogen` section above the existing planner: a headline `Mineral N 61 kg N/ha` with a saturation chip (`moist · ponding 0 mm`) and a small trend line. Feed it from the existing pool and ponding projections; label the pool "engine reading" and the trend "estimate" when it is a projection.
- **Expand the joined flux line into four rows.** Under `Daily N flux`, render `+ mineralized 6`, `− denitrified 4`, `− leached 8`, `− drainage removal 2 kg N/ha`, each with icon + word + sign, and a total line. Add the causing day/spell in small text when the engine publishes it; otherwise "cause not published" — never a guessed day. Keep the existing leaching sentence as the explanatory sub-line (`src/_astro/src/components/game/crop-desk.tsx:1356-1358`).
- **Balance receipt in the same section.** A two-column ledger: *added* (fertilizer, mineralization) against *removed* (uptake, export, denitrification, leaching), ending in `Measured pool change 12 kg N/ha · residual 4 kg N/ha`. If a term is unpublished, render "not published" in that row rather than 0. The residual is never forced to zero.
- **Fertilize wizard as the existing action dialog.** Prefill field and product; itemize N-P-K units on the product card; rate as a bounded stepper in kg product/ha with a `kg/ha` unit chip and a defensible default; show pool, saturation, cost, wet-spring state and expected pool change before Review. Where retention is unavailable, show the literal line `Wet spring: retention not applied` — not a silent discount, and no fabricated number.
- **In-dialog receipt stays put.** On confirm, keep the ReceiptStage open (`src/_astro/src/components/game/action-dialog.tsx:1043-1102`) with product, units, pool before→after, cost, retention line or "not applied", and residual, plus `Do another field`. The journal line repeats the same figures.
- **Wet spell card in the Field environment board.** When ponding exceeds a published spell length, add one block: days, mm, saturation peak and the loss split by pathway, with a link back to the flux rows.
- **Season recap `N ledger`.** One row per field: applied, uptake, export, each loss pathway, measured pool change, residual, and the settled yield/margin — labelled advisory where the engine only publishes an estimate.
- **Empty state:** `No nitrogen fluxes recorded yet. Warm, wet days start the ledger.` linking to the field.
- **Primary flow:** Crop desk → notice saturation chip → open Nitrogen section → read flux rows → read balance → open Fertilize → preview → confirm → read receipt → find the line again in the recap.
- **Reused building blocks and mode treatment:** the existing action dialog for the Fertilize wizard and its receipt, `MetricGauge` for pool/uptake, `NotPublished` for missing fluxes, the plan queue for the spreader work order, the crew panel for operator/machine, the journal/inbox for the posted line, Records for the flux history and the season recap for the N ledger. Guided Farm gets the card-and-dialog flow above at juice level 2; Manual exposes the same pool/flux values through field-status and soil-report schema forms with field and product pickers at level 1; the AI cockpit shows the soil-N, drainage and fertilize calls with their returned deltas in its log/timeline (`src/_astro/src/components/ai/live-output.tsx:71-99`) at level 0-1, with no celebration. Suggestions may point to the next read but never commit an application.

## Data and server needs

- Project a `NitrogenBalanceView` from the existing flux and pool fields: pool kg N/ha, saturation band + reason, four signed flux rows with day/spell, applied, uptake, export, measured pool change and residual, each with unit and published/unpublished status (`src/_astro/src/game/input-plan.ts:527-655`).
- Publish a per-application retention state (`applied` / `not applied` / `not published`) into the forecast/receipt so the UI can say "not applied" rather than guess (`src/_elysia/app/src/sessions/preview-details.ts:20-64` already bounds and redacts seed-like keys; keep this field out of the seed filter).
- Add an upper bound and step to `fertilise_field.rate_lb_ac` (`src/_astro/src/game/action-fields.ts:578-584`) sourced from the engine band, and echo nutrient units beside the rate.
- Standardize units: emit kg N/ha everywhere in this view, or convert the lb/ac advisory once at the projection boundary and label the conversion.
- Expose drainage retention alongside the flux rows on the same field observation (`src/_astro/src/components/game/field-desk.tsx:1088-1148` already reads it).
- Keep seed/provenance redaction intact: `previewDetails` skips `/seed/i` keys (`src/_elysia/app/src/sessions/preview-details.ts:8,30`). Field ids are not sensitive but must not be the player-facing label; publish a display name or compose one.
- Server observation is assembled from engine projections in `src/_elysia/app/src/sessions/observation.ts:17-77`; add the balance there rather than deriving it in the client.

## Accessibility

- Keyboard path: Crop desk → Nitrogen section → flux row → Fertilize dialog → Review → Confirm; the action dialog focuses the first field control (`src/_astro/src/components/game/action-dialog.tsx:282-285`) and the focus trap restores focus on close (`src/_astro/src/hooks/use-focus-trap.ts:54-57`).
- Escape currently opens a discard prompt only when the form is dirty and does nothing on a pristine dialog or at the receipt stage (`src/_astro/src/components/game/action-dialog.tsx:262-271`); add a visible Close on every stage.
- Every flux uses icon + word + sign; gains/losses never rely on colour. `MetricGauge` exposes `aria-valuetext` with markers and an `estimate` tag (`src/_astro/src/components/common/game-ui.tsx:138-207`), so extend the uptake gauge text to name the limiting status.
- Units: kg N/ha everywhere, tabular figures; saturation chip reads "saturated" in words.
- Reduced motion: the pool trend renders statically and count-ups snap; `prefers-reduced-motion` and `data-motion='reduced'` are already honoured (`src/_astro/src/styles/global.css:216-218,263-264`).
- 360 px: stack the balance columns into labelled added/removed lists; no horizontal overflow; 44 px steppers/date controls. Current buttons are 24-36 px (`src/_astro/src/components/ui/button.tsx:21-31`).
- Axe was not run in this static pass; scan the dialog, the `<progress>` gauges and the new ledger.

## Player mental model and learnability

- **Prerequisites:** the student knows N feeds the crop, water moves through soil and drainage removes water.
- **Likely misconception:** applied N stays put until the crop uses it. The wet spell card shows the same field before and after saturation with the loss split, so the pool is visibly leaky.
- **First success:** reading the balance after a wet spell and seeing mineralization add N while leaching removed more.
- **Teaching order:** pool → saturation → mineralization → denitrification/leaching → drainage → timing → balance. The glossary already covers Nitrogen, Leaching, Split application and MRTN (`src/_astro/src/game/glossary.ts:729-760`); add denitrification and mineralization terms.
- **Safe practice:** Practice mode; applications previewed, and a wet-spring loss replayed, not punished, in season one.

## Usability risks

- **"More fertilizer always helps"** - prevention: the balance shows what leaves after application and the timing note warns of a wet spring; recovery: the season N ledger compares applications with the measured pool.
- **The pool is trusted as exact** - prevention: label it an engine reading with its inputs and an estimate tag on projections (`src/_astro/src/components/game/crop-desk.tsx:1369-1374` already disclaims advisory values); recovery: keep the flux history inspectable.
- **Leaching blamed on drainage alone** - prevention: separate denitrification and leaching rows and show drainage volume beside both; recovery: replay the wet spell from the card.
- **Trust risk: an implied retention discount** - prevention: `Wet spring: retention not applied` beside the rate; recovery: the receipt has no retention line. Today there is no retention field to show (`src/_astro/src/game/input-plan.ts:527-558`).
- **Unavailable flux read as zero** - prevention: "not published" in the row, never 0; recovery: the next published flux fills it.
- **Rate accepts any number** - prevention: clamp to the engine band on blur with the range stated (`rate_lb_ac` is currently unbounded, `src/_astro/src/game/action-fields.ts:578-584`); recovery: the receipt and ledger reconcile the settled cost.

## Emotional experience and pacing

- **Before:** watchful — a wet forecast and a pool that matters.
- **During:** concentration while choosing apply, wait or drain.
- **After:** clarity from the balance, good news or bad.
- **Peak and ending:** the wet spell resolving and the balance closing; the ending is the season N ledger. Remove the feeling of a silent drain: every loss is named.
- Today the beat is muted: one flux line and a leaching sentence on a dense desk card (`src/_astro/src/components/game/crop-desk.tsx:1347-1359`), so the resolution has no moment.

## Juice and feedback moments

- **Wet spell ends** (level 2): the saturation chip steps down and the four flux rows settle; reduced motion: final rows only; sound: soft water fade, opt-in.
- **Balance closes** (level 2): the residual line settles with a small tick when within tolerance; reduced motion: static tick; sound: one neutral click, opt-in.
- **Application completes** (level 3, earned): the pool figure counts to its settled value and the balance gains an added row; reduced motion: final figures; sound: a spreader pass, opt-in.
- Policy check: guided default 2, milestones 3, manual 1, cockpit 0-1 (`src/_astro/src/game/juice.ts:4-16`); decision surfaces stay at 1. No celebration for a routine flux.

## Open questions

- Does the residual teach better in kg N/ha or as a percent of applied N?
- Should the wet-spring note ever block an application, or only advise?
- How much drainage detail is useful before the Nitrogen section becomes an engineering screen?
- Can students distinguish mineralization (a gain) from denitrification (a gas loss) from one card, or does it need a first-use explainer?

## Acceptance criteria

- [ ] A student completes the core task without reading JSON or a tool name.
- [ ] Every expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The pool card shows mineral N and saturation before any application.
- [ ] A saturated spell visibly removes N, split into denitrification and leaching.
- [ ] Tile drainage is shown as an influence on saturation and loss timing.
- [ ] The balance reconciles applied, uptake, export and losses against the pool change, residual included.
- [ ] The retention state is shown honestly, including "not applied".
- [ ] An unpublished flux shows "not published", never zero.
- [ ] No raw tool name, JSON or field id appears; fields and products are named.
- [ ] The rate is bounded and unit-labelled with nutrient units itemized; one unit system is used on the card.
- [ ] The wizard shows pool, saturation, cost and retention before Confirm, and the receipt repeats them.
- [ ] At 360 px the balance stacks with no overflow, controls are 44 px and the dialog is axe serious/critical clean.
- [ ] A test names the behaviour: a saturated spell posts denitrification and leaching as separate rows and the receipt balances.

## Core dependencies (out of scope)

- Mineralization, denitrification, nitrate leaching and the N mass balance are engine systems; the UI reads them and never recomputes them.
- Tile drainage volume and its effect on saturation remain engine authority.
- Wet-spring retention at fertilizer completion is engine wiring; the UI reports its state and cannot apply a discount itself.
- Crop uptake, yield and harvest settlement remain engine authority.
- The client `irrigationEstimate`/`droughtBand` helpers (`src/_astro/src/game/water-plan.ts:297-330,899-926`) must not be reused to fabricate an N flux or a balance term.
