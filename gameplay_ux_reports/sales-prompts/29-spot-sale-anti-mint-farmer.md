# Spot sale integrity - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/29-spot-sale-anti-mint-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the guided sale is anti-mint by construction (no price control, a bounded quantity, the engine's net quote and an estimate ticket) and the action dialog ends on a receipt stage with a line-sum check, but the player never sees an authoritative day-stamped quote with staleness or refresh, friction is only known after settlement, and no view reconciles cash-in against inventory-out for one sale.

## What the prompt asks for

- A spot sale that is simple and trustworthy: choose a lot, see the live bid, see fees, sell.
- A quote breakdown: quantity × price, minus friction, equals net.
- A guarantee that the receipt matches the quote and that inventory leaving equals cash arriving.
- Any typed price rejected with a clear, friendly explanation - the market sets the price.
- The market rhythm taught: bids move on report days, and a stale bid should be refreshed.
- Guided Farm: a Spot sale card, the sale dialog, a receipt drawer and a "market open" strip.
- Manual: the spot sale form with read-only quote fields, the bid read panel and the ledger reconciliation view.
- AI cockpit: the model's quote reads and sell calls with engine quote, friction and posted cash side by side.
- Rejections and recovery: no such lot, incompatible unit, stale bid, ignored price, and a failed sale that never removes inventory.
- Accessibility: a lock icon paired with text, arrows and words for bid changes, tabular units, a copyable receipt, a static ticker table and reduced motion.

## Current UX support

Legend: **yes** = the mode shows or can do it today; **partial** = reachable but generic, incomplete or buried; **no** = absent. Modes: Guided Farm (`/game`, desks and wizards), Manual (`/play`, tool index and forms), AI cockpit (`/ai`, model transcript and decision trace).

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Spot sale form with no editable price | yes | yes | yes | `sell_spot` fields are crop, quantity, lot and advice signal only (`action-fields.ts:671-676`); a caller price is rejected with `CALLER_PRICING_IGNORED` (`markets-tool-sell-spot.ts:240-260`). |
| Live bid with unit and day stamp before selling | partial | partial | no | The price board prints price, unit and `day N` (`market-desk.tsx:854-879`); the sale wizard's lot rows show only `netQuoteCentsPerUnit` per unit (`grain-sale-wizard.tsx:191-201`). |
| Authoritative quote panel | no | partial | no | `get_spot_quote` is a read-only authoritative engine chain (`quotes.ts:108-165`) with no catalog entry or UI use; the wizard estimate is client-side (`sale-estimate.ts:35-143`). |
| Gross, friction and net in that order | partial | partial | partial | The wizard shows a receipt and price ladder (`grain-sale-wizard.tsx:119-151`); friction is applied at settlement (`markets-tool-sell-spot.ts:796-830`) and reported afterwards (`:950-970`). |
| Receipt matches the quote | partial | partial | partial | The action receipt lists money lines (`action-dialog.tsx:905-934`) and a line-sum check (`settlement-preview.ts:316-347`); the persisted receipt board stores posted net only (`market-depth.tsx:543-547`, `:548-618`). |
| Cash in equals inventory out for one sale | partial | partial | no | The Settlement desk reconciles ticket net against posted amount for a selected record (`settlement-desk.tsx:550-601`, `ticket-reconcile.ts:40-73`); no per-sale cash-before/after and inventory-before/after view exists. |
| Stale bid flagged and refreshable | no | no | no | No staleness state in the wizard or the board, and no refresh verb on `get_spot_quote`. |
| Incompatible unit redirected, never mispriced | yes | yes | yes | The sale family is named from unit and crop (`grain-sale-wizard.tsx:20-36`) and the engine refuses a bushel-only path with plain copy (`language.ts:301`, `market-sale-redirect.ts:50`). |
| Failed sale leaves the lot intact with a reason | yes | yes | partial | Unit, caller-price, unknown-lot and hold refusals return before any posting (`markets-tool-sell-spot.ts:137-150`, `:240-260`, `:397-435`); the dialog renders a generic outcome banner rather than the named rejection fields (`action-dialog.tsx:512-537`). |
| "Engine-priced" fairness cue | no | no | no | No seal or lock text on any quote; only the channel-step sentence "A price field you type is ignored" (`grain-sale-wizard.tsx:241-244`). |
| Report-day rhythm taught in the flow | partial | no | no | The Market desk lists market events and a futures curve (`market-desk.tsx:1021-1027`); nothing explains report days inside the sale flow. |
| Quantity bounded to the lot, whole units, unit chip | partial | partial | partial | The wizard validates 0 < quantity <= lot.quantity and shows the remainder (`grain-sale-wizard.tsx:68-81`, `:207-232`); the input uses `step="any"` (`:216`), so fractional units are allowed. |
| In-dialog receipt with "Sell another lot" | partial | partial | partial | The action dialog ends on a receipt with "Do another" (`action-dialog.tsx:974-978`); the guided sale wizard closes on confirm instead of showing the receipt (`grain-sale-wizard.tsx:83-97`). |
| Copyable receipt | yes | yes | no | The settlement receipt board has a "Copy receipt" button and a one-line receipt text (`market-depth.tsx:531-541`, `:589-601`). |
| Empty state | yes | n/a | n/a | "No saleable lots in storage." (`grain-sale-wizard.tsx:174-177`); the lots table repeats it (`market-depth.tsx:78-80`). |
| Keyboard, 360 px and axe | partial | partial | no | The board and lot rows are buttons with `aria-pressed` (`grain-sale-wizard.tsx:180-202`); no 360 px test and no axe test in `src/_astro/tests`.

## Gaps

- The sale dialog has no authoritative quote. It estimates from the lot row (`sale-estimate.ts:35-143`) while the exact pre-sale pricing chain exists in an unsurfaced tool (`quotes.ts:108-165`); the two can differ and only "final comes from the engine" hints at it (`grain-sale-wizard.tsx:152-155`).
- Friction is invisible before commitment. It is computed and posted at settlement (`markets-tool-sell-spot.ts:796-830`) and returned in the result (`:950-970`), but the preview's rows never include it.
- There is no stale state and no refresh. The bid may be from an earlier day and is still presented as the price; the board's day stamp (`market-desk.tsx:875-879`) does not travel into the dialog.
- The "no price field" lesson is under-told: one sentence (`grain-sale-wizard.tsx:241-244`), no lock icon, no seal and no visible rejection example.
- The receipt and the ledger are disconnected. The receipt board shows posted net (`market-depth.tsx:548-618`), the Settlement desk reconciles records (`settlement-desk.tsx:550-601`), but no screen shows cash before/after and inventory before/after for one sale.
- The engine returns rich rejection data (`rejectionCode`, `ignoredArgs`, reason), but the dialog renders a generic outcome (`action-dialog.tsx:512-537`), so "the price is set by the buyer" is not read back.
- The spot board's Sell button jumps straight into the form without a quote panel (`market-desk.tsx:885-894`).
- Bid changes are colour plus sign only (`market-desk.tsx:271-281`); there is no arrow or word, and no market-open strip.

## Proposed UX

- **Spot board row**: crop, grade, bid with unit, day stamp, a change arrow with the word up/down/flat, and a Sell button. A stale row is dimmed with "Bid from day 96 - refresh before selling" and a Refresh verb.
- **Sale dialog**: a lot picker with grade, quantity and unit; a whole-unit quantity stepper with a unit chip; a read-only quote panel with a lock icon and the text "Price set by the market"; rows for gross, friction and net; the buyer and its standing multiplier; then the channel choice.
- **Receipt drawer** after posting: gross, friction and net in large type, lot and quantity, the ticket id, the engine-priced seal, and a "Ledger view" toggle showing cash before/after and inventory before/after with the matching deltas highlighted.
- **Rejection surface**: the engine fields rendered as a sentence ("You typed a price; the elevator quote of $4.12/bu was used instead") plus the next valid action.
- **Market-open strip**: a weather-style line with the report day, the last bid update and "bids move on report days".
- Primary flow: read the bid with its day → pick a lot and quantity → read the locked quote → sell → reconcile the receipt against the ledger.

## Data and server needs

- Surface `get_spot_quote` as a read-only action and project its result into the sale dialog (`quotes.ts:108-165`): market base, grade-adjusted price, buyer, source and refusal fields.
- A quote day and stale rule on the lot row and board; `marketPrices` already carries `day` (`market-desk.tsx:875-879`), but staleness needs a server rule.
- Friction components in the sale preview payload, not only after settlement (`markets-tool-sell-spot.ts:796-830`).
- A per-sale ledger line (cash before/after, inventory before/after) derived from the settlement receipt (`protocol.ts:1349-1367` has posted net only).
- Typed rejection fields in the outcome (`rejectionCode`, `ignoredArgs`, `enablingTool`, ranked destinations) instead of free-form data.
- A refresh verb if the server can re-read a bid, and report-day timing published as market state the UI can explain.

## Accessibility

- The lock icon is always paired with the text "Price set by the market"; the seal never relies on an icon alone.
- Bid changes use an arrow, a sign and a word, not colour alone.
- All numbers are tabular with units; the receipt can be copied as text.
- The ticker has a static table alternative and reduced motion disables ticker and count-up animation.
- Keyboard path: Market > spot row > lot > quantity > Sell; Escape closes the dialog with a discard guard and returns focus to the spot row.
- The ledger view is a real table with a caption and a text summary of the deltas.

## Player mental model and learnability

- **Prerequisites:** the player has a grain lot in Holdings and knows the Market is where sales happen.
- **Likely misconception:** you bargain at the elevator. The price is set by the market, and the absent price field is the lesson, not an oversight.
- **First success:** read the bid with its day stamp, sell a lot, and reconcile the receipt net against cash up and inventory down.
- **Teaching order:** read the bid, choose a lot and quantity, the locked quote, fees and net, receipt and ledger, stale-bid refresh, report-day rhythm.
- **Safe practice:** one buyer and one crop in the first week; a failed sale never removes inventory, so retries are free.

## Usability risks

- **Looking for a price field and assuming a bug** - prevention: the lock icon with text; recovery: the fairness tooltip explains engine pricing.
- **Selling on a stale bid** - prevention: a day stamp and a dimmed stale card, with confirm disabled until refreshed; recovery: Refresh shows the new bid before confirm.
- **Misreading net as gross** - prevention: the preview shows gross, friction and net in that order; recovery: the receipt repeats the net and the ledger reconciles it.
- **Selling a lot in the wrong unit** - prevention: the unit repeats on the lot and in the dialog; recovery: an incompatible unit is redirected to a valid channel, never silently mispriced.
- **A missing net read as zero** - prevention: if the fee line cannot be computed the net shows "pending", never $0; recovery: the sale is blocked until the quote is complete.
- **Estimate dressed as settled** - prevention: the pre-sale net is marked "(quoted)" and only the receipt shows the settled net the ledger reconciles.

## Emotional experience and pacing

- **Before:** trust and a hint of scepticism - "is this bid real?"
- **During:** quick, frictionless selling with nothing to fiddle with.
- **After:** vindication when the receipt matches - the anti-mint promise is felt.
- **Peak and ending:** the receipt reveal is the peak; the ledger view matching cash and inventory is the ending. The engine-priced seal answers the suspicion.

## Juice and feedback moments

- **Bid tick** (level 1): the bid row updates with an arrow and a word; reduced motion: static value; sound: none.
- **Receipt reveal** (level 3): gross, friction and net reveal in order and the net counts; reduced motion: full receipt; sound: an opt-in cash-register chime.
- **Ledger reconcile** (level 2): the cash delta and inventory delta highlight and match; reduced motion: highlighted rows; sound: none.
- **Ignored price override** (level 1): the response names the ignored field and shows the engine price; reduced motion: same; sound: none.

## Open questions

- Does removing the price field teach "market-set price" better than a disabled field with an explanation?
- Do students check the ledger after a sale, or does that need a nudge?
- Is the day stamp enough to signal staleness, or does it need a stronger cue?

## Acceptance criteria

- [ ] The spot sale form has no editable price field.
- [ ] The bid, its day stamp and the unit are visible before the player sells.
- [ ] The preview shows gross, friction and net, and the receipt shows the same net.
- [ ] Cash increases by exactly the receipt net and inventory decreases by exactly the quantity sold, shown in one ledger view.
- [ ] A stale bid is flagged, blocks confirm and can be refreshed.
- [ ] A lot in an incompatible unit is redirected to a valid channel, never silently mispriced.
- [ ] A failed sale leaves the lot intact with the engine's named reason.
- [ ] No raw lot id, tool name or JSON appears in the sale dialog; the lot picker shows grade, quantity and unit.
- [ ] Quantity is bounded to the lot in whole units with a unit chip, and the price has no editable control at all.
- [ ] The pre-sale net is marked "(quoted)" and the receipt shows the settled net.
- [ ] The sale ends on an in-dialog receipt with a "Sell another lot" action.
- [ ] A test names the anti-mint invariant: cash in equals receipt net and inventory out equals quantity sold.
- [ ] The dialog is axe-clean, has no horizontal overflow at 360 px, and the lock's accessible name matches its visible text.

## Core dependencies (out of scope)

- How bids are formed, report timing and price volatility are engine and market-system behaviour.
- Friction rates and fee schedules are calibrated finance values.
- Which buyers accept which units is catalog truth.
