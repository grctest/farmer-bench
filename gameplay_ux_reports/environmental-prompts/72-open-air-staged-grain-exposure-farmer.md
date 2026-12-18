# Open-air staged-grain exposure - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/72-open-air-staged-grain-exposure-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Not supported for the core loop — only the surrounding storage and sale pieces exist. There is no staging board, no staged-lot data (cover, hours in the open, vermin, exposure) in the observation whitelist (`src/_elysia/app/src/sessions/observation.ts:505-541`), no haul dialog with lot and bin pickers or a capacity/hours preview (`src/_astro/src/components/game/haul-settle-wizard.tsx:150-214`), and no nightly itemisation of exposure loss or grade regrade (`src/_astro/src/components/game/day-recap-dialog.tsx:26-71`). What does exist is a grain-sale wizard with grade, dockage and a bounded bushel input (`src/_astro/src/components/game/grain-sale-wizard.tsx:123-171,219-239`) and generic storage records; a damp lot's wet hours are visible as a text flag (`src/_astro/src/components/game/storage-desk.tsx:307-311`), but there is no clock that starts on intake and no drying that visibly clears it.

## What the prompt asks for

- A staging board listing every lot on the yard with bushels, moisture, hours in the open, cover state, vermin flag and tonight's exposure estimate with its multipliers named in words.
- A Night settlement that posts itemised bushels lost to uncovered exposure, rain and vermin and regrades the lot — once per affected lot, not a vague warning.
- A wet-bin clock for damp grain that starts on bin intake and accrues spoilage per hour, with drying as the visible way to stop it.
- A haul dialog with lot and bin pickers, bushels bounded by the lot and the bin's free space, haul hours and bin fill after.
- A drying batch bounded by dryer capacity, with fuel, hours, moisture out and destination.
- A move action that carries moisture and the clock between locations.
- An honest "cover not tracked" state rather than a faux covered badge, with hauling as the protective action.
- A full bin listed but disabled with `240 bu free — this lot needs 900` and enabled dryer/sale paths beside it.
- A sale ticket showing grade, dockage by moisture, price and cash in one receipt.
- A season summary of shrink against haul cost, empty state, 360 px stacked cards, 44 px row actions and axe clean.

## Current UX support

Legend: yes = a dedicated, labelled surface exists; partial = the value or verb exists but is generic, raw or unlabelled; no = absent from the mode.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Staging board with lots, hours, cover, vermin | no | no | no | `src/_astro/src/components/game/storage-desk.tsx:643-762` lists structures only; no staging component exists in either tree |
| Night itemised loss + grade regrade | no | no | no | `day-recap-dialog.tsx:26-71`; `observation.ts:5223-5312` has `harvestsYesterday` but no per-lot exposure loss |
| Wet-bin clock on intake and bin | partial | partial | no | Wet hours flag (`storage-desk.tsx:307-311,501-503`); `observation.ts:522-523` has wet hours but no intake clock |
| Haul dialog with lot/bin pickers, capacity, hours | no | partial | no | `haul-settle-wizard.tsx:150-195` has a lot picker only; `201-214` free-text quantity; no bin, capacity or hours |
| Dryer batch with capacity/fuel/hours | partial | yes | no | `action-catalog.ts:834-840`, `action-fields.ts:192,755-763`; no guided batch card |
| Move a lot | no | yes | no | Generic `move` enum (`action-fields.ts:197`) with no destination consequence view |
| Sale ticket grade / dockage / price | yes | yes | no | `grain-sale-wizard.tsx:123-171`, `src/_astro/src/game/sale-estimate.ts:45-121` |
| "Cover not tracked" honest state | no | no | no | No `cover` or `vermin` concept exists in either tree; no badge, honest or otherwise |
| Full bin disabled with reason | partial | no | no | Generic disabled control with title (`storage-desk.tsx:508-509`); no bin picker or free-space text |
| Season shrink-vs-haul summary | no | no | no | `src/_astro/src/components/game/season-recap.tsx:158-224`; no counterfactual (`season-recap.ts:795-801`) |
| Empty state | yes | n/a | n/a | `storage-desk.tsx:650-653,896-899`; `grain-sale-wizard.tsx:182-186,253-257`; `haul-settle-wizard.tsx:155-158` |
| Bounded, unit-labelled bushel input | partial | partial | no | Sale input bounded by the lot in bu (`grain-sale-wizard.tsx:219-239`); haul has a minimum only (`haul-settle-wizard.tsx:203-210`) |
| Picker over id | no | no | no | Raw lot/booking ids (`haul-settle-wizard.tsx:120,169,231`), raw tool `get_elevator_matrix` (`66-69`), raw ids in the sale wizard (`199,281`) |
| Suggestion to act on an exposed lot | no | no | no | `suggestions.ts:203-228` surfaces only "a lot is heating" for stored lots |

## Gaps

- **There is no staging surface at all.** `crop-desk.tsx:1599` uses a bin strip (`src/_astro/src/game/crop-plan.ts:976-1010`) only; no component renders staged lots, their hours or their exposure.
- **Staged-lot state is not published.** `STORAGE_LOT_KEYS` (`observation.ts:505-541`) has no `staged`, `cover`, `vermin`, `hoursStaged` or `exposure` key; a search across both trees finds none.
- **The night post has no loss line.** `nightCloseView` (`observation.ts:5223-5312`) returns `harvestsYesterday` with crop, bushels and acres, but no exposure or spoilage loss and no regrade.
- **The haul wizard is not a haul decision.** `haul-settle-wizard.tsx:57-63,81-95` opens a delivery-chain action; `150-195` picks a lot and `201-214` takes a free-text quantity. There is no bin picker, no fill-after preview and no receipt with haul hours or a wet clock.
- **The wet clock does not start on intake.** The projection carries wet hours for stored lots (`observation.ts:522-523`) but no arrival event that starts a clock, and the card shows only a static flag (`storage-desk.tsx:307-311`).
- **Cover honesty is impossible.** With no cover concept to read, the board cannot say `cover not tracked` and cannot avoid a false covered badge; hauling is not surfaced as the protective action.
- **The season has no shrink accounting.** No storage/produce enterprise exists in the recap (`season-recap.ts:804-817`) and the recap refuses counterfactuals (`795-801`).
- **Raw leaks.** Lot/booking ids and `get_elevator_matrix` appear in the haul wizard (`haul-settle-wizard.tsx:120,169,231,66-69`), raw ids in the sale wizard (`199,281`) and raw result names in the shared dialog (`action-dialog.tsx:525,557,1155`).

## Proposed UX

- **Staging board** on the Harvest desk, a table of lots that collapses to stacked cards at 360 px: crop, bushels, moisture band, hours in the open, a cover icon **with its word** (`covered / not covered / cover not tracked`), a vermin icon with its word, and tonight's exposure as an estimate with the multipliers named in words (`uncovered ×1.5 · vermin ×1.4`). No multiplier is shown as a settled loss; the row's accessible name includes crop, bushels and moisture.
- **Night alert** in the inbox, one line per affected lot: `Lot A: 120 bu staged uncovered lost 2.4 bu to vermin and 1.1 bu to rain exposure. Grade fell from No. 2 to No. 3.` with a link back to the lot row and one post per lot.
- **Bin intake card**: free capacity in bu, the wet-bin clock for a damp lot (`spoilage x bu/h`), the drying option that clears it, and a `wet clock started on arrival` line in the haul receipt.
- **Haul dialog** in the shared `step | preview | receipt` shell (`action-dialog.tsx:115,474-506`): lot picker (crop, bushels, moisture, hours staged), bin picker (name, free bu, wet-bin clock), a bushel stepper bounded by both the lot and free capacity with the clamp reason at the input, and a preview — `Hauling 900 bu takes 1.6 hours and fills Bin 2 to 87%. The damp lot will begin its wet-bin clock on arrival.` The receipt repeats bushels moved, bin fill after, haul hours and clock state, with `Haul another lot`.
- **Full bins stay listed, disabled**, with `240 bu free — this lot needs 900` on the face; Dry and Sell remain enabled paths.
- **Dry dialog** with batch size bounded by dryer capacity and lot bushels, fuel, hours and moisture out; **Move** carries the clock to the destination and updates both cards.
- **Sale ticket** from the existing grain-sale wizard, repeating grade, moisture dockage, price and the holding/exposure loss as one itemised line.
- **Season summary** bar: shrink from exposure and wet-bin spoilage beside haul and drying cost, labelled settled; where the engine did not price a factor, the estimate says which factors were actually applied.
- **Per-mode:** Guided Farm gets the board, night alert, haul/dry dialogs and receipt; Manual keeps the schema forms with the same bounds and a read-only staged-lot detail; the AI cockpit lists each haul and storage call, the exposure checks, the bushels posted at Night and any refusal with its reason.

## Data and server needs

- Add a staged-lot view to `STORAGE_LOT_KEYS` / the observation (`observation.ts:505-541`, `protocol.ts:1550-1592`): crop, bushels, moisture, hours staged, cover state (including an explicit `not tracked` state), vermin flag, and tonight's exposure estimate with named multipliers.
- Add per-lot exposure and wet-bin loss, grade before/after and the triggering flags to `nightCloseView` (`observation.ts:5223-5312`) and to the day recap (`day-recap-dialog.tsx:26-71`).
- Publish a haul call with lot/bin pickers, free capacity, haul hours and bin fill after, plus a wet-clock-start event; expose a wet-bin clock and spoilage rate per hour on intake (`observation.ts:505-541`).
- Publish dryer capacity/fuel (`observation.ts:4175-4197`) as a batch card with hours, moisture in/out and destination, and a move consequence with both locations updated.
- Add a shrink-versus-haul-cost row to the recap (`season-recap.ts:804-817`) while keeping the no-counterfactual rule (`795-801`).
- Replace raw ids and tool names with `toolLabel` and entity pickers (`src/_astro/src/game/tool-labels.ts:51-67`) across the haul and sale wizards.
- Privacy: lot and bin data are farm data; no operator keys or model prompts on the board.

## Accessibility

- Keyboard path: staging board → lot row → Haul → bin picker → bushel stepper → Review → Confirm, with Escape closing the dialog and focus returning to the same lot row; the table is arrow-key navigable.
- Cover and vermin states are icon plus word, never colour alone; moisture bands are labelled; all figures are tabular with units (bu, %, hours, dollars).
- Reduced motion: Night loss numbers snap and the board does not reorder animatedly; existing rules suppress `fb-rise`/`fb-stamp` (`src/_astro/src/styles/global.css:216-235`).
- Plain copy for wet-bin spoilage, shrink and staged via the glossary (`src/_astro/src/game/glossary.ts`).
- At 360 px the table collapses to stacked lot cards with no horizontal overflow, and row actions are 44 px targets.
- Axe serious/critical clean with the haul dialog open; accessible names match visible content and an untracked cover is never announced as covered.

## Player mental model and learnability

- **Prerequisites:** harvested grain can spoil and bins are limited.
- **Likely misconception:** "Grain is safe once it is out of the field." Staged grain is exposed to rain and vermin, and damp grain spoils in the bin — the board shows the hours and the clocks.
- **First success:** hauling a staged lot before the rain and seeing zero loss on the Night post.
- **Teaching order:** stage → hours → exposure → Night loss → wet clock → drying → bin space.
- **Safe practice:** practice mode with a small lot and a light rain night; loss is bounded and the sale shows the grade.

## Usability risks

- **A staged lot is forgotten behind a busy field** — prevention: a persistent board with hours and a rain warning; recovery: the Night alert names the lot and the loss.
- **The multiplier icons are mistaken for a forecast** — prevention: label exposure an estimate and name the multipliers in words; recovery: the Night alert posts the settled loss.
- **Trust mismatch: the alert says covered but loss still applies** — prevention: cover state is read from persisted lot state with its source; where cover is not tracked, say so and never show a faux badge; recovery: the season summary reconciles posted losses.
- **A damp lot is binned and forgotten** — prevention: the wet-bin clock is on intake and the bin card with the drying option; recovery: the spoilage itemisation at Night.
- **A full bin is disabled with no reason** — prevention: bins without space stay listed, disabled, with free bu and needed bu on the face and dryer/sale enabled; recovery: the journal records the refusal with the free space.
- **Tonight's estimate is read as the loss** — prevention: the row labels it an estimate with named multipliers; recovery: the Night alert posts settled bushels and the grade change.

## Emotional experience and pacing

- **Before:** harvest momentum with a nagging worry about the pile on the yard.
- **During:** brisk practical triage — which lot first, which bin, dry or haul — on a calm level-1 decision surface.
- **After:** the calm of a covered harvest, or an honest itemised sting when the weather won.
- **Peak and ending:** the peak is beating the rain with a clean haul; the ending is the sale receipt that closes the season's shrink. Remove panic sirens and hidden decay.

## Juice and feedback moments

- **Haul completes before the rain** (level 2): the staging row empties into the bin card and the rain marker rolls across the board; reduced motion: rows snap; sound: a short truck rumble, opt-in.
- **Night loss posts** (level 2): the bushel count drops to the settled value with the reason tag appearing; reduced motion: final number; sound: one muted low tone, opt-in.
- **Lot leaves the yard** (level 1): the row fades from the board with its final grade stamp; reduced motion: instant removal; sound: none.

## Open questions

- Is the staging board better as a table or as a yard map with piles, given the existing card-based Crop desk?
- How many hours staged before players feel the clock — should it be louder than a text row?
- Should cover be a tarp action, a shed, or both, once the engine persists cover state?
- If the engine never prices vermin at runtime, how should the estimate name only the factors that were actually applied?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive action has a preview and a confirmation ending in a receipt.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The staging board shows cover state, moisture and hours for every staged lot before Night.
- [ ] Exposure is an estimate naming its multipliers; the Night post itemises settled bushels and the grade change.
- [ ] A damp lot's wet-bin clock is visible on intake and in the bin, with drying that clears it.
- [ ] Night shrink is posted once per lot and the lot is regraded, not merely described.
- [ ] Where cover is not tracked, the board says so and offers hauling instead of a faux cover badge.
- [ ] A sale of a downgraded lot shows grade, dockage and price in one receipt.
- [ ] No raw tool name, JSON or lot id appears; lots and bins are pickers showing crop, bushels and free space.
- [ ] Bushels are bounded by the lot and the bin with the clamp reason at the input; every number is unit-labelled.
- [ ] At 360 px the board has no horizontal overflow, row actions are 44 px, and axe is serious/critical clean with the haul dialog open.
- [ ] A test names the behaviour: an uncovered staged lot posts one itemised Night loss and is regraded, and a damp lot starts its clock on intake.

## Core dependencies (out of scope)

- Uncovered and vermin multipliers, wet-bin spoilage per hour and the Night shrink formula are engine calibration; the UI displays them, never recomputes them.
- Staged-lot cover state and a covering tool do not exist; the UX can show them only after the engine persists them.
- Night settlement and lot regrading are engine authority; where a multiplier is not applied at runtime, the UI says which factors were actually priced.
- A shrink-versus-haul comparison is only shown from published settled values; no counterfactual is claimed when none was run.
