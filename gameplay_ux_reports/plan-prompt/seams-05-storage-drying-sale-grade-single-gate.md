# Storage, drying and sale-grade chain - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/seams-05-storage-drying-sale-grade-single-gate.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the Storage desk already carries bin and lot passports, moisture, temperature, grade, heating and sample-grade flags and a shared sale gate, and the sale wizard shows a line-item estimate before dispatch; but drying is a one-click generic action with no lot, target or preview, the pre-sale gate never reads the heating quarantine or a lien, and the persisted settlement receipt is a single net figure.

## What the prompt asks for

- Make the postharvest chain legible: harvest moisture → bin → aeration/drying → persisted grade → every sale outlet.
- Show one truth per lot: moisture, temperature, grade and estimated value from the lot, not a buyer's optimistic label.
- Teach bin mixing honestly: adding a wet lot to a dry bin spreads moisture, and the preview shows the blend before committing.
- Charge drying fuel and time once, with a bounded moisture reduction and a clear cost preview.
- Gate a heating or unsafe lot at every outlet - spot, elevator, contract - with the same message and the same fix.
- Reconcile the lot with NAV once, through decay and drying costs.
- Guided Farm surfaces (Storage card with fill and risk, harvest hand-off card, dry suggestion, heating sale warning), Manual storage hub and outlet screens with a shared grade badge, and an AI trace that reads moisture, dries, pays fuel and sells at the persisted grade or is refused at a second outlet for the same reason.
- Deal-before-commit previews and in-dialog receipts for the drying run and the sale.
- Failure copy for a heating lot, a full bin, no fuel, an unreachable target, a unit mismatch, and a stale grade label.
- Accessibility: number-plus-word values, grade as text plus icon plus colour, captioned ticket tables, temperature text summaries, focus-trapping dialogs, reduced motion, 360 px stacking and axe-clean surfaces.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Storage hub with fill, moisture, grade and risk | partial | yes | partial | Risk chips (`storage-desk.tsx:87-160`), structures and lots (`:640-880`), risk table (`:814-880`) |
| Lot detail with temperature history and decay | partial | partial | no | Passport rows (`storage-desk.tsx:169-236`) and hints (`:241-365`); a single temperature reading, no history |
| Drying with target moisture and bounded reduction | no | partial | partial | Catalog action has fixed args only (`action-catalog.ts:829-836`); tool reads `lotId` and `targetMoisturePct` (`storage.ts:1213-1214,1245-1255`) |
| Drying cost preview and once-only charge | no | no | no | Engine plans fuel, hours and heat damage (`storage.ts:1245-1275`) and records a batch id (`:1110-1133`); no preview surface |
| Bin mixing preview | no | no | no | `binMixingDockagePct` appears only after the fact in the sale estimate (`sale-estimate.ts:126-133`) |
| One shared grade badge across outlets | partial | partial | no | One sale wizard for all channels (`grain-sale-wizard.tsx:120-170`), but grade lives in the ticket subtitle, not a badge |
| Heating lot gated at every outlet | no | no | no | Heating is a storage flag (`storage-desk.tsx:106-110,749-751`); `grainSaleGate` has no heating row (`sale-estimate.ts:188-290`); `SaleableLotView` has no heating field (`protocol.ts:1093-1125`) |
| Settlement ticket itemises the net | partial | partial | no | Estimate rows and ladder (`grain-sale-wizard.tsx:120-160`); the persisted receipt shows net only (`market-depth.tsx:548-625`) |
| NAV reconciliation | no | partial | no | Generic NAV buckets (`finance-desk.tsx:1436-1470`); no stored-lot or drying-cost row |

Legend: yes = the mode exposes the task end to end; partial = data or a generic form exists but the decision-critical piece is missing; no = absent from that mode.

## Gaps

- **Drying is a blind button.** The `dry-grain` entry fixes `action: dry_batch` and exposes no lot, target, hours or bin (`action-catalog.ts:829-836`), while `dryBatch` reads `lotId`, `targetMoisturePct`, `availableHours` and `structureId` (`storage.ts:1213-1214,1250-1265`) - so the whole decision hides in the JSON/all-tools form.
- **No drying preview or receipt.** Fuel litres, dryer hours, heat-damage share and the ledger charge are computed (`storage.ts:1245-1275`) but never shown before the pass; the batch id is persisted (`storage.ts:1110-1133`) with no surface.
- **The heating gate is not on the sale path.** The storage desk knows `siloHeatingRisk` (`storage-desk.tsx:106-110,817`), but the saleable-lot projection has no heating field (`protocol.ts:1093-1125`) and `grainSaleGate` checks only contract, PHI, traceability, moisture, sample grade and buyer test (`sale-estimate.ts:188-290`). A player can walk from an amber bin to the sale screen with no warning.
- **No mixing preview.** A wet lot moved into a dry bin only shows up later as `bin mixing` dockage in the sale estimate (`sale-estimate.ts:126-133`).
- **No drying-versus-selling comparison.** The wizard prints the estimate and "final grade, dockage and fees settle on the elevator ticket" (`grain-sale-wizard.tsx:150-155`) but not "if you dried first, estimated net $X".
- **The grade badge is not one object.** Grade is a ticket subtitle field, so spot, elevator and contract paths cannot be compared side by side.
- **The persisted receipt is thin.** `SettlementReceiptBoard` lists ticket, lot, day and net with a copy button (`market-depth.tsx:548-625`); no moisture dockage or grade discount is persisted per line.
- **NAV is not reconciled in the storage desk.** Lot value and drying cost live in the finance NAV buckets, not beside the bins (`finance-desk.tsx:1436-1470`).

## Proposed UX

- **Storage hub header:** total stored value, average moisture, heating count and a `Dry` suggestion when any lot is above its safe moisture; bins as cards with fill %, crop, moisture, temperature trend, grade chip and risk chip.
- **Lot detail:** crop and bin name, quantity, moisture, test weight, grade, days stored, a small temperature sparkline with a text summary, and "what decay is doing each night".
- **Drying dialog:** lot picker, current → target moisture (bounded between the achievable one-pass minimum and the current value, defaulted to safe storage), live fuel, hours, cost and projected grade, plus the one-pass limit sentence; confirm returns an in-dialog receipt with moisture delta, fuel, cost and ledger line.
- **Mixing preview:** when a lot moves into an occupied bin, show resident lots, the incoming lot, weighted resulting moisture and the value effect before commit.
- **Shared grade badge** on every outlet screen: `Grade 2 · 18.2% moisture · source: stored lot`, with a tooltip and an accessible name matching the text.
- **Sale screen:** persisted grade, dockage, discount and net estimate; a `Dry first` comparison; a heating block card with `Aerate` and `Dry` actions; and a `Not for sale` reason when any gate is blocked.
- **Settlement receipt:** itemised gross, moisture dockage, grade discount, handling, freight and net, with each line's basis.

## Data and server needs

- Add `lotId` and `targetMoisturePct` (plus optional `availableHours` and `structureId`) to the `dry-grain` catalog entry and render them from `storage.ts:1213-1265`.
- Return a drying preview from the tool (fuel, hours, cost, moisture after, projected grade, one-pass max) and a receipt (batch id, delta, ledger line).
- Add `siloHeatingRisk`, `holdingTempC`, `sampleGradeSuspected` and `pledged` to `SaleableLotView` (`protocol.ts:1093-1125`) and a heating row plus a lien row to `grainSaleGate` (`sale-estimate.ts:188-290`).
- Persist settlement lines (moisture dockage, grade discount, handling, freight) on the receipt so the board can itemise, not just total (`market-depth.tsx:548-625`).
- Publish a mixed-moisture preview from the move path before commit.
- Add a storage/NAV reconciliation row to the finance breakdown.

## Accessibility

- Moisture, temperature and grade pair numbers with words: "18.2%, too wet", "24 °C, warming".
- Grade badges are text plus icon plus colour, and the accessible name matches ("Grade 2, 18.2% moisture").
- The temperature chart has a text summary ("rose 3 °C over 5 days").
- Tickets are captioned tables with bold tabular totals.
- Keyboard: Tab reaches the bin grid, the lot table and the ticket in order; Escape closes the drying dialog with a discard guard and returns focus to the lot card.
- At 360 px the ticket columns stack without horizontal overflow and every control is a 44 px target; the storage hub and sale screen are axe-clean.

## Player mental model and learnability

- **Prerequisites:** the student knows a harvested lot has moisture and a grade and that buyers discount both.
- **Likely misconception:** a buyer's optimistic label can improve the lot. The bin is the truth, so the shared badge must say `source: stored lot`.
- **First success:** dry one wet lot, watch the grade badge improve, and sell it at the same badge on two different outlets.
- **Teaching order:** moisture, bin risk, drying, the grade badge, then outlet consistency.
- **Safe practice:** the drying dialog previews fuel, time, cost and the bounded reduction before anything is charged.

## Usability risks

- **Selling a heating lot at another outlet after a refusal** - prevention: every outlet shows the same message and the same fix; recovery: aerate or dry from the block itself.
- **Mixing a wet lot into a dry bin blind** - prevention: the weighted moisture preview before commit; recovery: cancel and keep both lots untouched.
- **Expecting one drying pass to hit any target** - prevention: the bounded-reduction note with the second-pass cost; recovery: choose an achievable target or dry twice.
- **Trusting an outlet's optimistic price** - prevention: the shared persisted-grade badge and ticket; recovery: a visible bug card if two outlets disagree.
- **A missing temperature reading read as safe** - prevention: `no reading` shown as unknown, not a cool 0°; recovery: aeration is suggested until a reading exists.
- **A drying estimate shown as the settled cost** - prevention: the preview labels fuel and cost `(estimate)`; recovery: the receipt shows the settled charge and any difference.

## Emotional experience and pacing

- **Before:** urgency after a wet harvest.
- **During:** careful management with mild tension while watching bin temperature.
- **After:** relief at a good grade; honesty, not shame, at a discount.
- **Peak and ending:** the improved-grade ticket is the peak; the NAV reconciliation is the ending. Remove the feeling of being cheated by one outlet.

## Juice and feedback moments

- **Drying run** (level 2): the moisture gauge falls to target and the fuel cost posts; reduced motion: instant values; sound: dryer hum, opt-in.
- **Grade badge update** (level 2): the badge flips once and everywhere at the same time; reduced motion: instant text change; sound: none.
- **Heating alert** (level 1): the bin card turns amber with the quarantine sentence; reduced motion: same; sound: none.
- **Settlement** (level 3): the ticket lines itemise down to the net; reduced motion: final values; sound: cash, opt-in.

## Open questions

- Is one shared grade badge enough to convince a student that outlets agree?
- How much decay per night is fair before storage feels punishing?
- Should mixing be a tutorial step, or discovered only when it goes wrong?

## Acceptance criteria

- [ ] A student can dry a wet lot and sell it at the improved grade without reading JSON or a tool name.
- [ ] Every sale outlet shows the same persisted grade and moisture.
- [ ] A heating lot is blocked at every outlet with the same reason and fix.
- [ ] Drying previews fuel, time and cost, and charges once.
- [ ] Mixing previews the blended moisture before committing.
- [ ] A sample or low-grade lot cannot be relabelled to a better price.
- [ ] The settlement ticket itemises how the net price was reached.
- [ ] Lot value, drying cost and NAV reconcile and survive the year boundary.
- [ ] No raw tool name, JSON or internal lot id appears on the storage, drying or sale surface; the lot is named by crop and bin.
- [ ] Target moisture is bounded, unit-labelled and defaulted, and the preview shows the one-pass limit before confirm.
- [ ] The same persisted grade and moisture appear on every outlet and in the ticket; any estimate is labelled.
- [ ] The drying and sale receipts stay on their dialog with the ledger line visible there.
- [ ] A test names the single-gate behaviour: a heating lot is refused at every outlet with the same message, and a second drying pass cannot double-charge.

## Core dependencies (out of scope)

- Moisture movement, drying limits, decay cadence, grade rules, discounts, bin capacity and NAV valuation are engine-owned; the UI reads and displays them.
- Harvest moisture comes from the harvest system; dryer fuel from inventory; buyer prices from the market.
- Warehouse receipts and lien state are shared with the lender system; the UI shows a blocked sale and its release path.
- The heating quarantine must be exposed on the saleable-lot projection and enforced in the outlet gate before the UI can promise one message everywhere.
