# Open-air staged grain exposure - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/72-open-air-staged-grain-exposure-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Night pass already prices open-air exposure with uncovered and vermin multipliers plus wet-bin spoilage for unstored lots, and the storage desk shows wet hours for binned lots; but there is no staging board, no per-lot exposure or cover state, no wet-bin clock on intake, and staged lots disappear into a product-level inventory aggregate until they are binned.

## What the prompt asks for

- Every staged lot on one board with bushels, moisture, hours in the open, cover state and exposure risk.
- The night priced: uncovered grain and vermin pressure post a real, itemised bushel loss, not a toothless warning.
- Wet grain as a clock: a damp lot entering storage accrues spoilage per hour, and the card shows the clock and the drying that stops it.
- Harvest as a queue decision: haul to the bin, dry first, or leave staged - each with a comparable cost.
- The hand-off taught: grain is safe when it is dry, covered and binned, not when it is harvested.
- Honest cover: where cover is not tracked, say so and offer hauling as the protective action instead of a faux badge.
- Warnings for rain while staged, a lot staged past a day, vermin near the yard and a damp lot approaching the bin.
- Accessibility: keyboard path, cover and vermin as icon plus word, labelled moisture bands, consistent bu/%/h/$ units, tabular figures, reduced motion, plain-language help.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Staging board: lot, crop, bu, moisture, hours, cover, vermin, projected loss | no | no | no | The storage slice lists only lots with a `storageStructureId` (`observe-views-slices.ts:159-160`); inventory is aggregated by product and unit with no lot detail (`observation.ts:1082-1117`); no cover state exists in storage state |
| Night exposure loss itemised per lot | partial | partial | partial | Staged lots take `openAirExposureLossBu` with 1.5 uncovered and 1.4 vermin multipliers (`market-system.ts:653-682`, `drying.ts:506-515,554-589`); only a generic wet-holding notice is posted (`market-system.ts:858-880`) |
| Wet-bin clock on intake and in the bin | partial | partial | partial | The storage desk lot table shows wet hours (`storage-desk.tsx:402-440`); `store_grain` posts no clock preview (`storage.ts:2402-2561`); the wet-limit notice is generic (`market-system.ts:531-548`) |
| Harvest queue decision: haul, dry or stage with cost | no | partial | partial | Hauling and settlement wizard (`haul-settle-wizard.tsx:79-130`, `haul-plan.ts:25-73`); store and dry actions (`action-catalog.ts:492-508,582-588`); no comparison against leaving a lot staged |
| Cover state shown honestly | no | no | no | Cover is not persisted anywhere in storage state; the engine applies the uncovered multiplier unconditionally (`market-system.ts:666-677`) |
| Night alert with grade change | partial | partial | partial | Grade aging settles at `market-system.ts:714-728`; no per-lot staged alert names the lot, bushels or new grade |
| Warnings: rain forecast, staged past a day, vermin, damp lot | no | no | no | Seven-day forecast exists in `TurnContext.weather.days` (`observation.ts:1118-1135`), but no staging surface reads it; no vermin state exists for lots |
| Sale receipt with grade and moisture dockage | partial | partial | partial | Haul estimate ticket (`haul-plan.ts:31-73`); settlement preview explains moisture discount (`settlement-preview.ts:321-329`) |
| Accessibility and plain-language help | partial | partial | no | Glossary explains shrink and holding window (`glossary.ts:113-119,394-406`); no staging terms, cover icons or board keyboard path |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list, record or alert; no = absent.

## Gaps

- Staged lots have no row anywhere. The storage desk filters them out (`observe-views-slices.ts:159-160`) and the inventory view sums them by product, so a lot sitting on the yard has no identity, no hours and no moisture in the UI.
- No cover or vermin state is persisted, so the board cannot show an honest cover icon; the Night applies both multipliers regardless (`market-system.ts:666-677`). The prompt's honest fallback - say cover is not tracked and offer hauling - does not exist.
- The projected exposure loss is never shown before the Night settles; the player sees only the aftermath in a generic notice.
- The wet-bin clock is visible only after a lot is already in a bin, and the intake preview does not state that the clock will start on arrival or at what rate.
- The Night's staged-lot loss does not produce a per-lot alert with bushels by reason and the grade change; the only notice is the aggregate wet-holding line.
- There is no rain-while-staged warning tying the forecast to a lot on the yard.
- The haul/dry/stage comparison is absent: the haul wizard is a delivery-and-settlement flow, not a staging triage.
- Grade regrading after the Night is not announced on the lot, so a downgraded staged lot is discovered at sale.
- No empty state explains what staging is or where grain appears.

## Proposed UX

- **Staging board (Harvest desk or the top of the Crop desk):** one row per unstored lot - `Lot L-14 · corn · 900 bu · 16.2% · 14 h staged · cover: not tracked · tonight ~3.2 bu (estimate)`. Moisture uses a labelled band, and the exposure estimate names its multipliers in words: `uncovered x1.5, vermin x1.4`.
- **Honest cover line:** when cover is untracked, the row says `Cover not tracked in this build - hauling is the protective action` and never shows a green tarp icon.
- **Row expander (one at a time):** bin capacity and haul hours, the wet-bin clock that will start on arrival, the drying option with fuel and hours, and the sell option. The three verbs sit side by side with their costs so the queue decision is a comparison, not a guess.
- **Haul preview:** `Hauling 900 bu takes 1.6 h and fills Bin 2 to 87%. The damp lot will begin its wet-bin clock on arrival: 16.2% at 0.1%/h.`
- **Bin intake card:** free bushels, the wet clock for each damp lot, the spoilage rate per hour, and the drying batch that clears it.
- **Night alert card:** one line per affected lot - `Lot L-14: 120 bu staged uncovered lost 2.4 bu to vermin and 1.1 bu to rain exposure. Grade No. 2 -> No. 3.` - with a link back to the lot.
- **Rain marker:** the seven-day forecast over the board; a lot staged under a rain day gets an amber row edge and the word `rain in 2 days`.
- **Empty state:** `Nothing is staged. Grain appears here when a haul is waiting or a bin is full.`
- **Progressive disclosure:** the board shows the queue table; the row holds the verbs; the Night history and multipliers live in a drawer. Never more than one expanded row.
- **Primary flow:** combine a field -> see two lots on the board, one damp, rain coming -> compare haul, dry and stage -> confirm a haul with the wet-clock consequence -> read the Night post -> plan the next field with the bin space left.

## Data and server needs

- Add a `stagedLots` array to `StorageDeskView` (`protocol.ts:867-873`) or a new typed slice: `lotId`, `productId`, `quantity`, `unit`, `moisturePct`, `hoursStaged`, `coverTracked: false`, `projectedLossBu`, `multipliers {uncovered, vermin}`, `wetHoldingHours`, `wetHoldingLimitHours`, `grade`, `projectedGrade`, `storageStructureId: null`.
- Stop dropping unstored lots from the storage projection (`observe-views-slices.ts:159`); keep the stored-lot rows as they are.
- Publish per-lot Night results: today only aggregate notices exist (`market-system.ts:858-880`). Add a notice or a `yesterday` entry per lot with bushels by reason and the grade change from `market-system.ts:714-728`.
- Return the wet-bin clock and spoilage rate in the `store_grain` preview and in the bin card; `grainStorageRiskReadout` already computes the rate and next-day spoilage (`drying.ts:1727-1847`).
- Keep the exposure multipliers engine-owned (`drying.ts:512-515`); the UI shows them as words and never recomputes the loss.
- Tie the rain marker to `TurnContext.weather.days` (`observation.ts:1118-1135`); no new server field is needed for the forecast.
- Cover state and a covering tool do not exist; do not add a protocol field until the engine persists them.

## Accessibility

- Cover and vermin are icon plus word, never colour alone; moisture bands are labelled.
- Units are consistent and tabular: `bu`, `%`, `h`, `$`; the board does not reorder animatedly.
- Keyboard path: staging board -> lot row -> Haul/Dry/Sell -> confirm, with focus restored.
- Reduced motion: Night loss numbers snap to their values and rows do not slide (`global.css:216-219`).
- One-time plain-language explanations for `staged`, `wet-bin spoilage` and `shrink`.

## Player mental model and learnability

- **Prerequisites:** harvested grain can spoil, bins are limited, and rain wets what is outdoors.
- **Likely misconception:** "grain is safe once it is out of the field." The correction: staged grain is exposed and damp grain spoils in the bin - the board shows hours and clocks.
- **First success:** hauling a staged lot before the rain and seeing zero loss on the Night post.
- **Teaching order:** stage -> hours -> exposure -> Night loss -> wet clock -> drying -> bin space.
- **Safe practice:** practice mode with a small lot and a light rain night; the loss is bounded and the sale shows the grade.

## Usability risks

- **The staged lot is forgotten behind a busy field** - prevention: a persistent board with hours and a rain marker; recovery: the Night alert names the lot and the loss.
- **The multiplier icons are mistaken for a forecast** - prevention: label the exposure an estimate and name the multipliers in words; recovery: the Night alert shows the settled loss.
- **Trust mismatch: the alert says covered but the loss still applies** - prevention: cover state comes only from persisted lot state; where it is not tracked, say so and never show a faux badge; recovery: the season summary reconciles posted losses.
- **A damp lot is binned and forgotten** - prevention: the wet clock appears on intake and on the bin card with the drying option; recovery: the Night spoilage itemisation.

## Emotional experience and pacing

- **Before:** harvest momentum with a nagging worry about the pile on the yard.
- **During:** brisk, practical triage - which lot first, which bin, dry or haul.
- **After:** the calm of a covered harvest, or an honest itemised sting when the weather won.
- **Peak and ending:** the peak is beating the rain with a clean haul; the ending is the sale receipt that closes the season's shrink. Remove panic sirens and hidden decay.

## Juice and feedback moments

- **Haul completes before the rain** (level 2): the staging row empties into the bin card and the rain marker rolls across the board; reduced motion: rows snap; sound: a short truck rumble, opt-in.
- **Night loss posts** (level 2): the bushel count on the lot row drops to the settled value with the reason tag appearing; reduced motion: final number; sound: one muted low tone, opt-in.
- **Lot leaves the yard** (level 1): the row fades with its final grade stamp; reduced motion: instant removal; sound: none.

## Open questions

- Is the staging board better as a table or as a yard map with piles?
- How many hours staged before players feel it - should the clock be louder?
- Should cover be a tarp action, a shed, or both, once the engine tracks it?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The staging board shows cover state, moisture and hours for every staged lot before the Night pass.
- [ ] Exposure is labelled an estimate that names its multipliers, and the Night post itemises settled bushels and the grade change.
- [ ] A damp lot's wet-bin clock is visible on intake and in the bin, with the drying action that clears it.
- [ ] The Night shrink is posted once per lot and the lot is regraded, not merely described.
- [ ] Where cover state is not tracked by the engine, the board says so and offers hauling instead of a faux cover badge.
- [ ] A sale of a downgraded lot shows grade, dockage and price in one receipt.

## Core dependencies (out of scope)

- The uncovered and vermin multipliers, the wet-bin spoilage rate per hour and the Night shrink formula are engine calibration (`drying.ts`, `storage-logistics.ts`); the UI displays them.
- Staged-lot cover state and a covering tool do not exist yet; the UX can show them only after the engine persists them.
- Night settlement and lot regrading are engine authority.
- Where the multipliers are not applied at runtime, the UI must show an honest estimate that says which factors the engine actually priced.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-02-weather-water-environment.md`.
- **Delivered since the report:** regime-aware 7-day weather strip; band gauge; field environment board; storage threshold honesty; weather recap. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - Staged lots have no row anywhere. The storage desk filters them out (`observe-views-slices.ts:159-160`) and the inventory view sums them by product, so a lot sitting on the yard has no identity, no hours and no moisture in the UI.
  - No cover or vermin state is persisted, so the board cannot show an honest cover icon; the Night applies both multipliers regardless (`market-system.ts:666-677`). The prompt's honest fallback - say cover is not tracked and offer hauling - does not exist.
  - The projected exposure loss is never shown before the Night settles; the player sees only the aftermath in a generic notice.
  - The wet-bin clock is visible only after a lot is already in a bin, and the intake preview does not state that the clock will start on arrival or at what rate.
  - The Night's staged-lot loss does not produce a per-lot alert with bushels by reason and the grade change; the only notice is the aggregate wet-holding line.
  - There is no rain-while-staged warning tying the forecast to a lot on the yard.
  - The haul/dry/stage comparison is absent: the haul wizard is a delivery-and-settlement flow, not a staging triage.
  - Grade regrading after the Night is not announced on the lot, so a downgraded staged lot is discovered at sale.
  - No empty state explains what staging is or where grain appears.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
