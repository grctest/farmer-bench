# Seedbed and plant population - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/57-seedbed-plant-population-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the current dashboard is much stronger on *emergence truth* than the old audit suggests: the stand card reports emerged plants per acre against a target, crust loss, a replant verdict, an establishment credit with its stated basis and an enabling tool, while the field environment board shows soil water, trafficability with a reason and spray-stop status. The missing half is the *setup* fantasy: there is no population guide band, no planter setup sheet for depth/downforce/plate/meter/tyre pressure, no dedicated planting desk that states trafficability before the dialog, and no single preview that shows seeds/ac beside expected plants/ac. The strongest new finding is that `FieldStandCard` already prints "Engine verdict: replant recommended" and an establishment-credit basis (`src/_astro/src/components/game/field-stand-card.tsx:537-569`) - the semantics exist; the controls do not.

## What the prompt asks for

- A Planting desk with a field card, a Population guide, a Planter setup sheet, an Emergence monitor and a Replant advisor.
- A field card that leads with trafficability *and its reason*, soil moisture, prior stand, seed on hand, compaction and the planting window.
- A population guide with low/typical/high seeds-per-acre bands by crop and field condition, seed cost per acre at each, and an out-of-band warning.
- A planter setup sheet: depth, downforce, plate, meter, cleanout, implement weight and tyre pressure, each with a "what it changes" line and an ok/warning/mismatch state.
- A planting form using pickers for field, machine and operator, and bounded steppers for population (seeds/ac), depth (in, 0.25 step) and downforce (psi presets), with a plate/meter mismatch treated as blocking in Guided Farm.
- A preview that shows seeds/ac and expected plants/ac separately, total seed and cost, an establishment band, hours and the trafficability override, before Confirm.
- A stand receipt in the dialog (seeds/ac, expected plants/ac, seed debited once, depth/downforce, machine/operator, saturation note) that persists until dismissed; a queued pass says "queued for day X", never "planted".
- An emergence monitor (actual vs target band, crust/frost event lines) and a replant advisor with verdict, remaining GDD, seed cost and a terminate-then-replant path.
- "Copy setup" so the player does not re-enter unchanged settings for every field.
- Full keyboard path, word+icon states, tabular units, text summary for the emergence chart, reduced motion, 8th-grade first-use terms, 360 px stacked sheet, 44 px steppers, axe-clean.

## Current UX support

Legend: yes = a named dashboard surface covers it; partial = a raw record, generic form or read tool covers part of it; no = nothing in the dashboard covers it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Field card with trafficability + reason | partial | partial | no | Field environment board shows a trafficable badge and a destructive reason line (`field-desk.tsx:1223-1231`, `1296-1300`); not on a planting card. |
| Soil moisture vs capacity | yes | partial | no | Soil-water gauge with field capacity target and wilting-point min (`field-desk.tsx:1233-1257`). |
| Population guide band + out-of-band warning | no | no | no | Seed-rate rows show rate/acres and a population gauge but no low/typical/high band (`crop-desk.tsx:1047-1082`). |
| Seeds/ac vs expected plants/ac shown separately | partial | partial | no | Stand card shows emerged and target plants/ac (`field-stand-card.tsx:471-540`); no seeds/ac line beside them in one surface. |
| Planter setup sheet (depth/downforce/plate/meter/tyres) | no | partial | no | No such sheet; depth/downforce are optional form inputs in `action-fields.ts`; tyre pressure appears only as a row note. |
| Field/machine/operator pickers | yes | yes | no | Standard target/entity pickers and entity options (`entity-options.ts`), generic forms in `action-fields.ts`. |
| Bounded population/depth steppers with units | partial | partial | no | Unit regex and bounds exist (`action-fields.ts:71`, numeric configs) but no 0.25-in depth step or guide-bound population stepper. |
| Trafficability before the planting dialog | partial | partial | no | The board shows the reason (`field-desk.tsx:1296-1300`) but the plant action itself opens without a gate dialog; irrigation pass does gate (`irrigation-pass-wizard.tsx:231-257`). |
| Establishment estimate labelled, not settled | yes | yes | no | Stand card prints establishment credit, basis and enabling tool (`field-stand-card.tsx:543-569`); the guide is not a pre-commit estimate. |
| Replant advice with verdict + feasibility | partial | partial | no | Stand card shows "Engine verdict: replant recommended" and a "Population vs target" gauge (`field-stand-card.tsx:504-540`); no remaining-GDD or terminate path. |
| Cleanout / plate-mismatch warnings with enabling action | partial | partial | no | Hint "Seed must be in inventory and the field needs a seedbed" (`hints.ts:5-7`); no mismatch/block state in a setup sheet. |
| Queued pass labelled queued | partial | partial | no | Work orders desk shows binding/run state; the stand receipt does not distinguish queued from planted. |
| Emergency / crust and frost event line | partial | no | no | High crust loss badge and "High crust loss" label when >20% (`field-stand-card.tsx:452-501`); no event timeline. |
| "Copy setup" across fields | no | no | no | No persisted setup preset between planting actions. |

## Gaps

- **No Planting desk.** Field truth lives in `FieldEnvironmentBoard` (`field-desk.tsx:1192-1326`), population in `crop-desk.tsx:1019-1082`, emergence in `field-stand-card.tsx:440-569` and pass planning in `field-pass-planner.tsx`; nothing composes them into "set the planter, then plant."
- **No population guide.** Gauges show a single population number against an implicit max (`crop-desk.tsx:1063-1078`), so "more seed is better" has no band or out-of-band warning to correct it.
- **No planter setup sheet.** Depth/downforce/plate/meter exist only as optional form inputs; there is no row with a "what it changes" note and ok/warning/mismatch state, and no cleanout checkbox or tyre-pressure kPa input.
- **The trafficability gate is informational, not a wait-or-go decision** for planting. The environment board shows the reason (`field-desk.tsx:1296-1300`) but the planting action opens directly; only the irrigation wizard checks `trafficable === false` (`irrigation-pass-wizard.tsx:231-257`).
- **Seeds and plants are never in one preview.** The stand card's emergence gauge has target plants (`field-stand-card.tsx:506-522`), while seed rates appear on a different desk (`crop-desk.tsx:1047-1082`); the plant preview in `action-summary.ts` has no expected-plants line.
- **No replant feasibility.** The verdict exists (`field-stand-card.tsx:537-539`) but remaining GDD, seed needed and the terminate-then-replant path are absent.
- **No receipt persistence or queued/planted distinction** in the plant dialog; the generic receipt stage (`action-dialog.tsx:1043-1083`) shows settled call lines, not a stand card.
- **No "copy setup"**, forcing unchanged depth/downforce/machine settings to be re-entered per field, exactly the tedium the prompt asks to remove.
- **First-use terms are thin.** Hints cover plant/till (`hints.ts:5-7`); glossary explains seedbed, stand, emergence and establishment (`glossary.ts:22-87`) but not population, downforce, WFPS or crusting.

## Proposed UX

- **One Planting desk** with three panels: a Field card at top, then a Planter setup sheet and a Population guide side by side, with an Emergence monitor and Replant advisor below once a stand exists. Reuse Card/Tabs/Badge/MetricGauge and the existing field environment section rather than inventing navigation.
- **Field card:** lead with the trafficability chip and its plain reason (`field-desk.tsx:1296-1300`), soil water vs field capacity (`field-desk.tsx:1233-1257`), texture, prior stand, seed on hand and the planting window strip (`work-window-strip.tsx`, `work-window.ts:120-134`). If the field is too wet, the primary verb reads "Wait - plan for day X" beside "Preview anyway"; a "go anyway" override is off by default and needs a second confirm.
- **Population guide:** a band per crop with low/typical/high seeds/ac, the seed cost at each, and an out-of-band warning on the chosen rate. Derive it from whatever the engine publishes; where no band exists, show "guide not published" rather than inventing one.
- **Planter setup sheet:** rows for depth (in, 0.25 step), downforce (psi presets), plate, meter, cleanout, implement weight and tyre pressure (kPa), each with a one-line "what it changes" and an ok/warning/mismatch state, plus a "Copy setup from last field" control. A plate/meter mismatch is a *blocking* state in Guided Farm with a plate-chart link and one-tap swap; Manual keeps it as a dismissible warning.
- **Plant dialog (reuse `action-dialog.tsx`):** pickers for field, machine and operator from `entity-options.ts`; bounded steppers for population, depth and downforce with inline units; above Confirm, "The deal" (`action-dialog.tsx:753-784`) shows seeds/ac **and** expected plants/ac as separate lines, total seed and cost, an establishment band labelled estimate, machine/operator hours, and the trafficability override with its extra wear as an estimate. Confirm introduces no new number.
- **Stand receipt:** after the pass binds, the dialog keeps seeds/ac, expected plants/ac, seed debited once, depth/downforce, machine/operator and the saturation note until dismissed, with "another field" as the next step. A queued pass reads "queued for day X" and links to the work order (`work-orders-desk.tsx`); it is never called planted.
- **Emergence monitor:** extend the existing stand card (`field-stand-card.tsx:471-540`) with a daily actual-vs-target band, a crust/frost event line, and a text summary/table toggle of the chart. Label the target band an estimate until a count lands; before emergence show "not emerged yet - estimate 28,000 plants/ac" rather than zero.
- **Replant advisor:** keep the engine verdict (`field-stand-card.tsx:537-539`), add remaining GDD, seed needed and a confirmed terminate-then-replant path, with "hold / monitor / replant" framing.
- **Primary flow:** field → read reason → set population → tune planter → Review deal → Confirm → stand receipt → monitor emergence → replant decision or next field. Everything stages through the plan tray (`plan-tray.tsx`).

## Data and server needs

- A population guide band per crop and field condition; if the engine does not publish one, the UI must say "guide not published" — do not derive a band client-side.
- An expected-plants-per-acre projection alongside seeds/ac in the plant preview. The stand card already receives `targetPlantsPerAcre` and `emergedPlantsPerAcre` (`field-stand-card.tsx:475-522`), so the vocabulary exists; the preview needs the same fields.
- Machine/operator hours and the trafficability override's extra wear and fuel as *estimates* until settlement, reusing the pending-input and work-order projections (`protocol.ts:4746`).
- Remaining GDD and a seed-needed figure for the replant advisor — currently absent; show an honest unavailable state until published.
- A persisted "last setup" preference if "Copy setup" is to work without a new engine call (client-side preference, like other UI state).
- Privacy: these are farm-state projections already in the session view; no provider or operator data belongs here (`redact.ts:25-45`).

## Accessibility

- Full keyboard path: map → Planting desk → field → setup sheet → dialog → Confirm; focus trapped and restored (`action-dialog.tsx:264`).
- No colour-only setup state: each row shows a word (ok/warning/mismatch) and an icon; the trafficability badge already pairs a word with colour (`field-desk.tsx:1223-1231`).
- Units everywhere: seeds/ac, plants/ac, in, psi, kPa, kg, $ - tabular figures as existing gauges do (`field-stand-card.tsx:474-522`).
- The emergence chart needs a text summary and a table toggle; the population-vs-target gauge already has a numeric `aria-valuetext` pattern in `field-pass-planner.tsx:40-50` to copy.
- Reduced motion stops the emergence counter; final numbers appear at once.
- Explain population, downforce, WFPS, GDD and crusting on first use; seedbed/stand/emergence/establishment already have glossary entries (`glossary.ts:22-87`), GDD at `glossary.ts:44`.
- At 360 px the setup sheet stacks one row per setting with word and value, no horizontal scroll, and all steppers meet 44 px; axe serious/critical clean on the planting dialog; each setting row's accessible name includes its state word.

## Player mental model and learnability

- **Prerequisites:** seed goes into the ground at a depth and spacing; the stand can fail; wet fields cannot be worked; plants come from seeds.
- **Likely misconception:** more seed is always better - and "I planted it, so it is a stand." The guide must show the cost band and out-of-band warning, and the preview/monitor must keep seeds and plants separate.
- **First success:** plant one field and see an even emergence band against target in the monitor - today the nearest success is the stand card's target gauge plus establishment credit.
- **Teaching order:** trafficability → population → depth/downforce → settlement → emergence → replant.
- **Safe practice:** practice mode with a forgiving field; a plant is previewed (`action-dialog.tsx:427-428`) and can be cancelled; terminate is confirmed with a reason.

## Usability risks

- **Seeds and plants are confused** - prevention: preview shows seeds/ac and expected plants/ac on separate labelled lines; recovery: the monitor shows actual emerged plants (`field-stand-card.tsx:471-540`).
- **A queued pass is read as planted** - prevention: field card distinguishes queued/active/completed and the receipt says "queued for day X"; recovery: the work-order row links to the queue.
- **A plate/meter mismatch only warns** - prevention: Guided flow marks the pass blocked until matched; recovery: plate chart link and one-tap swap.
- **Field value is trusted before the stand exists** - prevention: NAV shows the queued order as an order, not a stand; recovery: the value card names its basis.
- **A disabled Plant button with no visible reason** - prevention: a blocked pass (wet field, mismatch, unverified cleanout) writes the reason and enabling action on the control, as `action-dialog.tsx:846-858` does for plan blocks; recovery: the control links straight to the fix.
- **Trust risk - a missing emergence value read as zero** - prevention: before emergence show "not emerged yet - estimate" with the label; recovery: the estimate-vs-actual line appears when the first count lands.

## Emotional experience and pacing

- **Before:** cautious optimism with a planter to set up.
- **During:** careful tuning - a mechanic's satisfaction in pairing settings with conditions.
- **After:** the quiet hope of emergence, then relief or a hard replant call.
- **Peak and ending:** the peak is an even stand emerging on schedule; the ending is the stand-value readout before the next field. Remove tedium: never re-enter unchanged settings without "Copy setup."

## Juice and feedback moments

- **Stand emerges** (level 2): the emerged count climbs to the settled band and row markers turn even; reduced motion: final count and band; sound: none.
- **Planter settings match** (level 1): setup rows step to ok together with a short summary; reduced motion: static rows; sound: none.
- **Replant call made** (level 2): the failed-stand card settles into a decision with remaining GDD; reduced motion: static card; sound: one low note, opt-in.
- **Season stand summary** (level 3): population vs target settles field by field; reduced motion: final table; sound: none.
- Decision surfaces stay at level 1; no animation behind the planting form.

## Open questions

- Should downforce be a number or named presets (soft/neutral/firm), given the engine publishes no UI-facing downforce band?
- Is the emergence monitor the right first success, or should a full plant-to-harvest loop come first for new players?
- How is crusting taught without a dedicated seedbed tool, when the only current signal is a >20% crust-loss badge (`field-stand-card.tsx:452-501`)?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Trafficability is shown with a reason before the planting dialog opens.
- [ ] Seeds per acre and expected plants per acre are shown separately in the preview and stand receipt.
- [ ] A queued planting is never valued as a stand.
- [ ] Plate/meter mismatch and unverified cleanout are surfaced with an enabling action.
- [ ] Replant advice shows the verdict and remaining GDD, or an honest unavailable state, before terminate.
- [ ] The plant form uses pickers for field, machine and operator and bounded, unit-labelled steppers.
- [ ] A blocked pass writes its reason on the Plant control.
- [ ] At 360 px the setup sheet has no horizontal overflow and every control meets 44 px.
- [ ] The emergence monitor labels its band as an estimate until a count lands, and axe reports no serious or critical violation.

## Core dependencies (out of scope)

- Field capacity, infiltration, trafficability thresholds, crusting and frost emergence loss are engine models; the UI only reads published values (`field-desk.tsx:1192-1326`).
- Seed-rate catalogs, population factors and establishment factors are engine/catalog truth; a guide band cannot be invented client-side.
- Work-order scheduling, seed debit and stand creation are engine rules; the UI labels queued vs settled.
- Stand valuation and NAV treatment are engine authority.
- Remaining-GDD replant feasibility and a population guide are engine projections that do not currently reach the dashboard; until they do, the UI shows honest unavailable states.
