# Root storage cellar - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-34-root-storage-cellar.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the engine owns real root storage (build, load, cure/hold climate, beet clamp regime, frost exposure and condition-scaled spoilage) and the Storage desk renders the structure and its lots, but the guided flow has no unit conversion or cure/hold stage, the clamp and climate verbs sit outside the guided action list, and loading with no structure chosen silently builds and charges a cellar.

## What the prompt asks for

- Make the cellar a place: build it, name it, load it, cure it, hold it, empty it.
- Teach two rhythms: potatoes cure warm then hold cool; sugar beets clamp with frost protection.
- Keep weight honest: cwt, tonnes and short tons convert in one field and are never invented.
- Make gradual loss (1-12% per 30 days) visible as it happens, in weight and dollars.
- Make frost, warm spells, storms and floods concrete hazards with recovery paths.
- Support repair, grade-based sale and resale of the structure.
- Guided Farm: a Holdings "Root cellar" card, a build chore, a harvest storage choice, Inbox cure/frost alerts, a journal and a "Cure is done - cool the cellar" suggestion.
- Manual: storage tools (build, load, draw), structure detail, repair and sale.
- AI cockpit: a trace of build, fill, cure, hold, protect, draw and sale with the losses booked.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Build a cellar with capacity, cost and owner hours | partial | yes | no | `build_root_storage` is a schema'd tool (`operations.ts:528-628`) with no guided definition in `DEFINITIONS` (`action-catalog.ts:153`); it falls into the specialist branch (`action-catalog.ts:2675-2701`) |
| Load a lot with a capacity check | partial | yes | no | `store_root_crop` (`storage.ts:2793-3095`) via `manage_storage`; engine checks capacity at `storage.ts:3001-3026` |
| Unit conversion in the load field | no | partial | no | engine refuses a lot unit that differs from the structure unit (`storage.ts:2973-2984`); the desk only prints a secondary equivalent (`storage-desk.tsx:64-84`) |
| Cure then hold stages with day counters | no | partial | no | curing days and holding window exist (`crop-quality.ts:358-416`); `StorageLotView` carries only `holdingWindowDays` (`protocol.ts:1489-1490`) |
| Beet clamp days and frost protection | partial | partial | no | `clampHoldDays` bounded 10-30 at load (`storage.ts:2915-2941`); `protect_clamp` is a `manage_storage` action (`action-fields.ts:190`) costing $12 (`storage.ts:273`) |
| Cellar temperature/RH/ventilation controls | partial | yes | no | `configure_root_store` (`storage.ts:3201-3340`) is not in the guided `storageAction` list (`action-fields.ts:182-194`) |
| Frost/warm-spell alerts with recovery | partial | partial | no | `ROOT_FROST_EXPOSURE` alert maps to `configure_root_store` (`observe-alerts.ts:4454,4633`); no cellar card surface |
| Loss to date in weight and dollars | partial | partial | no | lot guidance explains the band (`lot-quality.ts:833-872`); no per-lot loss or value in `StorageLotView` (`protocol.ts:1474-1514`) |
| Structure condition, storm, flood, repair and sale | partial | partial | no | generic structure detail (`storage-desk.tsx:373-548`); no sell action on the card |
| Grade-based sale of stored roots | partial | partial | no | cwt lots are titled "Sell livestock" (`grain-sale-wizard.tsx:19-33,100`) |
| AI replay of a storage season with losses | no | no | partial | decision trace groups calls by domain only (`decision-trace.ts:20-101`) |

Legend: yes = a dedicated player-facing surface; partial = reachable through a generic form, list, log or engine text; no = absent.

## Gaps

- **No guided root-cellar verb.** `build_root_storage`, `store_root_crop` and `configure_root_store` are all specialist tools; `configure_root_store` has no curated action and no tool-specific fallback keys, so its dialog is a generic shared-key form (`input-schema-fallbacks.ts:1418-1437`).
- **A load can silently build a cellar.** When no structure is chosen, `store_root_crop` calls `findOrCreateRootStructure`, which sizes a store at twice the lot, charges `rootStoreBuildQuoteCents` and books four owner hours (`storage.ts:444-530,2957-2966`). The dialog shows none of this before confirm.
- **Unit conversion is a promise the engine cannot keep.** The engine requires `structure.capacityUnit === lot.unit` (`storage.ts:2973-2984`), so a "cwt / t / short ton" selector converts the display but cannot make a t lot fit a cwt cellar; the conversion must be a real capacity-unit choice or the field must say why it is refused.
- **The full-cellar refusal reads as a labour problem.** `store_root_crop` returns `CAPACITY_EXCEEDED` with cwt shortfall (`storage.ts:3010-3026`), and `language.ts:162-163` explains that code as "needs more owner hours than remain today".
- **The status chip is not root-aware.** `structureStatus` decides Healthy/Watch/Heating/Failed from grain-oriented flags (`storage-desk.tsx:96-150`); no chip shows Curing, Holding, Clamping or frost-protected, and prep freshness is meaningless for a cellar.
- **The lot row hides the cellar's story.** `StorageLotView` exposes `clampCondition` (`protocol.ts:1500-1501`) but not `clampHoldDays`, `curingDays`, projected grade or lot value, though the agent observation already publishes clamp hold days (`observe.ts:485-487`).
- The structure picker shows raw ids: `Structure ${structure.id}` with no name, capacity or condition (`entity-options.ts:379-388`).
- Root frost alerts land in the Inbox but the cellar card has no Protect button; `protect_clamp` is buried in `manage_storage`.
- The sale sheet misnames cwt lots as livestock, so the ending of the cellar loop is labelled wrong (`grain-sale-wizard.tsx:100`).

## Proposed UX

- **Root cellar card** in Holdings: player name first ("Winter cellar"), capacity in cwt with a t / short-ton line, occupied/free, stage chip (Empty / Curing / Holding / Clamping / Failed), temperature and RH with their bands, days in stage, condition and frost-protection chip. The generated `ROOT-STORAGE-n` id stays inside a "Details" disclosure.
- **Build dialog:** capacity stepper with the three units shown together and the unit the engine will store (`build_root_storage`), a live cash and owner-hours quote, and the new cellar's name field. Never build a cellar as a side effect of a load.
- **Load dialog:** lot picker (crop, weight with unit, grade), cellar picker with free capacity in the lot's unit, clamp condition and hold-days stepper bounded 10-30 for beets, and a "Will store / Will refuse" verdict repeating the engine reason. If the lot unit differs from the cellar unit, say "This cellar stores cwt; convert the lot at the scale house" instead of offering a fake conversion.
- **Cellar detail, two zones:** potato lots and beet clamps. Each row: weight, stage, day counter against the catalog window, last reading, loss to date in weight and $, and one next-step action ("Cool to 4-10 °C", "Protect clamp", "Draw and sell").
- **Climate panel:** temperature and RH steppers with the catalog band drawn as labelled text zones, ventilation toggle, and an Apply that shows the out-of-band warning before commit.
- **Clamp panel:** days held ring against 10-30, frost forecast from the weather card, one-click Protect with its $12 quote, and a receipt line after a frost night.
- **Loss line:** "Lost 0.8% this 30 days - about 42 cwt, $X", tagged warm / dry / interrupted cure / frost, linking to the climate panel.
- **Primary flow:** harvest roots -> "Store roots" -> pick or build cellar (with quote) -> load with unit and clamp confirmation -> cure -> cool to hold -> protect on frost -> draw -> sell at grade -> read the loss line.
- **Mode labels:** guided cellar actions read `Guided Farm · Human`; a linked ventilation automation `Hybrid`; the trace replay `AI`.

## Data and server needs

- Add `clampHoldDays`, `curingDays`, `stage`, `daysInStage`, `projectedGrade`, `projectedValueCents` and `lossToDate` (weight + cents) to `StorageLotView` (`protocol.ts:1474-1514`) from state the engine already holds (`storage-state.ts:230-240`; `crop-quality.ts:358-416`).
- Add `capacityEquivalents` (t, short ton) and `failedStructure` to `StorageStructureView` (`protocol.ts:1455-1472`) rather than converting in the client.
- Publish the cellar stage per structure from lot-day arithmetic, and the frost/clamp protection state with its cost.
- Give `store_root_crop` a typed preview: resolved cellar (created or existing), cost, owner hours, free capacity after, clamp plan and refusal reason; the engine already computes each (`storage.ts:2957-3026`).
- Give `configure_root_store` a guided action with `temperatureC`, `relativeHumidityPct` and `ventilationOn`, and return the band verdict before commit (`storage.ts:3289-3336`).
- Split the storage `CAPACITY_EXCEEDED` copy from the labour one (`language.ts:162-163`), and fix the cwt sale family (`grain-sale-wizard.tsx:19-33`).
- Read `rootHoldingAlerts` and the frost-exposure notice into the cellar card and journal (`crop-quality.ts:416-435`; `observe-alerts.ts:4454`).

## Accessibility

- Keyboard: the unit segmented control, clamp stepper, temperature/RH steppers and Protect toggle are native controls with visible focus; the day counter is text, not a ring only.
- Bands carry text labels ("Cure 13-16 °C", "Hold 4-10 °C") and a pattern, never colour alone.
- Units stay in the line; conversions are one disclosure away and never replace the stored unit.
- The loss strip has a text summary and a table fallback; no chart-only loss.
- Reduced motion: the thermometer and stage chip jump to the new value.
- Screen readers hear "Curing, day 4 of 10-14, 14 °C, 92% relative humidity" from a polite live region after each change.
- At 360 px the two zones stack, the id disclosure collapses, and no horizontal overflow appears.

## Player mental model and learnability

- **Prerequisites:** the student knows roots come off the field by weight and that cool, humid storage slows rot.
- **Likely misconception:** a cellar is just a cold room. Potatoes need a warm, humid cure before the cool hold, and beets need a clamp with frost protection; the panel must show the stages in order.
- **First success:** build a small cellar, load one potato lot, finish the cure, cool into the hold band, sell one graded lot.
- **Teaching order:** capacity and units -> cure versus hold -> clamp and frost -> loss line -> protect and repair -> draw and sale.
- **Safe practice:** a starter cellar with a forgiving loss band holds the first lot, and practice mode lets a frost night run without real loss.

## Usability risks

- **Leaving potatoes in the cure band** - prevention: the counter names the cure window and the next step appears at its end; recovery: "Cure complete - cool to 4-10 °C" keeps the climate control one click away.
- **A weight entered in the wrong unit** - prevention: the unit is a chip on the field and the cellar capacity repeats in that unit; recovery: the receipt repeats the stored unit and the lot keeps its own.
- **Missing a frost night on a clamp** - prevention: the clamp panel pairs the 10-30 day window with tonight's minimum and a Protect toggle; recovery: one-click protection plus a receipt that says what was saved.
- **Trust risk: reading projected value as a promise** - prevention: label it "projected from grade and N real days" and keep it visually distinct from the settled sale price; recovery: the journal reconciles the projection with actual weight and dollars.
- **A silent auto-built cellar** - prevention: the load dialog refuses to proceed without an explicit cellar choice or a quoted "Build a 1,000 cwt cellar for $X"; recovery: the receipt names the structure and cost.

## Emotional experience and pacing

- **Before:** custodial pride - "this pile will feed the winter market".
- **During:** a daily rhythm of small readings - temperature, humidity, day counters - like checking a pantry, not filling a form.
- **After:** reward when a lot comes out firm and graded; a fair, numeric explanation when it rots.
- **Peak and ending:** the first cure-complete beat is the peak; the graded sale ticket is the ending. Remove the feeling of a silent, unaccountable loss.

## Juice and feedback moments

- **Cellar build** (level 2): the card appears with its name and the two zones draw in; reduced motion: instant card; sound: a door latch, opt-in.
- **Cure milestone** (level 2): the stage chip moves from Curing to Holding while the hold band highlights; reduced motion: instant chip; sound: none.
- **Daily loss line** (level 0): the journal prints "Lost 0.8% this 30 days (about 42 cwt)" with no flourish; reduced motion: same; sound: none.
- **Clamp frost warning** (level 1): a frost chip sits beside the Protect toggle with the minimum temperature; reduced motion: same; sound: none.

## Open questions

- Do students understand cure versus hold after one lot, or does it need two contrasting lots?
- Are three weight units too many; which one should lead the card and which should be secondary?
- What loss band makes the cellar feel worth managing rather than merely punishing?

## Acceptance criteria

- [ ] A student can build, load, cure, hold and sell without JSON.
- [ ] cwt, t and short ton are consistent and always labelled, and the stored unit is never ambiguous.
- [ ] Capacity is enforced before loading, and the refusal names free capacity.
- [ ] Loading never builds a cellar without an explicit, quoted choice.
- [ ] Cure and hold bands and day counters are visible and change the outcome.
- [ ] Clamp days and frost protection are real and consequential.
- [ ] Loss per 30 days is shown in weight and dollars.
- [ ] Frost, storm and flood are observable with a recovery action.
- [ ] A failed cellar raises spoilage visibly and can be repaired.
- [ ] Grade reaches the sale price at every outlet, and the sale sheet names roots, not livestock.
- [ ] The generated store id never appears on the card title.
- [ ] A test asserts that an over-capacity load is refused with the cwt shortfall and no cash change.

## Core dependencies (out of scope)

- Cure/hold timers and stage transitions are engine lot-day arithmetic; the UI must display the engine's stage, not derive one.
- Cross-unit loading (a t lot into a cwt cellar) is an engine capacity rule; the UI must not promise a conversion the engine refuses.
- Failed-structure spoilage reaching root stores is an engine multiplier; the UI shows the value it receives.
- Clamp frost damage and storm/flood math live in the engine.
