# Corn header (8-row) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-32-corn-header-8row.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the 8-row header exists with its four-crop scope, mismatch is priced by the engine and test weight is shown on lots, but the `corn_early` alias is never taught, the mismatch warning is not a modal with dollars, and settings and lodged-patch loss stay invisible before the pass.

## What the prompt asks for

- A shop card with an 8-row badge, 6.1 m, crop chips "Corn, Early corn, Sorghum, Sunflower", three labelled prices, 7-day delivery and a starting-condition note.
- A header bay with the combine + header slot, "Switch from grain header: ~1 hour" and a green/red coverage strip.
- A harvest dialog with field moisture, lodging, stones, settings windows, loss preview, tank space and destination.
- A mismatch confirm that names the crop, estimates the 18% loss in bushels and dollars, defaults to "Switch header" and requires an explicit "Cut anyway", with the warning repeated in the result.
- Settings for snap rolls, head height, gathering chains, concave and fan, each bounded to its window with a mid-window default and a unit.
- `corn_early` taught as "Early corn is still corn", never as a snake-case key, and never as a way to unlock soybeans.
- Test weight shown as a labelled 56 lb/bu conversion beside bushels, never as an editable input.
- Wet corn and full bins gated with next steps; a lot card with header-attributed loss; a receipt repeating the mismatch figure.
- An AI trace that replays the mismatch decision and its cost.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Shop card: 8-row, 6.1 m, four crop chips, prices, 7-day, condition | partial | yes | no | `shop-dialog.tsx:246-308`; scope printed raw (`corn_early` at `304-307`); starting condition is catalog data (`equipment.json:1004-1058`) not in `DealerMachineView` (`protocol.ts:2895-2914`) |
| Header bay and 1-hour switch from grain header | partial | partial | no | `configure_machine` (`machinery-configure.ts:37-42`), `HEADER_SWITCH_HOURS = 1` (`engine/machinery.ts:822-825`); no bay or switch line |
| Harvest dialog: moisture, lodging, stones | partial | partial | no | Moisture on `crop-desk.tsx:2083-2123`; lodging is engine-side (`crop-completion-harvest.ts:1041-1061`); stones via stone survey (`field-ops-plan.ts:35`) |
| Settings with windows and loss preview | partial | partial | no | `harvest_field` accepts five settings (`field-work.ts:645-682`); `headerLoss` is a static readout (`machine-dossier.ts:1223-1251`); no sliders |
| Mismatch confirm with 18% in bu and $, default Switch | no | partial | no | Engine refuses unless `mismatchOverride` (`registry-work-order-harvest.ts:788-830`); no modal, no dollar estimate, no default button |
| Coverage strip green/red with words | no | no | no | Only raw scope in the shop (`shop-dialog.tsx:304-307`); compatibility is engine-only (`application-constraints.ts:1438-1470`) |
| `corn_early` taught as Early corn | no | no | no | No `corn_early` in `src/_astro/src`; catalog name is "Corn (early hybrid)" (`catalog/data/crops/corn_early.json:3`); the shop prints the raw id |
| Test weight 56 lb/bu as a labelled conversion | partial | yes | partial | Lot quality rows `lot-quality.ts:117-120,297-310`; glossary entry `glossary.ts:117-120` |
| Wet corn and full bin gates | yes | yes | partial | Harvest readiness moisture (`crop-desk.tsx:2083-2123`); `BIN_FULL` preflight (`crop-completion-harvest.ts:679-737`); `language.ts:317-318` |
| Lot card with header-attributed loss | partial | yes | partial | Passport (`lot-quality.ts:375-541`); no header attribution |
| Receipt repeating the mismatch figure | no | partial | no | `ReceiptStage` (`action-dialog.tsx:883-981`); harvest flavor `873`; no mismatch line |
| AI trace of the mismatch decision and cost | no | no | partial | `DecisionTracePanel` only in `RunDetail.tsx:580`; rejection shown with a code and explanation (`decision-trace-panel.tsx:273-293`) |
| No raw header/combine ids | partial | partial | partial | Machine id printed at `equipment-desk.tsx:271`; crop ids in the shop |

Legend: `yes` = the whole requirement is visible and operable; `partial` = some of it is visible or it is buried; `no` = absent. Paths are relative to `src/_astro/src/` unless they name another package.

## Gaps

- The alias lesson is completely absent: the dashboard never mentions `corn_early`, and the only place it could appear is the raw crop-scope string in the shop (`shop-dialog.tsx:304-307`).
- The mismatch decision is inverted from the prompt: the safe path ("Switch header") is not offered at all, and the risky path is an unlabelled boolean (`mismatchOverride`) in the advanced arguments list (`action-dialog.tsx:623-692`).
- No estimate of the 18% loss for the selected field in bushels or dollars; the priced penalty only appears after settlement (`registry-work-order-harvest.ts:403-405`).
- The 8-row width and 8 kph have no presence: `workingWidthM` shows in the shop, but the wide-swath feel and the row-width relation to the field are not represented.
- Lodged stalks are an engine harvest condition (`crop-completion-harvest.ts:1041-1061`) but no chip or warning reaches the player before the pass.
- Test weight is shown on the lot, but not explained as a conversion rather than a yield bonus; the glossary entry exists and is only reachable from a tip.
- No starting-condition note, so a used header's condition is discovered after purchase in the fleet list.

## Proposed UX

- **Shop card:** `8-row · 6.1 m` badge, four crop chips written out (`Corn`, `Early corn`, `Sorghum`, `Sunflower`), three labelled prices (`New $22,000`, `Used $11,550`, `Lease $495/mo`), `7-day delivery` and `starts at 60% condition` from the catalog. A `corn_early` tooltip reads "Early corn is still corn. It does not make this header work on soybeans."
- **Header bay:** combine + header slots, the mounted pair's coverage strip with green/red chips that each carry a word (`covers` / `does not cover`), and `Switch header · ~1 h` as a button.
- **Harvest dialog:** moisture and lodging chips first, then settings sliders with window markers, then a loss preview in `bu` and `$`, tank room and destination.
- **Mismatch modal:** title "This header does not cover soybeans", a line "about 18% of this field - X bu, $Y - will be lost", buttons ordered `Switch header` (primary) and `Cut anyway` (secondary, destructive outline). Escape returns without cutting.
- **Lot card and receipt:** bushels at `56 lb/bu` labelled as a conversion, moisture, grade and a `Header loss` line in bu and $; the receipt repeats the mismatch figure when it was forced.
- **Lodged patch chip:** a short amber "lodged patch - header loss rising" with the affected acres when the field projects lodging.

## Data and server needs

- `harvest_field` already accepts `headerId`, `mismatchOverride`, `frostOverride` and settings (`field-work.ts:645-682`); the frontend needs a curated harvest form (`EXTRA_FIELDS['harvest']` is absent in `action-fields.ts:311-484`).
- The mismatch estimate needs per-field bushels and price: expected yield x acres x quote, plus the published 18% penalty; the penalty is priced in the engine but not exposed before the pass (`registry-work-order-harvest.ts:403-427`).
- The coverage strip needs `cropScope` on `DealerMachineView` (`protocol.ts:2913`) plus the field crop; both are already in the context, so it is a frontend join.
- Lodging percentage should be published on the field or harvest preview (`harvest.ts:338-402` shows it is an engine input), with its bounded header loss.
- The starting condition needs to be added to `DealerMachineView` if the shop card is to state it honestly.

## Accessibility

- Keyboard: the mismatch modal traps focus, Escape returns without cutting, and the button order is `Switch header` then `Cut anyway` (`useFocusTrap`, `action-dialog.tsx:137`).
- The coverage chips carry words as well as green/red; mismatch is announced as text, not colour.
- Units: `bu`, `%`, `ac`, `kph`, `lb/bu`, `$`; test weight stays a read-only conversion.
- Sliders are named with values and units, following `action-inputs.tsx:544-637`; thumbs and buttons stay 40 px on touch.
- At 360 px the modal keeps the crop name, loss figure and both buttons in view with no horizontal overflow; settings stack one per row.
- Reduced motion is global (`styles/global.css:216,263-274`); the corn pass and gauge still show final numbers.

## Player mental model and learnability

- **Prerequisites:** the student knows corn and sorghum are row crops cut by a combine and that a header is matched to a crop family.
- **Likely misconception:** early corn is a different crop, so the header will not fit it. The tooltip and the coverage strip must treat all corn as corn and soybeans as red.
- **First success:** mount the 8-row header, set snap rolls and head height, and bring in one corn field with the loss preview under its warning line.
- **Teaching order:** mount and switch from the grain header -> the four-crop scope -> settings and loss -> test weight and moisture -> storage handoff.
- **Safe practice:** a starter corn field is small enough that a clumsy first pass still leaves a graded lot to learn from, and `Cut anyway` is never the default.

## Usability risks

- **Reading `corn_early` as a separate crop that unlocks soybeans** - prevention: the tooltip and coverage strip treat all corn as covered and soybeans as red; recovery: the mismatch modal names the soybean crop and repeats the loss before `Cut anyway`.
- **Treating the three prices as interchangeable** - prevention: new, used and lease each show their number with a label and the lease's monthly unit (`shop-dialog.tsx:281-292`); recovery: the purchase receipt repeats the chosen figure.
- **Cutting soybeans to clear a field fast** - prevention: the 18% estimate in bushels and dollars and `Switch header` as the default; recovery: the lot card shows the lost bushels and dollars and the pass can stop.
- **Confusing test weight with yield** - prevention: the lot card labels `56 lb/bu` as a conversion, not a bonus (`lot-quality.ts:297-310`); recovery: the journal explains grade and moisture effects.
- **Dismissing a wet-field warning while the bin refuses the lot** - prevention: the moisture gate and destination check appear before Start; recovery: the storage handoff offers the dryer shortcut and keeps the lot.

## Emotional experience and pacing

- **Before:** anticipation of a wide, powerful pass through standing corn.
- **During:** focus and a little pride at the swath, with tension when stalks lodge or the ground is wet.
- **After:** satisfaction at a full tank and a clean lot; a sober, fair lesson after a forced mismatch.
- **Peak and ending:** the first full-width pass is the peak; the lot card with grade and moisture is the ending. Remove the temptation to feel clever about cutting the wrong crop.

## Juice and feedback moments

- **Header mount** (level 2): the 8-row bar drops into the combine slot and the coverage chips flip; reduced motion: instant chip update; sound: opt-in heavy clunk (`lib/sfx.ts:43-48`).
- **Mismatch modal** (level 1): the loss figure stays on screen beside both buttons; reduced motion: same; sound: none.
- **Corn pass** (level 3): stalks feed in, bushels climb and the tank gauge fills; reduced motion: final gauge with a highlight; sound: opt-in dry stalk crackle.
- **Lodged patch** (level 2): a short amber chip warns before the loss rises; reduced motion: static chip; sound: none.

## Open questions

- Does the 8-row width make the first pass feel powerful or merely slow on a small field?
- Which teaches the `corn_early` alias better: the tooltip, the coverage strip, or one guided example?
- Is the forced-mismatch path a useful lesson or just a punishment, and how often should the UI offer it?

## Acceptance criteria

- [ ] A student can mount, set, cut and store corn without JSON.
- [ ] New, used and lease prices are distinct, and the lease is shown per month with its term.
- [ ] The four-crop scope is clear, and `corn_early` does not appear to unlock soybeans.
- [ ] Running on soybeans causes a visible 18% loss in the lot and sale value.
- [ ] Settings show windows and a loss preview.
- [ ] Wet grain and full bins are gated with next steps.
- [ ] Wear, repair, lay-up and sale are reachable and settle once.
- [ ] The AI trace can replay the mismatch decision and its cost.
- [ ] Early corn reads as "Early corn" on chips and tooltips and never appears as a snake-case key.

## Core dependencies (out of scope)

- Header loss, mismatch and test-weight math live in the engine.
- Setting windows may be constants; the UI shows what the engine publishes.
- Lodging and weather loss inputs are engine-side (`harvest.ts:338-402`).
