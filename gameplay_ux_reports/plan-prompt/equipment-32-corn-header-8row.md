# Corn header (8-row) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-32-corn-header-8row.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The current dashboard can acquire a header with three distinctly labelled price options, show its working width and plain-language crop capabilities, display header loss and combine settings as read-only labelled rows, and gate a harvest behind a dry-run preview that ends in a staying-open receipt. It also shows field moisture with estimate labels and storage bands, and test weight as a labelled `lb/bu` readout. The decisive player-facing beats are missing: there is no 8-row badge or green/red coverage strip, no `corn_early` alias teaching, no settings sliders with marked windows, no loss preview before committing, and no mismatch modal that names the crop and repeats the 18% loss in bushels and dollars. The AI trace groups `harvest_field` under `crops`, so a header mismatch decision cannot be replayed.

## What the prompt asks for

- Represent the header end to end: acquire, mount, switch, set, cut, wear, repair, store, sell.
- Keep new price ($22,000), used price ($11,550) and monthly lease ($495) visibly distinct with units.
- Make the four-crop scope explicit and teach that early corn is still corn, not a key that unlocks soybeans.
- Make running the header on soybeans a real 18% loss with a visible dollar consequence.
- Show test weight and moisture where the crop needs them.
- Make bin capacity and wet grain real gates with a next step.
- Guided Farm: Shop card, "Harvest corn" quick action, header bay, Inbox lot report, journal, Holdings.
- Manual: combine/header configure, harvest work order, settings form, storage handoff.
- AI cockpit: trace the header choice, mismatch decision, loss and storage.
- Bounded settings with mid-window defaults, pickers over ids, a mismatch modal with focus management, a staying-open in-dialog receipt and the deal shown before commitment.

## Current UX support

Legend: yes = the mode exposes the task end to end; partial = data or a generic form exists but the player-facing step is incomplete; no = absent from that mode.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Three labelled acquisition prices (new/used/lease per month) | yes | yes | no | Shop rows `new / used / lease …/mo` plus a 4-column compare table (`shop-dialog.tsx:161-173`, `:447-539`) |
| Working width and crop capability text | partial | partial | no | `workingWidthM` in m and `Works: …` capabilities (`shop-dialog.tsx:152-178`) |
| 8-row badge and green/red coverage strip | no | no | no | No coverage strip symbol in the tree; capability is a comma list only (`shop-dialog.tsx:175-178`) |
| `corn_early` alias teaching | no | no | no | No alias tooltip in the header path; glossary is unrelated (`game/glossary.ts:20`) |
| Mount / switch from a grain header with 1-hour estimate | partial | partial | no | Machine selection by name in Equipment (`equipment-desk.tsx:582-666`), no switch-hours line |
| Header width, loss and settings readout | partial | partial | partial | `Header & loss` labelled rows from machine facts (`equipment-desk.tsx:1527-1541`, `machine-dossier.ts:1204-1236`) |
| Settings sliders with marked windows and loss preview | no | partial | no | Generic number controls; slider only when span ≤ 1000 (`action-inputs.tsx:684-808`) |
| Field moisture with estimate labels and bands | yes | yes | no | `Harvest readiness` gauge with "(estimate)", safe/market/severe bands (`crop-desk.tsx:2060-2152`) |
| Test weight shown as a labelled conversion | partial | partial | no | `Test weight … lb/bu` readout (`game/lot-quality.ts:119-126`) |
| Mismatch modal naming crop and 18% bu/$ loss | no | no | no | No mismatch modal symbol; action dialog is a generic Details→Review wizard (`action-dialog.tsx:471-505`) |
| Harvest work order with dry-run preview | partial | partial | no | "Harvest a field" curated action (`action-catalog.ts:266-276`); preview states changed sections (`action-dialog.tsx:506-549`) |
| Bin capacity and wet-grain handoff | partial | partial | no | Storage structure capacity/free/prep readouts (`storage-desk.tsx:402-444`); drying action (`action-catalog.ts:833-840`) |
| Lot with grade, moisture and header-attributed loss | partial | partial | no | Lot grade/wet hours/test weight (`market-depth.tsx:167-180`, `lot-quality.ts:119-156`); loss explanations are alert text (`crop-desk.tsx:2154-2187`) |
| Wear, repair, lay-up, sell | partial | partial | no | Service and repair readouts/actions (`equipment-desk.tsx:1610-1656`, `:2926`) |
| AI replay of the header/mismatch decision | no | no | partial | Trace maps `harvest_field` → `crops`, no header domain (`game/decision-trace.ts:5-20`, `:22-92`) |
| Receipt stays open; numbers labelled and unit-bearing | partial | partial | no | `ReceiptStage` with `ToolReceipt` and "Engine-settled amounts" (`action-dialog.tsx:1043-1134`, `game-ui.tsx:489-578`) |

## Gaps

- **No coverage strip or alias teaching.** `shop-dialog.tsx:175-178` renders `Works: {capabilities.join(', ')}` as one text line. There is no symbol producing "covers / does not cover" chips for corn, early corn, sorghum, sunflower and soybeans, so the central misconception in the prompt is unaddressed.
- **`corn_early` leaks as a key.** No tooltip in the harvest or header path names early corn as corn. Field/crop rows show `cropId` verbatim (`crop-desk.tsx:1437`, `market-depth.tsx:214`), so a snake-case key can reach a player surface.
- **Settings are read-only facts, not controls.** `headerLoss` collects width, loss and combine settings into `MachineSettingRow`s (`machine-dossier.ts:1204-1236`) rendered by `FieldList` (`equipment-desk.tsx:1534-1539`). `NumberControl` adds a slider only when `max - min ≤ 1000` (`action-inputs.tsx:785-798`), so there is no marked window for snap rolls, head height, chains, concave or fan, and no live loss preview.
- **The mismatch path does not exist.** `ActionDialog` offers one confirm label, `Do it` (`action-dialog.tsx:481`), with no secondary default/secondary pair and no modal that repeats a crop name and an 18% estimate in bu and $. A forced cut can be confirmed from a generic button.
- **The three prices are labelled but the lease term is thin.** `shop-dialog.tsx:166-167` shows `lease …/mo` and the compare table shows "monthly" for cash after (`:518-535`), but there is no term line beside the lease, so the billing rhythm is only implied.
- **Raw ids on player surfaces.** Shop and equipment rows render machine ids in `font-mono` and the Inbox/journal renders `entry.tool` raw (`journal-panel.tsx:533`) and a state hash (`:552-558`). Compare with `toolLabel`, which is used correctly in the Inbox card (`inbox-card.tsx:14`, `:125`).
- **Loss is explanatory, not attributed in the receipt.** `crop-desk.tsx:2154-2187` lists alerts mentioning a field; `receiptLinesFromDetails` filters settlement-shaped keys only (`settlement-preview.ts:30-49`). A header-attributed loss in bu and $ is not a receipt line.
- **No AI header decision surface.** `domainOfTool` has no header or credit domain; `harvest_field` maps to `crops` (`decision-trace.ts:14`). The cockpit cannot replay the header choice or the mismatch cost.

## Proposed UX

- **Shop card (reuse `ShopDialog`):** add an "8-row" badge, width `6.1 m`, and a coverage strip with word + colour chips: `covers corn`, `covers early corn`, `covers sorghum`, `covers sunflower`, `does not cover soybeans`. Keep the existing new/used/lease compare table (`shop-dialog.tsx:447-539`) and add a lease term line.
- **Header bay (reuse Equipment desk):** a combine + header slot with `Switch from grain header · ~1 hour` and the existing Service/Delivery sections (`equipment-desk.tsx:1578-1656`). A tooltip on the early-corn chip says "Early corn is still corn. It does not make this header work on soybeans."
- **Harvest dialog (reuse `ActionDialog`):** extend the Review step with snap roll, head height, gathering chains, concave and fan as bounded sliders with their windows marked on the track and a mid-window default (reuse `NumberControl`, `action-inputs.tsx:695-808`). Show tank room, field moisture, lodging warning and a loss preview in bu and $ before `Start harvest`.
- **Mismatch modal (new dialog, not a new desk):** names the field crop, shows `about 18% loss · N bu · $M`, puts `Switch header` first as default and `Cut anyway` secondary. Focus is trapped; Escape cancels without cutting. The receipt repeats the figure.
- **Pass and lot cards (reuse market/lot rows):** pass card with acres, bushels, loss and tank fill; lot card with grade, moisture, `56 lb/bu` labelled as a conversion, and header-attributed loss in bu and $. Storage handoff reuses `StorageDesk` capacity/free/prep (`storage-desk.tsx:402-444`) with a dryer shortcut (`action-catalog.ts:833-840`).
- **Teaching order:** mount → set → cut one field → store → read the loss. `SuggestionsPanel` ("Today at the farm", `suggestions-panel.tsx:13-79`) can carry the first hint; `PlanTray` (`plan-tray.tsx:15-120`) can batch switch → cut → unload.
- **Modes:** Guided Farm gets the strip, the modal and a level-2 pass celebration; Manual gets the same fields in a dense, quiet form; AI cockpit gets a read-only header choice row in `decision-trace-panel.tsx:28-36` with `Human`/`AI-assisted` labels (`PlayScreen.tsx:485`).
- **Never:** a typed combine/header id, a bare `Confirm`, or an unlabelled test-weight number.

## Data and server needs

- Project header identity: width, row count, crop coverage set, an explicit early-corn alias flag, new/used/lease prices and lead time. The Shop already receives width and capabilities (`shop-dialog.tsx:152-178`), so extend the same view rather than add a desk.
- Publish combine/header switch hours and the mounted-header state on the machine view consumed by `equipment-desk.tsx:582-666`.
- Publish each setting's minimum, maximum, default and unit so `NumberControl` can draw marked windows; today it only receives schema `min`/`max` (`schema-form.tsx:445-454`, `action-inputs.tsx:750-752`).
- Return a **dry-run** mismatch/preview envelope with estimated loss in bushels and dollars for the selected field before commit; the current preview only reports changed sections and a state digest (`action-dialog.tsx:530-549`).
- Publish header-attributed loss on the lot row and test weight with its `lb/bu` unit (`protocol.ts:1179-1181` already carries `testWeightLbPerBu`).
- Add a `header` domain to `domainOfTool` (`decision-trace.ts:94-103`) and a typed mismatch decision to the run trace. No personal or provider data is involved; the existing seed redaction (`observation.ts:255-278`) is unrelated to player finance.

## Accessibility

- Keyboard: shop compare, coverage chips, every setting slider, the mismatch modal and the receipt are reachable by Tab; focus is trapped in the modal and returns to the harvest row on Escape.
- Coverage chips carry the word "covers"/"does not cover" as well as colour; mismatch is announced as text, never red alone (`sale-gate-banner.tsx:23-38` is the house pattern for status words).
- Units shown: `bu`, `%`, `ac`, `kph`, `lb/bu`, `$`. Numbers are right-aligned and tabular (`shop-dialog.tsx:455-479`).
- Respect `prefers-reduced-motion`; the pass animation degrades to a final gauge with a highlight. Sound is opt-in.
- 360 px: the mismatch modal keeps crop name, loss figure and both buttons in view; slider thumbs and modal buttons are at least 44 px (`action-inputs.tsx:737-740` uses `size-10` on small screens). No horizontal overflow and axe serious/critical clean with the modal open.
- Accessible names match visible content; avoid raw ids as the only name by using `actionLabelForTool`/`toolDisplayName` (`tool-labels.ts:71-86`).

## Player mental model and learnability

- **Prerequisites:** the student knows row crops are combined and that a header is matched to a crop family.
- **Likely misconception:** early corn is a separate crop, so a corn header will not fit it — or worse, that it widens the header to soybeans. The strip must show early corn green and soybeans red with words.
- **First success:** mount the 8-row header, set snap rolls and head height, and bring in one corn field with the loss preview under its warning line.
- **Teaching order:** mount and switch → four-crop scope and alias → settings and loss → test weight and moisture → storage handoff.
- **Safe practice:** a starter corn field small enough that a clumsy first pass still leaves a graded lot; the dry-run preview and "Do another" receipt (`action-dialog.tsx:1127-1130`) let the student retry.

## Usability risks

- **Reading `corn_early` as a crop that unlocks soybeans** - prevention: tooltip and worded coverage strip; recovery: mismatch modal names soybeans and repeats the loss before `Cut anyway`.
- **Treating new/used/lease as interchangeable** - prevention: labelled rows plus the compare table's `Price / Delivery / Cash after` columns (`shop-dialog.tsx:455-539`) and `/mo` unit; recovery: the purchase receipt restates the chosen option and billing rhythm.
- **Trust risk: loss estimate read as a settled number** - prevention: label the 18% figure as an estimate in the modal and use the `estimate` basis on receipt lines (`settlement-preview.ts:37-49`); recovery: the lot card and journal show the booked bu and $.
- **Disabled option with an invisible reason** - prevention: a full bin or wrong-crop block names "Full bin: only N bu free" or "Covers corn, sorghum, sunflower only" beside the disabled button (the chip pattern already shows a reason line, `action-dock.tsx:57-92`); recovery: dryer shortcut or `Switch header` stays one click away.
- **Confusing test weight with yield** - prevention: label `56 lb/bu` as a conversion beside bushels (`lot-quality.ts:119-126`); recovery: journal explains grade and moisture effects.

## Emotional experience and pacing

- **Before:** anticipation of a wide, powerful pass through standing corn.
- **During:** focus and a little pride at the swath, with tension when lodging or wet ground appears in the field-conditions list (`equipment-desk.tsx:1543-1576`).
- **After:** satisfaction at a full tank and a clean lot; a sober, fair lesson after a forced mismatch.
- **Peak and ending:** the first full-width pass is the peak; the lot card with grade, moisture and attributed loss is the ending. Remove any sense that cutting the wrong crop is a clever shortcut.

## Juice and feedback moments

- **Header mount** (level 2): the bar drops into the combine slot and coverage chips flip; reduced motion: instant chip update; sound: heavy clunk, opt-in.
- **Mismatch modal** (level 1): the loss figure stays beside both buttons; reduced motion: same; sound: none. This is a decision surface, so it stays quiet.
- **Corn pass** (level 3): stalks feed in, bushels climb and the tank gauge fills; reduced motion: final gauge with a highlight; sound: dry stalk crackle, opt-in.
- **Lodged patch** (level 2): a short amber chip warns before loss rises; reduced motion: static chip; sound: none.

## Open questions

- Does 8-row width make the first pass feel powerful or merely slow on a small field?
- Which teaches the alias better: the coverage-strip word, the tooltip, or one guided early-corn example?
- Is the forced-mismatch path a useful lesson or just a punishment, and how often should the UI offer it?

## Acceptance criteria

- [ ] A student can mount, set, cut and store corn without reading JSON or a tool name.
- [ ] New, used and lease prices are distinct, unit-labelled and the lease shows its term.
- [ ] The coverage strip marks all corn (including early corn) as covered and soybeans as not covered, in words and colour.
- [ ] `corn_early` never appears as a snake-case key on a player surface.
- [ ] Running on soybeans produces a mismatch modal with the crop name and an 18% estimate in bu and $.
- [ ] The resulting lot and sale value show the booked loss in bu and $.
- [ ] Every setting is bounded to a marked window, defaults mid-window and shows its unit.
- [ ] Wet grain and a full bin are gated before `Start` with a dryer/alternative next step.
- [ ] Test weight is a labelled `lb/bu` conversion, never an editable input.
- [ ] Wear, repair, lay-up and sale are reachable and settle once.
- [ ] The receipt stays in the dialog and the AI trace can replay the header choice and mismatch cost.
- [ ] At 360 px the modal keeps crop, loss and both buttons in view; targets are 44 px, axe is serious/critical clean.
- [ ] A test asserts the coverage strip marks all corn as covered and soybeans as not covered.

## Core dependencies (out of scope)

- Header loss, mismatch percentage and test-weight math live in the engine; the UI can only present published values.
- Setting windows may be engine constants; the UI shows what the engine publishes and cannot invent ranges.
- Lodging, stones and weather loss inputs are engine-side, as are wear and breakdown probabilities.
- An engine dry-run that prices the mismatch without mutating state is required for the honest pre-commit estimate; the current preview only reports changed sections and a state digest (`action-dialog.tsx:530-549`).
