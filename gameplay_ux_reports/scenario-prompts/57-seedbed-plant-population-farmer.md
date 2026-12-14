# Seedbed and plant population - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/57-seedbed-plant-population-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - trafficability with a reason, a seed-rate population readout, the stand and replant card and the planting form exist, but planter settings are raw JSON, there is no population guide with a band, no planting preview separating seeds from plants, no day-by-day emergence monitor and no terminate-then-replant advisor in Guided Farm.

## What the prompt asks for

- A Planting desk with a field card, a Population guide, a Planter setup sheet, an Emergence monitor and a Replant advisor.
- Field card: trafficability chip with a reason, texture, WFPS, prior stand, compaction band, seed on hand and the next enabling action.
- Population guide: low/typical/high bands per crop, seed cost per acre at each rate and an out-of-band warning.
- Planter setup: depth, downforce, plate, meter, cleanout, implement weight and tyre pressure, each with "what it changes" and an ok/warning/mismatch state.
- A planting preview: seeds per acre, total seeds, seed cost, expected emergence band, machine and operator, saturation note.
- Emergence monitor: day-by-day emerged plants against the target band, crusting and frost lines, replant button when advised.
- Replant advisor: hold/monitor/replant verdict, remaining-GDD feasibility, seed cost and the terminate-then-replant path.
- Warnings for too-wet fields, out-of-band population, plate/meter mismatch, unverified cleanout, frost after planting and crusting after rain.
- Honest gaps: establishment stays an estimate until emergence; a queued pass is never valued as a stand.
- Keyboard path, non-colour setup state, units everywhere, a text emergence summary, reduced motion and 8th-grade copy.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Trafficability with a reason before the dialog | partial | partial | no | `field-desk.tsx:172-182`; `crop-plan.ts:99-109`; reason from `observe-views.ts:2939` |
| Soil texture, WFPS, field capacity | no | partial | no | published at `observe-views.ts:2926`, `:3044-3046`; no component renders them |
| Prior stand and compaction band | partial | partial | no | `crop` block `view-model.ts:130-146`; compaction chip `crop-plan.ts:149-159` |
| Seed on hand | partial | partial | no | seed lots `input-plan.ts:454-549` in `crop-desk.tsx:441-505` |
| Population guide with low/typical/high band | no | partial | no | `get_seed_population_guide` `w3-read-tools.ts:351-407`; specialist read only |
| Population cost band and out-of-band warning | no | no | no | `crop-desk.tsx:279-307` computes rate x acres with no band or warning |
| Planter setup sheet with state per row | no | partial | no | settings are optional schema args hidden from the form `action-catalog.ts:1157-1186`; raw JSON `action-dialog.tsx:200-210` |
| Cleanout verification | no | partial | no | `planter` args in the tool schema; no guided control |
| Tyre pressure with compaction effect | no | partial | no | `plant_field` schema includes pressure args; no effect estimate shown |
| Planting preview: seeds/ac vs plants/ac, cost, machine | partial | partial | partial | generic preview `action-dialog.tsx:249-357`; `OutcomeBanner` `outcome-banner.tsx:196-260` shows only code and next tool |
| Emergence monitor with target band | partial | partial | no | `field-stand-card.tsx:161-266` shows a snapshot, not a series |
| Replant verdict with remaining GDD | no | partial | no | `get_replant_advice` `observability.ts:2744-2780`; button opens plain plant `field-stand-card.tsx:241-257` |
| Terminate then replant | partial | yes | partial | terminate action `action-catalog.ts:145`; no linked flow |
| Queued pass distinguished from planted | no | partial | no | `workOrders` in context `protocol.ts:1201`; only equipment desk reads them `equipment-desk.tsx:450` |
| Warnings and kept settings after refusal | partial | partial | partial | `OutcomeBanner` holds the code; form state is kept in `action-dialog.tsx:66-68` |
| Tutorial or suggestion for the loop | no | no | no | `tutorial.ts:70-107`; `suggestions.ts:127-140` only suggests planting an empty field |

Legend: yes = a named dashboard surface covers it; partial = a raw record, generic form or read tool covers part of it; no = nothing in the dashboard covers it.

## Gaps

- The field card is not a card: trafficability appears as one hint row inside the selected-record details (`field-desk.tsx:172-182`), and the Crop desk shows it as a chip only when blocked (`crop-plan.ts:99-109`). WFPS, texture and field capacity are published (`observe-views.ts:2926`, `:3044-3046`) and read by no component.
- Population is presented as a gauge of `seedRate x acres` (`crop-desk.tsx:279-307`, `:469-504`), which is a farm aggregate, not a per-field target band; the real guide is `get_seed_population_guide` (`w3-read-tools.ts:351-407`), a specialist read tool.
- Planter settings are unreachable as controls: `deriveInputs` renders only required args plus `machine_id`/`operator` (`action-catalog.ts:1157-1186`), so depth, downforce, plate, meter, cleanout and tyre pressure live only in the raw JSON editor (`action-dialog.tsx:200-210`).
- The planting response computes `seedbedWetnessFactor`, `downforceWetnessFactor`, `rankedVarieties` and `settlementRisk` (`registry-work-order-planting.ts:1683-1700`), but `OutcomeBanner` renders none of the details (`outcome-banner.tsx:196-260`).
- The Emergence monitor is a single snapshot: `field-stand-card.tsx:161-266` shows emerged plants, crust loss, a replant badge and a forecast line, with no target band, no day series and no estimate-versus-actual split.
- Replant advice exists (`get_replant_advice`, `observability.ts:2744-2780`) but the card's Replant button opens `plant` with only `field_id` (`field-stand-card.tsx:241-257`); no verdict, remaining GDD or terminate path is shown.
- There is no planting queue: `context.workOrders` (`protocol.ts:1201`) is read only by the equipment desk (`equipment-desk.tsx:450`), so a queued pass cannot be distinguished from a planted stand on the field card.
- `hints.ts:3-32` covers plant/till but not population, depth, downforce, cleanout or replant; `suggestions.ts:127-140` only suggests planting an empty field; `tutorial.ts:70-107` has no planting-depth or emergence objective.
- The glossary defines Seedbed, Stand, Emergence and GDD (`glossary.ts:18-48`) but not downforce, WFPS, plants per acre or crusting.

## Proposed UX

- **Planting desk (Crop desk top card):** a field selector with a field card and three tabs - Set up, Plant, Monitor.
- **Field card:** a seedbed strip with trafficability (word, reason, WFPS against field capacity), texture, prior stand, compaction band, seed on hand and the next enabling action; a moisture diamond with a text equivalent.
- **Population guide:** a band per crop with low/typical/high marks, seed cost per acre at each, the chosen rate as a marker and a warning when outside the band; a one-line "why this band" from the catalog basis (provisional guardrail).
- **Planter setup sheet:** one row per setting (depth, downforce, plate, meter, cleanout, implement weight, tyre pressure) with the current value, a "what it changes" sentence and an ok/warning/mismatch word plus icon; a "copy setup from another field" control.
- **Planting preview:** seeds per acre and expected plants per acre on separate lines, total seed and cost, emergence band labelled estimate, machine and operator or "will queue", and the saturation note.
- **Emergence monitor:** once planted, a small table of emerged plants versus the target band over days, crusting and frost event lines, and the estimate-versus-actual gap; a text summary and a table toggle.
- **Replant advisor:** a verdict card (hold, monitor, replant) with remaining GDD feasibility, seed needed and cost, and two verbs - Terminate and Replant - that chain the terminate order with the new planting.
- **Primary flow:** pick a field -> read the seedbed -> pick a population from the guide -> set the planter -> preview -> plant -> watch emergence -> replant only when advised.
- **Empty state:** "No field planted. Pick a field that is trafficable and open the population guide."

## Data and server needs

- Project the seedbed block per field: `waterFilledPoreSpace`, `fieldCapacityMm`, `wiltingPointMm`, `soilTexture`, `compaction`, `trafficabilityReason` and `trafficable` from `observe-views.ts:2926-3046` into a typed `FieldSeedbedView` in `protocol.ts`.
- Add the population guide to `TurnContext` by mapping `get_seed_population_guide` output (`w3-read-tools.ts:351-407`) into a catalog verb, so the band, planted and final-stand counts are available offline of a tool call.
- Extend `PreviewResult.details` for planting with seeds per acre, expected plants per acre, seed cost, machine, operator and queue day; render them in a dedicated planting receipt rather than the settlement ticket.
- Publish the work-order state per field (queued, active, complete) so a queued pass is visibly not a stand; `workOrders` already exist in the context (`protocol.ts:1201`) but need a field join.
- Map `get_replant_advice` into a replant card verb and keep its ignored caller fields (`plantingDay`, `rainMmLast48h`, `observability.ts:2763-2766`) out of the form.
- Add `terminate` as a first-class step of the replant flow with its reason input.
- Keep `redactSeeds` (`observation.ts:64-91`): RNG seeds stay hidden while seed units and population stay visible.

## Accessibility

- Keyboard path: map -> Planting desk -> field -> setup row -> dialog -> confirm; focus is trapped and restored.
- No colour-only setup state: each row carries a word (ok, warning, mismatch) and an icon.
- Units and tabular figures everywhere: seeds/ac, plants/ac, in, psi, kPa, kg, $.
- The emergence chart has a text summary and a table toggle; the seedbed diamond has a text equivalent.
- Reduced motion stops the emergence count-up; the final numbers and band appear at once.
- Copy is 8th-grade; population, downforce, WFPS, GDD and crusting open the Handbook on first use.

## Player mental model and learnability

- **Prerequisites:** seed goes into the ground at a depth and spacing; a stand can fail; wet fields cannot be worked; plants come from seeds.
- **Likely misconception:** more seed is always better - the guide must show the cost band and the out-of-band warning, and the monitor must show diminishing returns.
- **First success:** planting one field and seeing an even stand band appear in the monitor.
- **Teaching order:** trafficability, then population, then depth and downforce, then settlement, then replant.
- **Safe practice:** practice mode with a forgiving field; a plant can be previewed and cancelled, and terminate is confirmed with a reason.

## Usability risks

- **Seeds and plants are confused** - prevention: the preview always shows seeds/ac and expected plants/ac on separate labelled lines; recovery: the monitor shows actual emerged plants.
- **A queued pass is read as planted** - prevention: the field card separates queued, active and completed states with a badge; recovery: the row links to the work-order queue.
- **A plate/meter mismatch only warns** - prevention: the setup sheet blocks the guided flow until matched; recovery: the plate chart and a one-tap swap.
- **Field value is trusted before the stand exists** - prevention: the value line shows a queued order as an order, not a stand; recovery: the value card names its basis.
- **Trust risk - the emergence forecast is read as settled** - prevention: the forecast line is labelled estimate with its uncertainty label (`field-stand-card.tsx:133-154`); recovery: the monitor's actual count.

## Emotional experience and pacing

- **Before:** cautious optimism and a planter to set up.
- **During:** careful tuning - a mechanic's satisfaction in pairing settings with conditions.
- **After:** quiet hope at emergence, then either relief or a hard replant call.
- **Peak and ending:** the peak is an even stand emerging on schedule; the ending is the stand-value readout before the next field. Remove tedium: a "copy setup" option prevents re-entering the same settings per field.

## Juice and feedback moments

- **Stand emerges** (level 2): the emerged count climbs to the settled band and row markers turn even; reduced motion: final count and band; sound: none.
- **Planter settings match** (level 1): the setup rows step to ok together with a short summary; reduced motion: static rows; sound: none.
- **Replant call made** (level 2): the failed-stand card settles into a decision with remaining GDD; reduced motion: static card; sound: one low note, opt-in.
- **Season stand summary** (level 3): population versus target across fields settles field by field; reduced motion: final table; sound: none.

## Open questions

- Should downforce be a number or a few named presets ("soft, neutral, firm")?
- Is the emergence monitor the right first success, or should a full plant-to-harvest loop come first?
- How should crusting be taught without a dedicated seedbed tool?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Trafficability is shown with a reason before the planting dialog opens.
- [ ] Seeds per acre and expected plants per acre are shown separately.
- [ ] A queued planting is never valued as a stand.
- [ ] Plate/meter mismatch and unverified cleanout are surfaced as warnings with an enabling action.
- [ ] Replant advice shows the failed-stand verdict and remaining GDD before terminate.
- [ ] The planting preview names the machine and operator, or states the pass will queue and when it can run.

## Core dependencies (out of scope)

- Field capacity, infiltration, trafficability and crusting/frost emergence loss are engine models.
- Seed-rate catalogs, population factors and establishment factors are engine/catalog truth.
- Work-order scheduling, seed debit and stand creation are engine rules.
- Stand valuation and NAV treatment are engine authority.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-14-scenario-personas-enterprises.md`): flower stand/lot detail; field-card primitive; workspace tabs; ~75 code sentences.
- **Still open:**
  - The field card is not a card: trafficability appears as one hint row inside the selected-record details (`field-desk.tsx:172-182`), and the Crop desk shows it as a chip only when blocked (`crop-plan.ts:99-109`). WFPS, texture and field capacity are published (`observe-views.ts:2926`, `:3044-3046`) and read by no component. - likely addressed - verify
  - Population is presented as a gauge of `seedRate x acres` (`crop-desk.tsx:279-307`, `:469-504`), which is a farm aggregate, not a per-field target band; the real guide is `get_seed_population_guide` (`w3-read-tools.ts:351-407`), a specialist read tool.
  - Planter settings are unreachable as controls: `deriveInputs` renders only required args plus `machine_id`/`operator` (`action-catalog.ts:1157-1186`), so depth, downforce, plate, meter, cleanout and tyre pressure live only in the raw JSON editor (`action-dialog.tsx:200-210`).
  - The planting response computes `seedbedWetnessFactor`, `downforceWetnessFactor`, `rankedVarieties` and `settlementRisk` (`registry-work-order-planting.ts:1683-1700`), but `OutcomeBanner` renders none of the details (`outcome-banner.tsx:196-260`).
  - The Emergence monitor is a single snapshot: `field-stand-card.tsx:161-266` shows emerged plants, crust loss, a replant badge and a forecast line, with no target band, no day series and no estimate-versus-actual split.
  - Replant advice exists (`get_replant_advice`, `observability.ts:2744-2780`) but the card's Replant button opens `plant` with only `field_id` (`field-stand-card.tsx:241-257`); no verdict, remaining GDD or terminate path is shown.
  - There is no planting queue: `context.workOrders` (`protocol.ts:1201`) is read only by the equipment desk (`equipment-desk.tsx:450`), so a queued pass cannot be distinguished from a planted stand on the field card. - likely addressed - verify
  - `hints.ts:3-32` covers plant/till but not population, depth, downforce, cleanout or replant; `suggestions.ts:127-140` only suggests planting an empty field; `tutorial.ts:70-107` has no planting-depth or emergence objective.
  - The glossary defines Seedbed, Stand, Emergence and GDD (`glossary.ts:18-48`) but not downforce, WFPS, plants per acre or crusting.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
