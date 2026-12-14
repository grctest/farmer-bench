# Mineral mixes and species safety - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/input-11-mineral-mix-species-safety.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the herd now publishes a bounded copper projection and the herd page renders it as a read-only Mineral safety card (species badge, band, dose, threshold, margin, withdrawal days and end day, sale-gate code, attribution cap) on both the health and sell tabs, but the prompt's decision moments - a mineral shelf with species badges, a trough safety check, the copper warning, an explicit override, a recovery card and a sale-dialog block - are still absent, and the engine still accepts the cattle bag for sheep.

## What the prompt asks for

- Present the two minerals with species badges and copper content in plain language.
- Refuse the dangerous pairing by default: cattle mineral for sheep is a species mismatch, not a silent feed.
- If an override exists, make it explicit and show the copper toxicity risk and withdrawal consequence before confirmation.
- Make toxicity visible: copper level, herd health and a 28-day withdrawal countdown that blocks sales.
- Offer a clear recovery path - the sheep-correct mineral - without charging the toxicity twice.
- Guided Farm: `Minerals` card in the feed barn, species badge per product, `Copper warning` dialog at the trough, withdrawal badge on the sheep group, `Sale blocked` line in the sale dialog.
- Manual: `More tools` -> `Livestock` -> `Buy feed` / `Feed herd`, mineral selector with species scope, health panel with copper level and withdrawal.
- AI cockpit: a herd-health trace with the mineral chosen, the species check and the withdrawal it created.
- Warnings: `This is cattle mineral - not for sheep`, `Withdrawal active - sale blocked`, `Copper already high - do not feed more`.
- Refusals: mismatch, sale blocked with days and end date, no inventory, already toxic - none consume a lot or post a cost.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Two minerals with species badges and copper lines | no | partial | no | The two SKUs exist (`feed.json:68-95`) and copper content lives in `FEED_COMPOSITION_CATALOG` (`livestock-ration.ts:346-366`), but Shop rows show only name/category/id/price (`shop-dialog.tsx:522-537`); the only copper line is `Cattle mineral copper` on the herd card (`animals-desk.tsx:721-726`) |
| Refuse cattle mineral for sheep by default | no | no | no | `manage_livestock action=minerals` accepts both bags and books the dose (`registry-livestock-followups.ts:679-750`); `assessCopperPoisoning` poisons sheep (`livestock-nutrition.ts:568-645`); only the Inbox warns (`observe.ts:3286-3316`; `observe-alerts.ts:3167-3186`) |
| Explicit override with risk and withdrawal shown | partial | partial | no | `assess_copper_risk` is a read-only dry run (`w3-read-tools.ts:541-598`) exposed as the guided `Assess copper risk` action with product and quantity inputs (`action-catalog.ts:365-375`), but the minerals tool has no override flag and the dry run shows no withdrawal consequence |
| Copper level on the herd | partial | partial | no | Mineral safety card shows band, dose, threshold and margin (`animals-desk.tsx:672-737`); no gauge and no symptom text; Manual only gets raw JSON from `get_herd_status` / `assess_copper_risk` (`foundation.ts:137-142`) |
| 28-day withdrawal countdown with end date | partial | partial | no | Card shows `day(s) left` and `until Day N` from the sale gate (`animals-desk.tsx:777-796`; `observe-alerts.ts:4122-4131`); the generic clock list still shows ticks (`herd-plan.ts:404-455`) |
| Sale blocked with reason, days and end date | partial | partial | no | `SaleGateBanner` shows a `Treatment withdrawal` block with days (`animals-desk.tsx:317-370`) and sale actions are filtered out (`animals-desk.tsx:1989-1995`); the end date is only on the Mineral safety card, not in the banner |
| Recovery with sheep mineral, no second charge | no | no | no | Only a `Use instead: sheep-mineral` row appears (`animals-desk.tsx:727-737`); there is no recovery action, copy or no-second-charge statement |
| Copper warning dialog / trough check | no | no | no | No trough or warning component exists; the closest surface is the generic `Assess copper risk` form (`action-catalog.ts:365-375`), not a trough check |
| Toxicity alert naming the cause | partial | partial | no | `COPPER_RISK` Inbox alert names the sheep herd and the cattle bag (`observe.ts:3286-3316`); herd band and lot alerts (`observe-alerts.ts:3154-3186`) |
| AI herd-health trace: product, species check, withdrawal | no | no | no | The decision trace groups tool names by domain only, with no arguments or mineral summary (`decision-trace.ts:187-208`) |
| Crew and automation duty | partial | partial | no | Generic workforce chores; no mineral-specific duty or `Withdrawal ends in 3 days` alert |
| Mineral SKU provenance shown | partial | no | no | `lastProductId` is persisted (`herd-care-state.ts:72-74`; `livestock-nutrition.ts:259-265`) and drives the projection (`observe-alerts.ts:4014`), but no herd surface names the SKU last fed |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- No mineral shelf: the Shop lists the two mineral SKUs as generic feed rows with `Order`, no species badge, no copper line and no `Feed` verb (`shop-dialog.tsx:522-537`).
- No trough dialog and no safety block: the only pre-feed check is the separate generic `Assess copper risk` form (`action-catalog.ts:365-375`), which is not attached to a feed, shows no withdrawal consequence and is easy to skip.
- No guided mineral-feed action: the catalog has feed, water and treat (`action-catalog.ts:256-283`) but no `minerals`, which exists only in the agent action enum (`registry-livestock.ts:3560-3591`).
- No copper warning dialog, no override and no recovery card, so the prompt's peak moment and its ending have no surface at all.
- The engine still settles the mismatch as a poisoning with a `COPPER_TOXICITY` outcome rather than a refusal (`registry-livestock-followups.ts:743-753`; `livestock-nutrition.ts:801-923`); a UI that refused would disagree with the ledger.
- The sale banner and the herd tile show a withdrawal block with days but no end date (`animals-desk.tsx:317-370, 2261-2267`); the end day and year exist in the projection but are shown only on the Mineral safety card, and the parsed `untilYearIndex` is never rendered (`herd-plan.ts:1287, 1313`; `animals-desk.tsx:784-787`).
- The generic withdrawal clock walker now re-reads the nested copper block, so the health tab can list `Mineral Copper Withdrawal Until Day` as if it were a remaining-days clock (`herd-plan.ts:404-455`; `animals-desk.tsx:1726, 1746-1750, 1880-1884`).
- The herd-level copper alert hardcodes `mineral-mix` against the reserve (`observe-alerts.ts:3154-3156`) while the projection uses `lastProductId` (`observe-alerts.ts:4014`), so the Inbox and the card can disagree after a sheep-mineral dose.
- The `Cattle mineral copper` row is always published from the cattle constant even when the last SKU was copper-free sheep mineral (`observe-alerts.ts:4113`; `animals-desk.tsx:721-726`).
- `provisional: true` is published and declared but never parsed or labelled by the UI (`observe-alerts.ts:4120`; `protocol.ts:1860`; `herd-plan.ts:1224-1250`), and the displayed dose is reserve-derived (`inventoryKg`) rather than the quantity actually dosed (`observe-alerts.ts:4015, 4116`).
- No species scope is shown in the Shop or in the manual mineral selector, and the AI trace cannot show the product or the species check.

## Proposed UX

- **Feed barn > Minerals card**: two product cards - `Cattle mineral · for cattle · 160 mg Cu/kg · $2.00/kg` and `Sheep mineral · for sheep · copper-free · $2.40/kg` - each with a text species badge, a copper line and `Feed`.
- **Trough dialog**: group picker with species, product picker, amount in kg, and a read-only safety block - `Safe for sheep - copper-free product` or `Not for sheep - cattle mineral carries copper sheep cannot excrete` - plus the copper dose against the 50 mg/head threshold, the health effect and `Withdrawal 28 days if fed`.
- **Copper warning** (sheep group + cattle bag): a full-width panel, `Cattle mineral can poison sheep. Sheep need very little copper.`, with the dose, threshold, margin, 28-day withdrawal line and `Use sheep mineral` as the primary button; any override sits behind a secondary `I understand - feed anyway` that requires a reason.
- **Herd health card**: a copper gauge with the word band (`none · low · moderate · high · severe`), symptom sentence, `Cattle mineral copper` only when the last SKU was cattle mineral, and a `Provisional estimate` label on the dose.
- **Sale dialog and banner**: `Cannot sell for 18 more days - copper withdrawal, until Day 210 of Year 1`, with `Choose another group`; the same end date on the herd tile.
- **Recovery card**: `Feed sheep mineral to correct the deficiency` with the expected band change and `The existing withdrawal continues; no second toxicity charge`.
- **Inbox copper alert**: `Sheep H-2 may be given cattle mineral` with `Switch to sheep mineral` and `Assess the dose`.
- **Primary flow**: the sheep card shows a deficiency -> open Minerals -> choose a product -> safety block -> if the cattle bag, the warning with the safe primary action -> feed -> see the band, margin and withdrawal -> sell only after the countdown.

## Data and server needs

- The projection already carries species tolerance, dose, severity, margin, inventory, daily need, withdrawal days/end and sale gate (`observe-alerts.ts:4012-4137`; `observe.ts:1366-1398`; `protocol.ts:1844-1883`), and the UI parses it without recomputing (`herd-plan.ts:1258-1352`).
- Add product species scope and copper content to `context.products`, which is currently `readonly unknown[]` (`protocol.ts:2151`), so the shelf and trough can show badges and copper lines.
- Add a guided `minerals` action id with group/product/amount prefill, and a trough dry-run route backed by `assessCopperRisk` (`livestock-nutrition.ts:685-709`) rather than a second formula.
- Decide the engine rule: refuse the mismatch or accept an explicit override argument in the minerals followup (`registry-livestock-followups.ts:679-750`), so the dialog never promises a block the settlement does not enforce.
- Publish the withdrawal end date with the year in the sale gate banner (`observe-alerts.ts:4129-4130` already has it; `animals-desk.tsx:317-370` does not render it).
- Define recovery semantics in the engine (sheep mineral clears the deficiency while the copper treatment runs down) and expose the one-line result the recovery card can state.
- For the AI trace, expose the mineral arguments and a one-line summary - product, species check, withdrawal created (`decision-trace.ts:187-208`).
- Keep `lastProductId` as the single SKU provenance and use it in the Inbox alert as well as the projection (`observe-alerts.ts:3154-3156, 4014`).

## Accessibility

- Species is already a text badge (`Sheep`, `Copper-sensitive`), never colour alone (`animals-desk.tsx:756-767`); product cards must repeat that, not rely on a tint.
- Every copper number is unit-bearing (`mg/head`, `mg/kg`, `kg`) on the card (`animals-desk.tsx:687-726`); the gauge must keep the word band beside the value.
- The warning dialog must trap focus on the safe choice and return focus to the trough on close; no such dialog exists yet.
- The withdrawal end date should read `Day 210 of Year 1`; the card currently drops the year (`animals-desk.tsx:784-787`).
- `LineTable` inside `aria-label="Mineral safety"` gives the card a table structure (`animals-desk.tsx:752-754, 775`); the shelf needs the same headers and a caption.
- Reduced motion: the copper gauge should be static by default, matching the existing reduced-motion policy; all current copper feedback is already static text, so there is no motion-only meaning to lose.

## Player mental model and learnability

- **Prerequisites:** the student knows different species have different needs and that a sale needs healthy animals.
- **Likely misconception:** minerals are generic - a bucket is a bucket. The species badge and copper line must be on every product card, and the trough must check the group before feeding.
- **First success:** feed sheep mineral to a sheep group, see `Safe for sheep`, the dose and no withdrawal (`copperBand: 'none'`, open gate - verified by `copper-herd-projection.test.ts:140-151`).
- **Teaching order:** read the species badge -> feed the right mineral -> meet a copper warning -> handle a withdrawal before selling.
- **Safe practice:** the trough safety block is read-only until it shows `Safe for sheep` or `Not for sheep - copper`; the herd card is already safe to explore because it consumes nothing (`animals-desk.tsx:822-825`).

## Usability risks

- **Feeding cattle mineral to sheep** - prevention: none today; the engine accepts the dose and only the Inbox warns (`registry-livestock-followups.ts:679-750`; `observe.ts:3286-3316`); recovery: `Choose sheep mineral` does not exist and the card only suggests `Use instead: sheep-mineral` (`animals-desk.tsx:727-737`).
- **Trying to sell during withdrawal** - prevention: the banner shows days but not the end date (`animals-desk.tsx:317-370`); recovery: the Mineral safety card on the sell tab repeats days and end day (`animals-desk.tsx:777-796, 1923`), but the player must know to switch tabs.
- **Feeding more copper to an already toxic group** - prevention: the card shows a zero-or-negative margin in danger tone (`animals-desk.tsx:702-710`), yet the raw form still accepts another cattle dose; recovery: no recovery card exists.
- **Trust risk: alert and card disagree** - prevention: use one SKU authority (`lastProductId`) in both (`observe-alerts.ts:3154-3156, 4014`); recovery: label the reserve-derived dose as provisional (`protocol.ts:1860`; `herd-plan.ts:1224-1250`).

## Emotional experience and pacing

- **Before:** there is no near-miss moment - the wrong bucket can be fed without a stop.
- **During:** the read-only card offers a calm explanation after the fact, but no firm, explained stop at the trough.
- **After:** an honest consequence exists in the ledger and the withdrawal, with only a hint of a path back.
- **Peak and ending:** the copper warning is absent, so the peak is a table row; the sale unblocking at the end of the 28 days has no ceremony or end-date countdown in the sale flow. Remove the feeling that the game let the poisoning happen silently.

## Juice and feedback moments

- **Copper warning** (level 1): absent; when built, a full-width panel with the safe action first; reduced motion: same; sound: none.
- **Withdrawal countdown** (level 1): static days and an end day exist on the card, but no date in the banner and no copper cause on the tile; reduced motion: same; sound: none.
- **Recovery fed** (level 2): absent; the band should move toward normal while the existing withdrawal keeps running; reduced motion: instant value; sound: none.

## Open questions

- Should the override exist at all, and if it does, what evidence should it require - a reason, a vet check, or nothing?
- Is a 28-day withdrawal teachable in days, or does a calendar view make it stick?
- Does the copper gauge need symptom text, or is the word band plus the 50 mg/head threshold enough?
- Is a cattle-mineral bag ever useful on a mixed farm, or should the shelf hide it unless a cattle herd exists?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can explain why sheep cannot have cattle mineral.
- [ ] The species mismatch is refused or warned before any feed is consumed.
- [ ] Toxicity produces a visible health effect and a withdrawal that blocks sales.
- [ ] The withdrawal countdown is visible on both the herd and the sale dialog.
- [ ] The sheep mineral recovers the deficiency without a second toxicity charge.
- [ ] Rejections are specific and non-destructive.

## Core dependencies (out of scope)

- The copper composition, toxicity curve, 28-day withdrawal and sale gate are engine-owned (`livestock-nutrition.ts:73-111, 568-726, 801-923`; `livestock-sale-gate.ts:485-486`).
- Whether an override is allowed at all, and what it requires, is an engine rule; the UI must not invent a vet stamp the engine does not check (`registry-livestock-followups.ts:679-750`).
- Mineral SKU composition is catalog data (`feed.json:68-95`; `livestock-ration.ts:346-366`).
- Projecting the copper block is an observer concern, already done (`observe-alerts.ts:4012-4137`); the remaining work is presentation and interaction, not a new model.

## Progress (2026-12-13)

- **Ledger:** Partially supported · open (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-07-inputs-water-and-sensors.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: amendment profile drawer/picker, diesel depot, variety chooser, irrigation receipts, nutrient advice, water service in the wizard.
- **Still open** (this report's own Gaps):
  - No mineral shelf: the Shop lists the two mineral SKUs as generic feed rows with `Order`, no species badge, no copper line and no `Feed` verb (`shop-dialog.tsx:522-537`). - still open
  - No trough dialog and no safety block: the only pre-feed check is the separate generic `Assess copper risk` form (`action-catalog.ts:365-375`), which is not attached to a feed, shows no withdrawal consequence and is easy to skip. - still open
  - No guided mineral-feed action: the catalog has feed, water and treat (`action-catalog.ts:256-283`) but no `minerals`, which exists only in the agent action enum (`registry-livestock.ts:3560-3591`). - still open
  - No copper warning dialog, no override and no recovery card, so the prompt's peak moment and its ending have no surface at all. - still open
  - The engine still settles the mismatch as a poisoning with a `COPPER_TOXICITY` outcome rather than a refusal (`registry-livestock-followups.ts:743-753`; `livestock-nutrition.ts:801-923`); a UI that refused would disagree with the ledger. - still open
  - The sale banner and the herd tile show a withdrawal block with days but no end date (`animals-desk.tsx:317-370, 2261-2267`); the end day and year exist in the projection but are shown only on the Mineral safety card, and the parsed `untilYearIndex` is never rendered (`herd-plan.ts:1287, 1313`; `animals-desk.tsx:784-787`). - still open
  - The generic withdrawal clock walker now re-reads the nested copper block, so the health tab can list `Mineral Copper Withdrawal Until Day` as if it were a remaining-days clock (`herd-plan.ts:404-455`; `animals-desk.tsx:1726, 1746-1750, 1880-1884`). - still open
  - The herd-level copper alert hardcodes `mineral-mix` against the reserve (`observe-alerts.ts:3154-3156`) while the projection uses `lastProductId` (`observe-alerts.ts:4014`), so the Inbox and the card can disagree after a sheep-mineral dose. - still open
  - The `Cattle mineral copper` row is always published from the cattle constant even when the last SKU was copper-free sheep mineral (`observe-alerts.ts:4113`; `animals-desk.tsx:721-726`). - still open
  - `provisional: true` is published and declared but never parsed or labelled by the UI (`observe-alerts.ts:4120`; `protocol.ts:1860`; `herd-plan.ts:1224-1250`), and the displayed dose is reserve-derived (`inventoryKg`) rather than the quantity actually dosed (`observe-alerts.ts:4015, 4116`). - still open
  - No species scope is shown in the Shop or in the manual mineral selector, and the AI trace cannot show the product or the species check. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
