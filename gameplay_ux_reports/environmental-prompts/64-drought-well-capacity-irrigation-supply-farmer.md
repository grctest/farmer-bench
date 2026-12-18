# Drought well-capacity irrigation supply - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/64-drought-well-capacity-irrigation-supply-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The Water desk already prints three distinguishable rows — season limit used/left, "Today's well capacity" in ML and LPM, and today's pumping energy in kWh and cents — and the irrigation wizard estimates volume, energy and cost and then shows a settled-season receipt (`src/_astro/src/components/game/water-desk.tsx:650-697`, `src/_astro/src/components/game/irrigation-pass-wizard.tsx:326-449`). But the wizard never checks the requested megalitres against what the drought-discounted well can actually deliver, so no shortfall or enabling action can be shown before Confirm; the well figure on the card is the raw farm-wide total, and the drought is a percentage with a tone rather than a named severity word (`src/_astro/src/game/water-plan.ts:899-925`). The right-side capacity discount, energy-per-ML and harvest attribution therefore remain engine facts that the player cannot see or reconcile.

## What the prompt asks for

- Three separate numbers on the Water card: well capacity discounted by drought severity, pumping energy per megalitre, and the annual limit left.
- A named drought severity band beside the capacity discount, kept off the right ledger — severity discounts the well, not the right.
- An irrigation pass as a weighable decision: litres needed, litres deliverable, which field and crop stage, and what the energy costs.
- A three-line preview (needed / deliverable / shortfall) above the energy and limit lines, all labelled estimates until the engine settles.
- A pass over capacity clamped or refused with the shortfall, the drought named as the cause and a concrete enabling action.
- Depth bounded to the deliverable volume, with the shortfall written at the input and a default from the last pass or the stage need.
- Field and right pickers that show crop, stage, capacity and remaining ML — never an id or a raw gate code.
- A right ledger with priority year, seniority, curtailment risk and remaining volume, readable without pretending the well can be argued upward.
- A clamped/refused pass carried into a field water-stress state and an attributed yield consequence at harvest.
- A per-pass receipt that repeats requested and applied depth, ML delivered and charged, energy in cents and the limit left.
- Honest labels: capacity is an estimate derived from flow × condition × drought severity; a 0 ML right is not unlimited.
- Accessibility: text plus bar, consistent units (mm, ML, LPM, kWh, cents), 360 px stacking, 44 px chips, axe clean with the wizard open.

## Current UX support

Legend: yes = a dedicated, labelled surface exists for this mode; partial = the value or verb exists but is raw, buried, unlabelled or only in the generic form; no = absent from the mode.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Water card: limit used/left, well ML, LPM, energy | yes | partial | partial | `src/_astro/src/components/game/water-desk.tsx:650-686` prints Limit/Used/Left, "Today's well capacity", LPM and kWh/cents; Manual is the generic schema form (`src/_astro/src/islands/PlayScreen.tsx:17,839`); AI reads job output (`src/_astro/src/islands/AIScreen.tsx:18,229`) |
| Drought severity as a named band | partial | partial | partial | `src/_astro/src/game/water-plan.ts:899-925` returns a percentage plus a `tone` only; `src/_astro/src/components/game/water-desk.tsx:688-697` prints the raw `source` key, not a Severe/Moderate/Mild word |
| Well capacity discounted by drought | partial | partial | partial | `src/_astro/src/components/game/water-desk.tsx:662-679` shows the raw farm total; the engine's own drought-adjusted view is not read by the desk (`src/_astro/src/game/water-plan.ts:928-949`) |
| Three distinct numbers kept apart | partial | partial | partial | Limit ML, capacity ML/LPM and energy kWh are separate rows (`water-desk.tsx:650-686`), but energy is per day, not per ML, and the drought sits on the well row only by source key |
| Energy per ML and cents | partial | partial | partial | `src/_astro/src/components/game/water-desk.tsx:243,301-320` reads `energyCostCentsPerKwh`; the wizard matches a loose record phrase (`src/_astro/src/components/game/irrigation-pass-wizard.tsx:92-97`) rather than a published rate |
| Stage-weighted need in the pass | partial | partial | partial | `src/_astro/src/game/water-plan.ts:297-330,1099-1137` builds a stage-weighted planner; the wizard's estimate is depth × acres × rate (`irrigation-pass-wizard.tsx:207-211,400-423`) |
| Needed vs deliverable vs shortfall check | no | no | no | The preview has Machine, Water right, Field, Water service, Depth, Acres and three estimate lines but no deliverable or shortfall line (`src/_astro/src/components/game/irrigation-pass-wizard.tsx:326-425`) |
| Depth bounded to deliverable volume | no | no | no | Depth is a free mm slider/number with no well or right clamp (`src/_astro/src/components/game/irrigation-pass-wizard.tsx:605-636`) |
| Clamp/refusal names drought + enabling action | no | partial | partial | The preview prints a raw `nextRejectionCode` and reason (`irrigation-pass-wizard.tsx:375-383`); no player-facing clamp notice names the drought or offers a smaller depth |
| Capacity labelled an estimate with inputs | no | no | partial | Well capacity is a plain ML/LPM figure with no "derived from flow × condition × drought" label (`water-desk.tsx:662-679`) |
| Field picker shows well capacity | no | no | no | Wizard field rows carry crop, stage, acres and soil water, not per-field capacity (`irrigation-pass-wizard.tsx:605-650`) |
| Right ledger: priority, seniority, curtailment | partial | partial | partial | Remaining/limit/used ML and `curtailmentPct`, `priorityYear` are read (`water-desk.tsx:223-268,940-960`); seniority and advisory risk are not one line per right |
| Per-pass receipt | partial | partial | partial | The wizard footer shows a *settled-this-year* summary, not a per-pass receipt (`irrigation-pass-wizard.tsx:429-449`) |
| Zero-limit right is not unlimited | partial | partial | partial | The right line says "0 ML left" and `rightOk` goes muted (`irrigation-pass-wizard.tsx:240-250,336-339`) but there is no "annual limit used" state |
| Field left dry shows water stress + yield loss | no | no | no | No drought water-stress state or harvest attribution is published to the client; the season recap explicitly declines unrun counterfactuals (`src/_astro/src/game/season-recap.ts:795-801`) |
| Empty state | partial | n/a | n/a | Generic `EmptyState` exists (`src/_astro/src/components/common/states.tsx:72-90`); the water desk has no right-less-field teaching copy |

## Gaps

- **The well number is the farm total, repeated on each field row.** `src/_astro/src/components/game/water-desk.tsx:662-679` prints today's well ML from a farm-wide figure, so "this field's well" cannot be chosen or trusted; a per-field resolved service exists in `WaterServiceView` (`src/_astro/src/game/water-plan.ts:928-949`) but the desk never reads its drought-adjusted capacity.
- **No deliverable-volume computation reaches the wizard.** The estimate is depth × acres (`src/_astro/src/components/game/irrigation-pass-wizard.tsx:207-211`), so the preview at `326-425` can never show "needs 41 ML / well delivers 31 ML / 10 ML short".
- **Depth is unbounded.** The mm slider at `irrigation-pass-wizard.tsx:605-636` has no clamp to the deliverable depth and no default from the field's last pass or stage need.
- **Severity has no word.** `droughtBand` (`src/_astro/src/game/water-plan.ts:899-925`) returns a percentage and a tone; the desk prints the record key as the source (`water-desk.tsx:688-697`) instead of `Severe / Moderate / Mild`.
- **Raw codes and ids leak into the preview.** `service.sourceId` and `service.nextRejectionCode` are printed verbatim at `irrigation-pass-wizard.tsx:352,380`, breaking the "no raw id or code" contract even though `toolLabel` exists to humanise names (`src/_astro/src/game/tool-labels.ts:51-67`).
- **The receipt is a season total, not a pass.** `settlement` at `irrigation-pass-wizard.tsx:429-449` is "settled this year", so the player cannot reconcile energy charged against the pass they just confirmed.
- **Energy per ML is a loose record-key match.** `energyRate` (`irrigation-pass-wizard.tsx:92-97`) looks for a `kwh.*per.*ml` phrase in records and is absent when no record used that wording.
- **No harvest attribution.** The season recap deliberately states it does not describe a different choice's earnings (`src/_astro/src/game/season-recap.ts:795-801`), so a drought yield cost cannot be shown even as an honest summary.
- **The suggestion layer does not teach the clamp.** `src/_astro/src/game/suggestions.ts` offers generic irrigation advice, not a reduce-depth or change-field nudge tied to the drought.
- **Manual and AI are bare.** The Manual column is the schema form (`src/_astro/src/islands/PlayScreen.tsx:17,839,865`) and the AI column is a job log (`src/_astro/src/islands/AIScreen.tsx:62,229,241`), so neither has a supply curve or a clamp decision.

## Proposed UX

- **Water supply card** on the Water desk, three labelled rows inside the existing Card: `Right · 82 of 100 ML left · priority 2019 · curtailment 30%`, `Well · 3,200 LPM installed · 92% condition · 2,240 LPM after a Severe drought discount`, `Energy · 4.1 kWh/ML · 12¢/kWh · today $18.40`. Each row keeps its own bar; the `Severe` chip sits on the Well row and never on the Right row. The card is announced as one sentence per row with the unit in the name.
- **Irrigation wizard step 2** gains a three-line block above the existing estimate lines (`PreviewPanel` at `irrigation-pass-wizard.tsx:326-425`): `Field 2, potatoes flowering, 160 ac needs 41 ML for 25 mm.` / `The drought-discounted well can deliver 31 ML today.` / `10 ML short — reduce to 19 mm or split across 2 days.` The third line is a chip that sets the depth when pressed.
- **Depth input** becomes a stepper with `5 / 10 / 25 mm` chips, clamped to the deliverable depth on blur, writing the reason beneath it and naming the remaining right. `Review` stays disabled only while required fields are missing, never silently (`action-dialog.tsx:474-484` is the shared step shell).
- **Field picker rows** add `well 2,240 LPM · 82 ML left` beside crop, stage and acres; the right picker lists each right by source and remaining ML, never by id or `sourceId`.
- **Refusal card** replaces the raw "Engine gate" line: plain reason, the severity word, and three buttons — `Reduce depth`, `Choose another field`, `Read the rights`. The enabling action is the same one recorded in the journal.
- **In-dialog receipt** after the pass settles, reusing the `step | preview | receipt` shell (`src/_astro/src/components/game/action-dialog.tsx:115,474-506`): field, depth requested and applied, ML delivered and charged, energy in cents, annual limit left, `Irrigate another field` then `Done`.
- **Rights ledger** in Records: one line per right with source, acres, limit, used, remaining, priority year, seniority word and curtailment risk, with `Renew` and `Acquire` beside it.
- **Season summary** line in the recap, only when the engine publishes it: `Delivered 210 ML · energy $410 · 4 passes clamped · 6% yield attributed to water stress`. Where no counterfactual was run, print the honest note rather than a difference (`season-recap.ts:795-801`).
- **Empty state** on a right-less field: `No water right here yet. Acquire one from the Water desk to plan a pass.`
- **Per-mode:** Guided Farm gets the supply card, wizard three-line block, refusal card and receipt; Manual keeps the schema form but adds the same bounded depth and a read-only supply strip; the AI cockpit shows each water call as an honest status row — requested ML, capacity check, clamped/refused result, energy charged, limit left — with no celebration.

## Data and server needs

- Per-field `droughtAdjustedWellCapacityLpm`, well condition and a named severity band on the field observation; `WaterServiceView` already carries `droughtSeverity` and `curtailementRightPct` (`src/_astro/src/game/water-plan.ts:928-949`), but the desk projects only the raw total (`src/_astro/src/components/game/water-desk.tsx:662-679`).
- A deliverable-megalitre figure for a requested depth: discounted capacity minus litres already pumped today, capped by the remaining right. The engine computes both internally; the observation must publish the result as a typed estimate so the preview and settlement cannot disagree.
- `energyKwhPerMl` and `pumpEfficiency` on the supply row instead of the loose record-key match (`irrigation-pass-wizard.tsx:92-97`).
- A named severity word from the severity value (`water-plan.ts:899-925`) and the discount inputs (flow × condition × severity) one expand away, so "capacity" can be labelled an estimate.
- A per-pass irrigation event with requested/applied depth, ML, energy and cost already settled, exposed in the receipt details rather than only as a season total (`irrigation-pass-wizard.tsx:429-449`).
- Harvest water-stress attribution and a clamp notice with an `enablingTool`, projected through the observation notice pipeline (`src/_elysia/app/src/sessions/observation.ts:5240-5264,6009-6016`), so the journal can open the clearing action.
- Privacy: water rights and priorities are farm-economic data, not secrets; no operator keys or model prompts should enter the supply card.

## Accessibility

- Keyboard path: Water card → Plan a pass → field picker → depth stepper → Review → Confirm, with Escape closing the wizard and focus returning to the Water card.
- Capacity, limit and energy are text plus a bar; the severity is a word with a percentage, never amber alone; colour is never the only carrier.
- Units are consistent — mm, ML, LPM, kWh, cents — with `tabular-nums` on all figures; the bar has an accessible name containing its visible number and word (`well capacity 31 of 41 megalitres needed`).
- Reduced motion: the capacity bar snaps and the moisture gauge settles without animation; the existing `prefers-reduced-motion` block already disables `fb-rise`/`fb-pulse-dot` (`src/_astro/src/styles/global.css:216-235`).
- Plain copy on first use: megalitre, priority year, curtailment, well capacity, via the glossary (`src/_astro/src/game/glossary.ts`).
- At 360 px the three supply rows stack with wrapped labels and the preview lines wrap instead of scrolling sideways; depth chips and Confirm are 44 px targets.
- Axe serious/critical clean with the wizard open; every disabled control carries its reason in text.

## Player mental model and learnability

- **Prerequisites:** plants need water, irrigation exists, and a water right is a permission.
- **Likely misconception:** "A valid right means the water will flow." The correction is three separate bars: the right sets the annual limit, the well sets the flow, and the drought discounts the well — refused at the well, not at the right.
- **First success:** the wizard says exactly how many megalitres short the pass is, then a reduced depth passes cleanly and the receipt matches.
- **Teaching order:** right → limit → well capacity → drought discount → energy → stage timing → yield attribution.
- **Safe practice:** practice mode with a shallow pass on a low-value field, where the clamp is visible and the energy cost is small.

## Usability risks

- **The drought is blamed on the right** — prevention: the `Severe` chip sits on the Well row beside an untouched limit; recovery: the refusal card names the well and the reduce-depth action.
- **Capacity mm is confused with annual limit ML** — prevention: two rows with different units and a one-line "what this means"; recovery: the wizard checks both separately.
- **Trust risk: the well capacity looks like an exact measurement** — prevention: label it `estimated from flow × condition × drought severity` with the inputs one expand away; recovery: the rights panel lists the inputs and the season summary reconciles delivered ML.
- **A clamped pass looks like theft or a bug** — prevention: the notice quotes applied and intended volumes, the charge and the drought; recovery: the journal entry links to the drought notice.
- **The depth input is over the shortfall with no reason** — prevention: clamp on blur, write the reason at the input and enable the reduce-depth chip; recovery: the refusal card repeats the shortfall and the limit left.
- **A zero-ML right is read as unlimited** — prevention: show `annual limit used` and disable further passes on that field; recovery: the wizard offers another right or the next year.
- **A missing well figure is read as a dry well** — prevention: `well capacity not published`, never 0 LPM; recovery: the rights panel reads the source records.
- **A disabled reduce-depth path with no visible reason** — prevention: the disabled chip carries "well delivers 31 ML today — 25 mm needs 41 ML"; recovery: the refusal card names the shortfall and the annual limit left.

## Emotional experience and pacing

- **Before:** dry worry — the crop is at flowering and the sky is empty.
- **During:** concentrated stewardship while allocating scarce litres between fields.
- **After:** relief when the pass lands, or fair frustration when it clamps — never confusion about why.
- **Peak and ending:** the peak is a well-timed pass saved at flowering; the ending is the season summary showing the drought's cost honestly. Remove helplessness: there is always a next valid move.

## Juice and feedback moments

- **Irrigation pass settles** (level 2): the field moisture gauge rises to the delivered depth and the energy cost posts; reduced motion: final gauge and cost; sound: soft water flow, opt-in.
- **Capacity clamp** (level 2): the needed bar stops at the well bar and the shortfall is labelled; reduced motion: static bars with the shortfall text; sound: one low note, opt-in.
- **Peak-window reminder** (level 1): the field row shows `flowering · peak water window` with the stage weight; reduced motion: static label; sound: none.
- **Refusal receipt** (level 1): the card enters with a firm stamp (`fb-stamp`) and no colour flash; reduced motion: static card; sound: none. No level 3 — a clamp is not a celebration.

## Open questions

- Should drought severity be a named band, a percentage, or both, and does the band need a fixed mapping to the capacity discount?
- Do students understand well capacity better as a flow (LPM) or as a depth per day (mm), and which number should lead the card?
- When the engine does not raise pumping energy in drought, what honest copy explains the flat cost the player actually pays?
- Should a clamped pass consume a round, or only a successful one, and how is that shown in the plan tray?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive action has a preview and a confirmation; the receipt stage is reachable and skippable.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The Water card shows severity, discounted well capacity and energy before an order is planned.
- [ ] The wizard checks needed / deliverable / shortfall, energy and limit after separately, each labelled.
- [ ] A pass over capacity is clamped with the shortfall and an enabling action, and the notice names the drought.
- [ ] Severity is derived from the active event and the capacity is labelled an estimate with its inputs.
- [ ] The energy charged matches the receipt; a mismatch would be reconciled in the season summary.
- [ ] A field left dry shows water stress and an attributed yield consequence where the engine publishes it.
- [ ] Field and right are pickers showing crop, stage, capacity and remaining ML; no id, source code or raw gate code appears.
- [ ] Depth is bounded to the deliverable volume with the reason at the input and a sensible default.
- [ ] Capacity is labelled an estimate everywhere; a 0 ML right is not shown as unlimited and a missing figure is not 0.
- [ ] At 360 px the card and preview do not overflow, controls are 44 px, and axe is serious/critical clean with the wizard open.
- [ ] A test names the behaviour: a pass over capacity is clamped at the well, the notice names the drought, and the energy charged equals the receipt.

## Core dependencies (out of scope)

- Drought severity derivation, the 25% capacity discount, pumping efficiency and the 12¢/kWh energy price are engine calibration; the UI displays them and never recomputes them.
- Feasibility, the annual-limit gate and the clamp are engine authority; the UI renders the decision, its numerical inputs and the reason.
- Where the engine does not raise pumping energy in drought, the UI shows the flat price honestly rather than implying a surcharge.
- Yield loss from water stress and NAV settlement remain engine authority; no counterfactual run is claimed when none was run.
