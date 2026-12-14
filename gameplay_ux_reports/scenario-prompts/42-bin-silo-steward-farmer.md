# Bin and silo stewardship - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/42-bin-silo-steward-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Storage desk is one of the strongest desks in the dashboard (structure cards, lot passports, a risk table, alerts and quick actions) and the sale and haul wizards already produce itemized estimate tickets, but there is no bin strip with per-bin actions, no Aerate panel with an estimate, no Prep drawer and no side-by-side outlet comparison.

## What the prompt asks for

- A Storage desk with a bin strip: each bin's lot, moisture, days held, risk badge and next enabling action.
- A lot passport: quantity, moisture, grade, days held, value, handling history and a one-sentence risk explanation.
- An Aerate panel: current and target moisture, fan hours needed (estimate), cost, expected value change and "this is an estimate until the night settles".
- A Prep drawer: empty-bin check, bait toggle, owner hours, cost and the prep quality that will apply.
- A Safety card: heating, mycotoxin suspicion and failed asset, each with its cause and enabling action - never a bare red badge.
- A Delivery wizard comparing outlets with base price, estimated discounts, freight and net, every line marked estimate or settled.
- Move, inspect and repair flows, with a single repair quote for a failed bin.
- Warnings for a wet lot's clock crossing a band, rising heating risk, a failed bin, mixed moistures and near-full capacity.
- Keyboard path, word-plus-icon risk badges, units, a table mode for the bin strip and reduced motion.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Bin strip with fill, moisture, days, risk, grade | partial | partial | no | Structure cards capped at six (`storage-desk.tsx:320-361`); a compact lot list renders inside `CropDesk` (`:1188-1215`) from `binStrip` (`crop-plan.ts:400-425`) |
| Lot passport with value and handling history | partial | partial | partial | `LotPassportPanel` (`storage-desk.tsx:82-141`) plus `storageLotPassport` (`lot-quality.ts:354-452`): moisture, grade, storability, loss, temp, RH, ventilation, held days, flags; no value or history |
| Days held and wet-holding clock | partial | partial | no | Risk table shows `elapsedHoldingDays` / `holdingWindowDays` and `wetHoldingHours` (`storage-desk.tsx:376-447`); no band names or countdown |
| Heating and mycotoxin suspicion | partial | partial | no | `siloHeatingRisk`, `mycotoxinRiskIndex`, `sampleGradeSuspected` on the lot (`protocol.ts:838-858`); badges and the risk table |
| Aerate with target, cost and estimate | no | partial | no | `manage_storage` action `aerate` (`storage.ts:2089-2106`, `:2380`); the Guided catalog has only `dry-grain` (`action-catalog.ts:582-589`) |
| Prep drawer | no | partial | no | `prepFreshDaysRemaining` is projected (`protocol.ts:834`) but never rendered; `prep_bin` / `bait` are `manage_storage` actions (`storage.ts:2380-2395`) |
| Safety card with cause and action | partial | partial | no | Badges (`storage-desk.tsx:349-358`) and a flat alert list (`:367-375`); `StorageAlertView.enablingTool` is never shown |
| Delivery and outlet comparison | partial | partial | no | `HaulSettleWizard` (`settlement-desk.tsx:307`) compares one elevator; `GrainSaleWizard` (`market-desk.tsx:672`) estimates the ticket; `ElevatorView` (`protocol.ts:738-746`) |
| Estimate versus settled markers | partial | partial | no | Sale ticket is labelled an estimate (`grain-sale-wizard.tsx:81-84`; `sale-estimate.ts:12`); no aeration estimate or settled comparison |
| Move and store grain | partial | partial | partial | `store-grain` action (`action-catalog.ts:503-509`); `manage_storage` `move` is Manual (`storage.ts:2395`) |
| Repair a failed bin with one quote | no | partial | no | Condition is shown; `repair_structure` (`machinery-repair.ts:500`) is only a specialist tool |
| Alerts with code and next action | partial | partial | no | `StorageAlertView` list (`storage-desk.tsx:367-375`); the enabling tool is not rendered |

Legend: yes = the requirement is fully available in that surface; partial = a named piece is available but the core of the requirement is missing; no = nothing in that surface supports it.

## Gaps

- The structure grid is capped at six with no "show all" (`storage-desk.tsx:320`), so on a large farm most bins are invisible, and clicking a structure does not filter lots or offer actions.
- There is no Aerate panel: fan hours, energy cost, expected moisture drop and expected value change are never computed or shown; `aerate` exists only inside the Manual `manage_storage` form.
- `prepFreshDaysRemaining` is on the wire but unused, and there is no Prep drawer to consume it or to show the bait toggle, owner hours and multiplier.
- The Safety card is missing: risks are badges and a table row, and `StorageAlertView.enablingTool` (`protocol.ts:860-865`) is dropped by the UI.
- The wet-holding clock has no band names or countdown on the tile; it appears only as a number pair in a secondary table.
- There is no repair quote or idempotent repair card for a failed bin.
- Outlet comparison is absent: `HaulSettleWizard` estimates one elevator, `GrainSaleWizard` estimates one channel, and `MarketDesk` lists prices separately.
- The passport omits value and handling history, so "holding value" cannot be reconciled against the settlement ticket.
- `StorageHints` guidance is a UI heuristic that classifies a lot by product-name tokens and unit (`lot-quality.ts:598-633`, `:660-885`); a misnamed product gets the wrong curing or drying advice.
- There is no table-mode toggle for the bin strip and no per-lot action in the risk table.

## Proposed UX

- **Bin strip**: horizontally scrollable tiles - name, fill bar, lot moisture, days held, risk badge (ok, watch, heating, failed) and a mini grade tag. Clicking a tile opens the passport; a table toggle shows the same fields.
- **Lot passport panel**: keep `LotPassportPanel`, add the one-sentence risk explanation at the top, the holding value with its basis and a link to the source record.
- **Aerate panel**: current moisture, target input, fan hours (estimate), energy cost, expected moisture drop and value change, with a footer: "Estimate until the night settles - the passport shows the settled result." Confirm runs the fan action.
- **Prep drawer**: empty-bin check (blocked with "move the lot first"), bait toggle, owner hours, cost and the resulting prep quality. The move action is one tap away when blocked.
- **Safety card**: one row per real risk - heating, mycotoxin suspicion, failed asset - with the cause, the enabling action and a link to the affected lot. No risk, no card.
- **Delivery wizard**: a lot picker and an outlet table with base, estimated discounts, freight and net, each row marked estimate or settled, plus a reconcile note when the ticket arrives.
- **Primary flow**: see a wet bin on the strip -> open the passport -> aerate with an estimate -> read the settled result -> prep an empty bin -> deliver with a net comparison -> read the ticket.

## Data and server needs

- `StorageDeskView` already carries most fields (`protocol.ts:867-873`). Add per-lot value, handling history and the risk explanation sentence if the engine keeps them.
- Expose aeration estimate inputs (fan hours, kWh, equilibrium moisture) as a bounded estimate object with an explicit `basis: 'estimate'` marker, plus the settled result after the night.
- Add prep cost and multiplier fields to the structure view and a repair quote to the failed-asset state.
- Extend the sales desk projection for outlet comparison (base, discounts, freight, net), or reuse the existing elevator fields in one table (`protocol.ts:738-746`).
- Keep the estimate-versus-settled distinction in `PreviewResult.details` so the ticket can tag every line.

## Accessibility

- Keyboard path: map -> Storage desk -> bin tile -> passport -> action -> dialog -> confirm; `useFocusTrap` covers dialogs and focus must return to the tile.
- Risk badges carry a word and an icon (thermometer, drop, wrench), never colour alone - the current badges already use text.
- Units everywhere with tabular figures: %, bu, $/bu, days, kWh.
- The bin strip table mode is an equal view for screen readers; the passport is a definition list.
- Reduced motion disables the fill-bar animation; settled numbers appear at once (`global.css:216-219`).
- 8th-grade copy with glossary entries for aerate, equilibrium moisture, dockage and mycotoxin.

## Player mental model and learnability

- **Prerequisites:** grain can spoil, moisture and heat drive spoilage, air movement dries and cools, and selling depends on quality.
- **Likely misconception:** grain in a bin is finished. The passport must show storage as active work - moisture changes, clocks advance, grade can fall.
- **First success:** aerating one lot and seeing moisture and value settle in the right direction.
- **Teaching order:** read the passport, aerate, prep, move, watch a clock, repair, sell.
- **Safe practice:** practice mode with one safe bin; aeration is reversible and a delivery can be previewed and cancelled before confirming.

## Usability risks

- **The aeration estimate is read as a promise** - prevention: label the target an estimate and show the night result separately; recovery: the passport history lists estimate versus settled.
- **A wet lot's clock is ignored until grade falls** - prevention: days-held and band names live on the tile, not only in the passport; recovery: the safety card names the lot and the action.
- **A failed bin is repaired twice** - prevention: the repair action is idempotent and the quote is shown against the asset state; recovery: the journal links the single repair receipt.
- **Trust risk: bin value is trusted while the ticket disagrees** - prevention: the passport value is labelled "holding value" and the ticket is the settlement; recovery: the delivery wizard reconciles both lines.

## Emotional experience and pacing

- **Before:** responsibility - the crop is in your hands now.
- **During:** watchful, patient work - checking, airing, waiting for the clock.
- **After:** relief when the bin is stable and the ticket matches expectations; a sting when a lot loses grade.
- **Peak and ending:** the peak is a bin that stays sound through a hot week; the ending is the last lot sold with a storage recap. Every risk has a visible cause and an action.

## Juice and feedback moments

- **Aeration settles** (level 2): the moisture dial moves to the settled value and the value line updates; reduced motion: final numbers with a brief highlight; sound: a low fan hum that fades, opt-in.
- **Bin prepped** (level 2): the prep chip turns to "ready" and the multiplier note appears; reduced motion: static chip; sound: none.
- **Risk clears** (level 2): the safety card steps from watch to ok with the reason; reduced motion: static card; sound: one soft tone, opt-in.
- **Delivery ticket settles** (level 3): base, discounts and net count down line by line; reduced motion: final ticket; sound: none.

## Open questions

- Should the wet-holding clock be a hard countdown or a risk gradient - does a countdown turn storage into a timer game?
- Is the bin strip the right place for grade, or should grade live only on the passport?
- How much of the drying-versus-aerating choice belongs to this persona before it becomes the dryer's job?
- Should the UI's product-class guidance defer entirely to an engine profile, and what does it show when the engine has none?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every bin shows moisture, days held and a named risk state, not just a colour.
- [ ] Aeration shows cost and expected change as an estimate before running, and the settled result after the night.
- [ ] Prep requires an empty bin and shows its cost and effect before posting.
- [ ] A failed bin shows the spoilage consequence and one repair quote.
- [ ] The delivery ticket itemizes grade, moisture, dockage and fees with estimate/settled markers.
- [ ] The safety card names the cause and the enabling action for every risk it shows.
- [ ] The bin strip has a table mode with the same fields for screen readers.
- [ ] Mixing lots with different moistures warns before the move confirms.

## Core dependencies (out of scope)

- Grain shrink, heating and spoilage math is engine authority; the UI displays it.
- Prep multipliers, aeration equilibrium, wet-holding clocks and failed-asset factors are engine models.
- Elevator grading, dockage and settlement are engine truth; the UI never recomputes them.
- Bin capacity and infrastructure condition are engine state.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-14-scenario-personas-enterprises.md`): unified sale-gate banner across livestock/milk/flower/grain; ~75 code sentences.
- **Still open:**
  - The structure grid is capped at six with no "show all" (`storage-desk.tsx:320`), so on a large farm most bins are invisible, and clicking a structure does not filter lots or offer actions.
  - There is no Aerate panel: fan hours, energy cost, expected moisture drop and expected value change are never computed or shown; `aerate` exists only inside the Manual `manage_storage` form.
  - `prepFreshDaysRemaining` is on the wire but unused, and there is no Prep drawer to consume it or to show the bait toggle, owner hours and multiplier.
  - The Safety card is missing: risks are badges and a table row, and `StorageAlertView.enablingTool` (`protocol.ts:860-865`) is dropped by the UI.
  - The wet-holding clock has no band names or countdown on the tile; it appears only as a number pair in a secondary table.
  - There is no repair quote or idempotent repair card for a failed bin.
  - Outlet comparison is absent: `HaulSettleWizard` estimates one elevator, `GrainSaleWizard` estimates one channel, and `MarketDesk` lists prices separately.
  - The passport omits value and handling history, so "holding value" cannot be reconciled against the settlement ticket.
  - `StorageHints` guidance is a UI heuristic that classifies a lot by product-name tokens and unit (`lot-quality.ts:598-633`, `:660-885`); a misnamed product gets the wrong curing or drying advice.
  - There is no table-mode toggle for the bin strip and no per-lot action in the risk table.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
