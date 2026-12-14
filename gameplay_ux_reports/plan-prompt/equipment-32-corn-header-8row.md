# Corn header (8-row) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-32-corn-header-8row.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the 8-row header is owned from the start and the engine enforces its four-crop scope and prices a forced soybean mismatch at 18% plus dockage, but the dashboard never explains the `corn_early` alias, has no header bay or settings panel with loss preview, shows the mismatch only as a raw boolean, and does not attribute lost bushels or dollars on the lot card.

## What the prompt asks for

- The header end to end: acquire, mount, switch, set, cut, wear, repair, store, sell.
- New ($22,000), used ($11,550) and monthly lease ($495) clearly separated.
- Four-crop scope made explicit, and `corn_early` taught as still corn - it does not make the header fit soybeans.
- Running this header on soybeans as a real 18% loss with a visible dollar consequence.
- Test weight and moisture shown where the crop needs them.
- Bin capacity and wet grain as real gates.
- A shop card with 8-row badge, 6.1 m, crop chips, three prices, 7-day delivery, starting condition 60.
- A header bay with combine + header, "Switch from grain header: ~1 hour", and a green/red coverage strip.
- A harvest dialog with moisture, lodging, stones, settings windows, loss preview, tank space, destination.
- A mismatch confirm modal naming the crop, the 18% loss in bushels and dollars, and an explicit "Cut anyway" that repeats the warning.
- A pass card, a lot card with 56 lb/bu conversion where relevant, and a storage handoff with dryer shortcut.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Corn header shop card with three prices, crop chips, 7-day pill, condition | no | no | no | `shop-dialog.tsx:124-133` is one button; catalog `equipment.json:810-836`; starting fleet `equipment.json:1033-1037` |
| Mount / switch with 1-hour cost | partial | partial | no | `configure_machine` (`machinery-configure.ts:37`); `headerId` projected (`protocol.ts:1035`); switch time charged to a bound order |
| Four-crop scope enforced at mount | yes | yes | n/a | `headerCoversCrop` check `machinery-configure.ts:201-220`; scope `corn, corn_early, sorghum, sunflower` (`equipment.json:829`) |
| `corn_early` taught as still corn | no | no | no | no mention of `corn_early` anywhere in `src/_astro/src`; alias handled engine-side (`crop-completion.ts:418,469`) |
| Mismatch as a priced 18% loss | partial | partial | no | `HEADER_MISMATCH_LOSS_PCT = 18` (`harvest.ts:437`), dockage `:440`, `headerMismatchOutcome` `:454-468`; only reachable via the `mismatchOverride` form field (`field-work.ts:650-660`) |
| Settings windows and loss preview | partial | partial | no | optional raw inputs only in Manual specialist form (`action-catalog.ts:1180-1200`); bounds `harvest.ts:403-430`; Header & loss readout `equipment-desk.tsx:850-864` |
| Test weight and moisture on the lot | partial | partial | no | `lot-quality.ts:117-130,282-287`; moisture profiles `grain-handling.json:14-25` |
| Wet grain and full bin gates | partial | partial | no | drying via `manage_storage` (`storage.ts:2340`), `store_grain` (`storage.ts:2402`); no harvest-time block |
| Pass card / lot loss attribution | partial | partial | no | booking board `equipment-desk.tsx:1145-1191`; crop-desk attribution `crop-desk.tsx:568-700` does not name header/settings/mismatch |
| Wear / repair / lay-up / sale | partial | partial | no | `machinery-repair.ts:55`, `machinery.ts:1477,1620`; `equipment-desk.tsx:1266-1330` |
| AI trace of header choice and mismatch cost | partial | n/a | partial | `DecisionTracePanel` (`decision-trace-panel.tsx:163`) shows calls and rejections |

Legend: yes = the surface supports the step today; partial = data or a generic tool form exists but the player-facing step is missing; no = not supported.

## Gaps

- **The alias is invisible.** A student has no way to learn that `corn_early` is corn; the catalog lists it as a valid scope but the UI never says why, and the glossary has no entry.
- **No header bay.** There is no visual combine + header slot, no coverage strip, and no "switch from grain header · 1 hour" line.
- **Mismatch is hidden.** `mismatchOverride` is an optional boolean in the Manual form's "More options"; Guided Farm's harvest action does not expose it at all (`action-catalog.ts:135-143`), so the 18% lesson is effectively unreachable by a student.
- **No settings panel.** Snap rolls, head height, gathering chains, concave and fan have no sliders, windows or hints in the game surface.
- **No loss preview or attribution.** `headerLoss` reads reported facts; nothing shows estimated loss as settings change, and the lot card does not split header vs settings vs mismatch.
- **Wet corn and a full bin are discovered later.** There is no moisture block with a dryer shortcut at unload time.
- **No pass card** with acres, bushels, loss and tank fill.

## Proposed UX

- **Shop card.** 8-row badge, 6.1 m, crop chips "Corn, Early corn, Sorghum, Sunflower", three labelled price rows (New $22,000 / Used $11,550 / Lease $495 per month), a 7-day pill and "starting condition 60". The "Early corn" chip carries the tooltip "Early corn is still corn. It does not make this header work on soybeans."
- **Header bay.** Combine + header slot, "Switch from grain header · about 1 hour" with the cost when an order is bound, and a coverage strip that turns each crop chip green or red for the selected field's crop.
- **Harvest dialog.** Moisture, lodging, stones, settings sliders with windows and hints, a loss preview in bu/%/dollars, tank space, and a destination with a wet-grain block and dryer shortcut.
- **Mismatch modal.** Names the crop, shows "about 18% of this soybean crop will be lost - ~N bu, ~$M", defaults to "Switch header", and requires "Cut anyway" with the warning repeated in the result.
- **Pass card.** Acres, bushels, loss, tank fill.
- **Lot card.** Crop, bushels at 56 lb/bu where relevant, moisture, grade, and the header-attributed loss in bushels and dollars.
- **Machine dossier.** Add snap-roll/head-height windows, gather-chain wear and the mounted combine beside the existing condition/service/calibration sections (`equipment-desk.tsx:758-1263`).

## Data and server needs

- Project the equipment catalog into the client (prices, scope, width, speed, lead, condition); `equipmentId` is free text today (`entity-options.ts:45-62`).
- Publish the settings schema with windows and defaults in the harvest tool view so the sliders can show ranges; the engine bounds are `harvest.ts:403-430`.
- Itemise the harvest preview by loss source (header, settings, mismatch) in dry-run details; `harvest_field` is in a dry-run domain (`registry.ts:218-230`) and `manager.preview` returns details (`manager.ts:698-760`).
- Carry the mismatch stamp (`effectHeaderMismatch`, `harvest.ts:470-477`) into the lot record so the lot card can attribute the lost bushels and dockage.
- Expose a crop alias map (`corn_early → corn`) to the client so chips and tooltips are generated, not hand-written.
- Add bin capacity and moisture to the unload destination choice; `StorageDeskView` already carries capacity (`protocol.ts:819-836`).
- Keep `redactSeeds`.

## Accessibility

- Keyboard control of every slider and the confirm dialog; focus trapped in the mismatch modal; Escape returns without cutting.
- Mismatch announced as text, not just red; chips carry "covers" / "does not cover".
- Units: bu, %, ac, kph, lb/bu; tabular figures.
- Reduced motion for the pass animation; tank gauge has a text value.
- Loss changes are announced politely to a screen reader as a slider moves.

## Player mental model and learnability

- **Prerequisites:** the student knows corn and sorghum are row crops harvested by a combine and that a header is matched to a crop family.
- **Likely misconception:** early corn is a different crop, so the header will not fit it. The tooltip and coverage strip must treat all corn as corn and soybeans as red.
- **First success:** mount the 8-row header, set snap rolls and head height, and bring in one corn field with the loss preview under its warning line.
- **Teaching order:** mount and switch from the grain header, the four-crop scope, settings and loss, test weight and moisture, storage handoff.
- **Safe practice:** a starter corn field is small enough that a clumsy first snap-roll setting still leaves a graded lot to learn from.

## Usability risks

- **Reading `corn_early` as a separate crop that unlocks soybeans** - prevention: the tooltip and green/red coverage strip treat all corn as corn and soybeans as red; recovery: the mismatch modal names the soybean crop and repeats the loss before "Cut anyway".
- **Treating the three prices as interchangeable** - prevention: new, used and lease rows each carry their label and the lease's monthly unit; recovery: the receipt repeats the chosen figure.
- **Cutting soybeans to clear a field fast** - prevention: the 18% estimate in bushels and dollars with "Switch header" as the default; recovery: the lot card shows the lost bushels and dollars, and the pass can be stopped.
- **Confusing test weight with yield** - prevention: the lot card labels 56 lb/bu as a conversion for bushels, not a bonus; recovery: the journal explains the grade and moisture effect.

## Emotional experience and pacing

- **Before:** anticipation of a wide, powerful pass through standing corn.
- **During:** focus and a little pride at the swath, with tension when stalks lodge or the ground is wet.
- **After:** satisfaction at a full tank and a clean lot; a sober, fair lesson after a forced mismatch.
- **Peak and ending:** the first full-width pass is the peak; the lot card with grade and moisture is the ending. Remove the temptation to feel clever about cutting the wrong crop.

## Juice and feedback moments

- **Header mount** (level 2): the 8-row bar drops into the combine slot and the coverage chips flip; reduced motion: instant chip update; sound: heavy clunk, opt-in.
- **Mismatch modal** (level 1): the loss figure stays on screen beside both buttons; reduced motion: same; sound: none.
- **Corn pass** (level 3): stalks feed in, bushels climb and the tank gauge fills; reduced motion: final gauge with a highlight; sound: dry stalk crackle, opt-in.
- **Lodged patch** (level 2): a short amber chip warns before the loss rises; reduced motion: static chip; sound: none.

## Open questions

- Does the 8-row width make the first pass feel powerful or merely slow on a small field?
- Which teaches the `corn_early` alias better: the tooltip, the coverage strip, or one guided example?
- Is the forced-mismatch path a useful lesson or just a punishment, and how often should the UI offer it?

## Acceptance criteria

- [ ] A student can mount, set, cut and store corn without JSON.
- [ ] New/used/lease prices are distinct.
- [ ] The four-crop scope is clear, and `corn_early` does not appear to unlock soybeans.
- [ ] Running on soybeans causes a visible 18% loss in the lot and sale value.
- [ ] Settings show windows and loss preview.
- [ ] Wet grain and full bins are gated with next steps.
- [ ] Wear/repair/lay-up/sale are reachable and settle once.
- [ ] The AI cockpit can replay the mismatch decision and its cost.

## Core dependencies (out of scope)

- Header loss, mismatch and test-weight math live in the engine.
- Setting windows may be constants; the UI shows what the engine publishes.
- Lodging and weather loss inputs are engine-side.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-08-equipment-fleet.md`):
  - machine identity page
  - calibration state
- **Still open** (this report's own Gaps):
  - **The alias is invisible.** A student has no way to learn that `corn_early` is corn; the catalog lists it as a valid scope but the UI never says why, and the glossary has no entry. - still open
  - **No header bay.** There is no visual combine + header slot, no coverage strip, and no "switch from grain header · 1 hour" line. - still open
  - **Mismatch is hidden.** `mismatchOverride` is an optional boolean in the Manual form's "More options"; Guided Farm's harvest action does not expose it at all (`action-catalog.ts:135-143`), so the 18% lesson is effectively unreachable by a student. - still open
  - **No settings panel.** Snap rolls, head height, gathering chains, concave and fan have no sliders, windows or hints in the game surface. - still open
  - **No loss preview or attribution.** `headerLoss` reads reported facts; nothing shows estimated loss as settings change, and the lot card does not split header vs settings vs mismatch. - still open
  - **Wet corn and a full bin are discovered later.** There is no moisture block with a dryer shortcut at unload time. - still open
  - **No pass card** with acres, bushels, loss and tank fill. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
