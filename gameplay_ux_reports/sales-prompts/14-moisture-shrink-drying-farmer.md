# Moisture, shrink and drying - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/14-moisture-shrink-drying-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - moisture shows on every lot with a gauge, a per-crop safe-storage hint and an engine drying estimate, but there is no dry-or-sell comparison, no dryer queue or batch progress, no spoilage clock with actions, and the shrink and drying lines only surface inside raw tool details.

## What the prompt asks for

- Moisture as an understood number: a gauge, a safe-storage band and a market band.
- Shrink taught as plain math: wet bushels become fewer dry bushels, and the ticket pays on dry bushels.
- The two real routes side by side: sell wet now versus dry and sell later, each with cost and risk.
- Honest dryer capacity and queue: a shared machine, and waiting has a spoilage cost.
- A transparent ticket: shrink weight and drying fees as separate lines.
- A warning before a wet lot becomes a hot, mouldy lot.
- A Moisture card on the lot and bin, the harvest banner reading, a "dry or sell?" suggestion and a Dryer workspace.
- A wet/dry comparison with every cost and the break-even moisture.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Moisture value on the lot | partial | partial | partial | `SaleableLots` moisture column (`components/game/market-depth.tsx:149`); passport `Moisture` row (`storage-desk.tsx:82-141`); moisture line in `lotQuality` (`game/lot-quality.ts:92-105`). |
| Gauge with numeric value | partial | no | no | `InspectionPanel` moisture gauge, display scale 0-25 (`market-depth.tsx:217-250`, `lot-quality.ts:272-281`, `game-ui.tsx:45-87`). |
| Safe-storage band | partial | no | no | Per-crop safe moisture and risk copy (`lot-quality.ts:648-706`); storage hints in the Storage desk (`storage-desk.tsx:152-250`). |
| Market/drying band | no | no | no | The elevator drying gate exists in the catalog (`elevator.ts:486-510`) but is never shown. |
| Shrink explained with a worked example | partial | no | no | Glossary definition only (`glossary.ts:112-118`); ticket explanation text (`settlement-preview.ts:328-331`); no example. |
| Dry-or-sell comparison | no | no | no | `StoreOrSellCard` is a futures-carry card, not quality/moisture based (`market-desk.tsx:337-432`). |
| Drying estimate with cost | partial | partial | no | `manage_storage` estimate returns cost, dried bu, shrink bu, points, hours, fuel (`storage.ts:2150-2320`); rendered only as grouped preview rows (`preview-ticket.tsx:44-53`). |
| Dryer capacity and queue | partial | partial | no | Dryer asset card with a note that batch queue is not persisted (`equipment-desk.tsx:1440-1488`); no queue ETA. |
| Dryer batch progress | no | no | no | `startDryingBatch`/`progressDryingBatch` exist (`engine/drying.ts:210-305`) but no batch is projected or shown. |
| Spoilage clock and actions | partial | no | no | `wetHoldingHours`/limit and mycotoxin index on the lot (`lot-quality.ts:149-171`); storage flags (`storage-desk.tsx:189-204`); no time-to-risk or two-action card. |
| Settlement ticket shrink and drying lines | partial | partial | no | `buildSettlementTicket` emits `moisture_shrink` and `drying_charge` (`elevator.ts:943-960`); settle details include `dryingFeeCents`, `shrinkQuantityBu` (`logistics.ts:2095-2106`). |
| One consistent moisture discount | no | no | no | Lot quote uses `moistureSettlementPreview` with the default gate (`observe-views.ts:895-901,932-933`) while settlement passes the crop's drying gate (`logistics.ts:1650-1675`); two numbers can differ. |

Legend: yes = a first-class path exists in that mode; partial = a generic form, preview or transcript covers part of it; no = nothing in that mode.

## Gaps

- No Moisture card: moisture is a table cell and a gauge inside a collapsed inspection panel (`market-depth.tsx:169-197,217-250`), not a card with a status sentence and bands.
- The storage band is a per-crop heuristic in the client (`lot-quality.ts:648-658`) while the elevator band is a catalog value that never reaches the UI; a student cannot see that "safe in the bin" and "accepted at the elevator" are different lines.
- Shrink is never taught: the only worked explanation is a one-line glossary entry (`glossary.ts:112-118`); `haulEstimate` prints quantity and net quote but no wet/dry split (`game/haul-plan.ts:35-74`).
- There is no harvest banner: harvest readiness is a text list inside the Crop desk (`crop-desk.tsx:771` from `crop-plan.ts:292-350`) that mentions moisture only as a sentence, not a live moisture read with a drying decision.
- There is no dry-or-sell comparison; the market desk's "Store or sell?" card reads futures carry and says "Implied from engine quotes, not a promise" (`market-desk.tsx:405-424`), which is the wrong decision for a wet lot.
- Dryer batches are not projected. The Equipment desk says so in copy: "Batch queue is not persisted yet, so only the asset is shown." (`equipment-desk.tsx:1484-1486`).
- Bin risk is a flag, not a clock: `wetHoldingHours / limit` is shown (`lot-quality.ts:157-171`) but there is no days-to-risk estimate and no paired `dry now` / `sell now` actions.
- Two moisture discounts can disagree: the lot quote is computed with the default 15.5% gate (`observe-views.ts:895-901,932-933`) and settlement with the crop's gate (`logistics.ts:1650-1675`); the honest UI cannot show both.
- The settlement ticket is derived from tool details in `ActionDialog` (`action-dialog.tsx:264-303`) and is not persisted anywhere the player can reopen it; the Market desk ticket board is unmounted (`market-depth.tsx:397-457`, `market-desk.tsx:705-710`).
- The dryer card shows fuel and throughput but not the queue cost or the spoilage cost of waiting, which is the actual decision (`equipment-desk.tsx:1440-1488`).

## Proposed UX

- **Moisture card** on the lot row and bin card: a horizontal gauge with the numeric value, two labelled markers (storage-safe band for this crop, elevator drying gate) and a status sentence ("22% · 7 points over the safe band for corn"). Under it, a one-line risk clock with a word ("mould risk rises in about 3 days at this temperature"), never a red flashing bar.
- **Dry-or-sell card** (opens from the card or a suggestion): two columns, `Sell wet` and `Dry, then sell`, each with gross, shrink bu, drying fee, fuel, queue cost, net; a break-even moisture line that says which side wins and why; both nets tagged `estimate`.
- **Dryer workspace**: batch cards with lot, start and target moisture, progress, fuel used, ETA and queue position; `Start`, `Pause`, `Refuel` controls and an operator slot. Until batches are projected, an honest empty state: "Drying runs through Manage storage. Batch progress is not tracked yet." with the estimate path available.
- **Wet-lot alert card** when the clock is close: risk in words, the two options side by side with cost, and a dismiss that keeps the badge on the bin.
- **Settlement ticket**: wet bushels, shrink bushels, dry bushels, price, drying fee, other deductions, net - each its own line; a `same moisture as preview` check row when the numbers agree, and a discrepancy notice when they do not.
- **Bin card** settling state after drying: the moisture number drops, the band marker moves, and the risk clock resets, with one quiet confirmation.
- **Empty state**: "The dryer is empty. Harvest a wet lot to start a batch."

Primary flow: wet harvest -> Moisture card (value, bands, risk) -> Dry-or-sell comparison -> choose `Dry` (estimate, then queue) or `Sell wet` (preview with shrink and drying) -> confirm -> batch progress or settlement ticket -> bin card settles.

## Data and server needs

- Project drying batches (`DRY-BATCH` rows, `engine/drying.ts:87-131,210-305`) into the Storage or Equipment desk: id, lot, start/target moisture, progress, fuel, ETA, queue position, operator.
- Add the per-crop safe-storage band and elevator drying gate to `SaleableLotView`/`StorageLotView` (`protocol.ts:644-676,840-860`) from the grain-handling profile, so the two bands are engine-sourced, not client heuristics.
- Add a `dryOrSellPreview` projection (or a dedicated Elysia preview route) built from `estimateDrying` (`drying.ts:455`) plus elevator shrink and fee, with a break-even moisture field.
- Reconcile the moisture discount: one projected `moistureDiscountCents` with the gate named, reused verbatim by `settle_elevator`; the settlement must not compute a second gate.
- Surface the wet-holding limit and a days-to-risk estimate (needs the engine's mould model - see core dependencies).
- Persist settlement ticket lines as records so the Market and Settlement desks can reopen them, not just the action dialog.
- Keep fuel, capacity and dryer economics server-side.

## Accessibility

- The gauge always shows its numeric value and a text status; the native `<progress>` already exposes `aria-valuetext` (`game-ui.tsx:77-85`).
- Shrink is explained with a worked example ("1,000 bu at 20% -> about 940 bu at 15%") in prose, not only a percentage.
- Bands are named in text beside the gauge, never colour-only; the storage band and the elevator band carry different words.
- Tables (dry-or-sell, ticket) have headers and a keyboard path; the comparison is readable at 200% zoom.
- Units are labelled (`%`, `bu`, `$/bu`, `°C`, `h`, `gal`) and the metric toggle, if present, applies to moisture display only where the setting exists.
- Reduced motion disables the gauge sweep and the batch fill; the numbers and the status sentence remain.

## Player mental model and learnability

- **Prerequisites:** the student has harvested a wet lot and knows moisture affects storage.
- **Likely misconception:** wet bushels sell as wet bushels at the same price - and that the two bands (safe storage, elevator acceptance) are one target. The ticket preview must show wet bushels, shrink bushels and dry bushels, and the gauge must label the storage and market bands separately in words.
- **First success:** read a 22% lot, compare drying against selling wet side by side, and pick a route with the net difference explained.
- **Teaching order:** moisture gauge -> storage band -> shrink -> the dry-or-sell comparison -> dryer queue and aeration. The queue is introduced only when a second lot needs the dryer.
- **Safe practice:** the comparison is a preview, a batch can be queued and watched, the wet-sale route is always available, and a `Practice, unranked` run lets the student watch grain spoil without a ranked loss.

## Usability risks

- **Reading the two bands as one target** - prevention: the storage band and the elevator gate are labelled separately in text with different markers; recovery: the comparison card explains the trade-off and the ticket shows which gate was used.
- **Selling wet without seeing the shrink** - prevention: the wet-sale preview itemizes shrink and drying deductions before confirmation; recovery: the ticket keeps the same moisture number and the same lines used in the preview.
- **Queueing behind a busy dryer unknowingly** - prevention: the dryer card shows queue position and ETA before starting; recovery: `sell wet` or `wait`, each with its cost shown, and the batch can be cancelled.
- **Trust risk - two conflicting moisture discounts** - prevention: one discount number with the gate named, used by both quote and ticket; recovery: a discrepancy is treated as a defect notice, never as a second line.

## Emotional experience and pacing

- **Before:** the wet-harvest scramble - pressure, a running combine, a full dryer.
- **During:** a clear cost comparison, not a panic; the gauge and the clock do the worrying so the player can think.
- **After:** relief that the grain is safe, or an honest loss if it spoiled, with the cause named.
- **Peak and ending:** the dry-or-sell decision is the peak; the bin card settling at a safe moisture (or the ticket settling the lot) is the ending. Remove the feeling of being ambushed by a deduction.

## Juice and feedback moments

- **Moisture gauge** (level 1): the needle and the numeric value move together between the labelled bands; reduced motion: number and status only; sound: none.
- **Dryer batch progress** (level 2): the batch card fills with fuel and ETA, and the queue position ticks down; reduced motion: static progress text; sound: dryer hum, opt-in.
- **Hot-bin warning** (level 2): the card warms to amber once with a clock and the two options; reduced motion: static clock; sound: none.
- **First safe-bin landing** (level 3 milestone): the moisture marker crosses into the safe band and the risk clock resets with one quiet stamp; reduced motion: final values; sound: none.

## Open questions

- Do students understand shrink before selling, or does the worked example need to be on the first ticket?
- Is waiting for the dryer usually right? The comparison says it depends - is that legible?
- How loud should the spoilage clock be before it becomes nagging?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The wet-versus-dry comparison shows every cost and the break-even moisture.
- [ ] The settlement ticket separates shrink bushels, drying fees and net.
- [ ] A wet lot shows a spoilage clock and a next action.
- [ ] The moisture number shown on the lot matches the one used in the sale preview.
- [ ] The same seed produces the same moisture, dryer capacity and settlement.

## Core dependencies (out of scope)

- The harvest-moisture and drydown model, and dryer capacity and fuel economics.
- Whether the published moisture-discount helper reaches a sale; if it has no live caller, the UI must not show it as an applied discount.
- Elevator shrink and drying fee calculation in settlement.
- Whether drying actually regrades the lot in the engine, and the mould-risk model behind any days-to-risk estimate.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: in-progress.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-13-sales-and-markets.md`.
- **Delivered since the report:** market board v2; typed engine-slice cards; contract book (contracts/receivables/negotiation); settlement receipts; buyer cards; sale-flow shell. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - No Moisture card: moisture is a table cell and a gauge inside a collapsed inspection panel (`market-depth.tsx:169-197,217-250`), not a card with a status sentence and bands.
  - The storage band is a per-crop heuristic in the client (`lot-quality.ts:648-658`) while the elevator band is a catalog value that never reaches the UI; a student cannot see that "safe in the bin" and "accepted at the elevator" are different lines.
  - Shrink is never taught: the only worked explanation is a one-line glossary entry (`glossary.ts:112-118`); `haulEstimate` prints quantity and net quote but no wet/dry split (`game/haul-plan.ts:35-74`).
  - There is no harvest banner: harvest readiness is a text list inside the Crop desk (`crop-desk.tsx:771` from `crop-plan.ts:292-350`) that mentions moisture only as a sentence, not a live moisture read with a drying decision.
  - There is no dry-or-sell comparison; the market desk's "Store or sell?" card reads futures carry and says "Implied from engine quotes, not a promise" (`market-desk.tsx:405-424`), which is the wrong decision for a wet lot.
  - Dryer batches are not projected. The Equipment desk says so in copy: "Batch queue is not persisted yet, so only the asset is shown." (`equipment-desk.tsx:1484-1486`).
  - Bin risk is a flag, not a clock: `wetHoldingHours / limit` is shown (`lot-quality.ts:157-171`) but there is no days-to-risk estimate and no paired `dry now` / `sell now` actions.
  - Two moisture discounts can disagree: the lot quote is computed with the default 15.5% gate (`observe-views.ts:895-901,932-933`) and settlement with the crop's gate (`logistics.ts:1650-1675`); the honest UI cannot show both.
  - The settlement ticket is derived from tool details in `ActionDialog` (`action-dialog.tsx:264-303`) and is not persisted anywhere the player can reopen it; the Market desk ticket board is unmounted (`market-depth.tsx:397-457`, `market-desk.tsx:705-710`).
  - The dryer card shows fuel and throughput but not the queue cost or the spoilage cost of waiting, which is the actual decision (`equipment-desk.tsx:1440-1488`).
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
