# Direct channels - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/38-direct-channel-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - direct channels with premiums, daily capacity, packing labour, certification gates and standing exist in the catalog and engine, and a read tool publishes all of it, but the dashboard reduces them to plain sale-channel buttons with no channel card, capacity meter, premium, standing or gate explanation.

## What the prompt asks for

- Direct channels that feel personal: named customers, standing and a premium that reflects reliability.
- Honestly capped daily sales with the remaining amount shown.
- Packing and delivery labour charged visibly against the premium.
- Channels gated behind certification with a clear reason and a path to unlock.
- Standing that rises and falls from real fulfilment and feeds tomorrow's premium.
- A channel board with a card per channel: premium range, standing badge, capacity meter, open/locked state.
- An order list, a packing panel with labour minutes and cost, and a receipt with gross, premium, labour, fees, net and standing change.
- A standing drawer with on-time, late and unfulfilled events.
- Warnings for remaining orders, late-delivery premium loss and missing certification.
- A visible feedback loop: `On-time delivery: standing +2 -> tomorrow's premium +0.4%`.
- An AI cockpit with channel comparison, capacity checks, standing changes and net per channel.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Channel board with cards and state | no | no | no | The guided wizard lists only sale actions as buttons (`grain-sale-wizard.tsx:11`, `35-38`); channel terms live in `markets.json` and `direct-channels.ts` with no card |
| Premium shown and standing-scaled | no | partial | no | `directPremiumPct` scales the headline by standing (`direct-channels.ts:92-98`); the wizard shows nothing, and the form shows only the action label |
| Daily capacity and remaining | no | partial | no | `directCapacityRemaining` (`direct-channels.ts:115-127`) and the `CAPACITY_EXCEEDED` refusal with `remaining` (`market-channels.ts:942-957`); `get_market_channels` publishes `soldToday` and `remainingCapacity` (`quotes.ts:318-353`) |
| Packing labour charged and visible | partial | partial | no | Labour is charged inside the sale from catalog minutes (`market-channels.ts:977-989`, `direct-channels.ts:129-145`); the result carries `labourCents` but no pre-commit estimate |
| Certification gate with reason and fix | partial | partial | no | `CERTIFICATION_REQUIRED` names the required certification (`market-channels.ts:557-577`); the Certification desk exists (`certification-desk.tsx`) but no channel card links to it |
| Standing per channel, visible | partial | partial | no | Standing is fetched at sale time (`market-channels.ts:958-959`) and changed by fulfilment (`direct-channels.ts:147-198`); the market desk lists counterparties with bands (`market-depth.tsx:271-282`) but not per channel |
| Order list and named customers | no | no | no | No order entity is projected; channels are catalog rows, customers are not modelled |
| Receipt with premium, labour, net, standing | partial | partial | no | The sale result returns `channelPremiumPct`, `grossChannelRevenueCents`, `labourCents`, `revenueCents`, `standing`, `nextStanding`, `remainingCapacity` (`market-channels.ts:1130-1165`); the UI shows an outcome banner and inbox details |
| Standing drawer with events | no | no | no | No component; standing history is not projected |
| Feedback loop to tomorrow's premium | no | no | no | The multiplier is computed on demand (`direct-channels.ts:92-98`); no estimate is shown |
| AI channel comparison and outcomes | no | no | partial | `AIScreen.tsx` logs and the decision trace list tool calls (`decision-trace-panel.tsx:107-158`); no channel comparison |

Legend: yes = the surface exists and is named; partial = the capability exists only through a generic tool form, a flat fact or inbox text; no = nothing in the dashboard.

## Gaps

- There is no channel card. The guided sale wizard treats `sell_spot`, `sell_direct` and `sell_product` as interchangeable buttons (`grain-sale-wizard.tsx:35-38`), so the CSA and the food hub look like the same verb with a different label.
- `channel_id` is effectively free text. `buildEntityOptions` only offers records from `TurnContext` (`entity-options.ts:34-115`), and catalog channels are not records, so a player must know an internal id to use `sell_direct`.
- The rich channel read model already exists in `get_market_channels` (`quotes.ts:277-365`) - premium, sold today, remaining capacity, unit, gate satisfaction, counter key - and is never rendered as a board.
- Labour is deducted inside the sale with no pre-commit estimate; the wizard preview estimates from `estimateSale` only (`sale-estimate.ts:13-43`), which knows nothing about channel labour or premium.
- The certification gate appears only as a refusal code after the fact, with no locked card and no link to the Certification desk.
- Standing changes are posted but not shown per channel, and no history of on-time, late or unfulfilled events is kept.
- Tomorrow's premium is never estimated from today's standing, so the feedback loop the prompt wants is invisible.
- The capacity counter is per channel, crop and unit (`direct-channels.ts:21-26`), but the UI never shows the unit it is counting in.
- The AI cockpit does not compare channels or report the standing outcome.

## Proposed UX

- **Channel board (Market > Direct channels).** A card per channel with an illustration, `premium 22% at standing 80`, a standing badge (`good 80`), a capacity meter `420 / 600 bu left today`, and open or locked state. Locked cards show `Needs Local CSA certification` with a `See requirements` link to the Certification desk.
- **Order list (later scope).** Today's orders with customer name, items, due time in words (`due in 2 h`) and status; until orders are modelled, the board shows the channel's daily demand as a simple queue count.
- **Packing panel.** Items, labour minutes, cost and `Package and sell`. It is the pre-commit step: `Premium +$0.44/bu, labour -$0.09/bu, net +$0.35/bu` before confirm.
- **Sale receipt.** Gross, channel premium, labour, fees, net and standing change, with `On-time delivery: standing +2 -> tomorrow's premium +0.4%`.
- **Standing drawer.** A history table of on-time, late and unfulfilled deliveries with day and effect.
- **Primary flow:** channel board -> choose channel -> capacity check -> pack -> deliver -> receipt -> standing drawer.

## Data and server needs

- Project direct channels into `TurnContext` from the same source as `get_market_channels` (`quotes.ts:304-358`): id, name, type, premiumPct, standing, effectivePremiumPct, capacity, soldToday, remainingCapacity, saleUnit, certification gate and `enablingTool`.
- Add channel entity options so `channel_id` is a picker, not free text (`entity-options.ts:34-115`).
- Add a pre-commit quote: premium at current standing, labour estimate, net and remaining capacity after the sale.
- Project standing history events and the next-premium estimate from `directStandingDelta` and `deliveryWindowStandingDelta` (`direct-channels.ts:147-205`).
- Surface the fulfilment outcome (`fulfilled`, `deliveredOnTime`) from `directDeliveryOutcome` (`direct-channels.ts:167-198`) in the receipt.
- Return the receipt into `InboxEntryView.details` with stable keys for premium, labour, fees and standing.
- Redaction: keep labour rates and premium calibration in the catalog; publish the applied values.

## Accessibility

- Standing badges use text and icons; capacity meters show numbers with units beside the bar.
- Premiums show percentage and money with the base price, so a student can check the arithmetic.
- Order times appear in words and as clock values; the standing drawer is a table with headers.
- Keyboard path: Market > Direct > channel > Sell/Pack > confirm, with the locked card's requirements link focusable.
- Reduced motion disables the stall animation and the capacity-meter fill; numbers update instantly.
- Mode labels stay visible: `Guided Farm` on the board, `Manual` + `Human` on the form, `AI` on the cockpit comparison.

## Player mental model and learnability

- **Prerequisites:** the student has a saleable lot and knows the Market lists buyers.
- **Likely misconception:** a direct channel is just a higher spot price. Capacity is limited, labour is charged and standing decides tomorrow's premium.
- **First success:** sell one farm-stand order within capacity, pack it, deliver on time and see the standing bump on the receipt.
- **Teaching order:** channel card -> capacity -> packing labour -> on-time delivery -> standing and tomorrow's premium -> certification gates.
- **Safe practice:** the farm stand opens first with a small capacity and one simple order; an over-capacity sale is refused with the remaining amount shown, and the board previews every channel without selling.

## Usability risks

- **Selling above the daily capacity** - prevention: the capacity meter shows remaining units in the channel's unit; recovery: the refusal shows the remaining amount and suggests another channel or tomorrow.
- **Ignoring packing labour in the premium** - prevention: the labour estimate is in the pre-commit preview; recovery: the receipt itemizes premium minus labour.
- **Missing an order and losing standing** - prevention: due times are in words and the card shows standing; recovery: the order is marked unfulfilled with a recovery tip and the standing drawer shows the cause.
- **Entering a channel without certification** - prevention: the locked card lists the requirement and links to the Certification desk; recovery: the refusal names the certification and the enabling tool.
- **Trust risk: reading the headline premium as what you get** - prevention: the card shows `at standing N` beside the headline and the receipt shows the applied premium; recovery: the standing drawer explains the difference.

## Emotional experience and pacing

- **Before:** neighborly pride - this is selling to people who know you.
- **During:** a busy packing rhythm with mild time pressure.
- **After:** satisfaction when customers return and the premium rises; a fair sting after a missed order.
- **Peak and ending:** delivering a big order on time is the peak; the standing drawer is the ending. Remove abstraction: customers have names.

## Juice and feedback moments

- **Order packed** (level 2): items check off and the box closes as labour minutes book; reduced motion: checklist only; sound: a box tap, opt-in.
- **On-time delivery** (level 3, earned): standing rises and tomorrow's premium ticks up on the receipt; reduced motion: number change; sound: none.
- **Capacity meter** (level 1): the meter drains with each sale and the remaining number updates; reduced motion: numeric update; sound: none.
- **Locked channel** (level 1): the card shows the gate with a requirements link; reduced motion: same; sound: none.

## Open questions

- Do named customers make standing feel personal enough to change behavior?
- Is a missed order better taught by accident or by a scripted late delivery?
- Does packing labour need to be felt as effort, or is the receipt line enough?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Each direct channel shows its premium, standing, remaining capacity and gate status.
- [ ] A sale above the daily capacity is refused with the remaining amount shown.
- [ ] Packing labour is deducted from the receipt and visible before commitment.
- [ ] Standing changes from on-time, late and unfulfilled deliveries and is visible.
- [ ] Tomorrow's premium estimate reflects the standing change.
- [ ] A certification-locked channel explains the requirement and links to the fix.
- [ ] The player cannot enter a premium or price.

## Core dependencies (out of scope)

- Premium percentages, capacity limits, labour rates and standing deltas are engine and catalog calibration.
- Which channels exist and their certification requirements are catalog truth.
- Certification state comes from the certification system; the UI only gates on it.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: in-progress.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-13-sales-and-markets.md`.
- **Delivered since the report:** market board v2; typed engine-slice cards; contract book (contracts/receivables/negotiation); settlement receipts; buyer cards; sale-flow shell. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - There is no channel card. The guided sale wizard treats `sell_spot`, `sell_direct` and `sell_product` as interchangeable buttons (`grain-sale-wizard.tsx:35-38`), so the CSA and the food hub look like the same verb with a different label.
  - `channel_id` is effectively free text. `buildEntityOptions` only offers records from `TurnContext` (`entity-options.ts:34-115`), and catalog channels are not records, so a player must know an internal id to use `sell_direct`.
  - The rich channel read model already exists in `get_market_channels` (`quotes.ts:277-365`) - premium, sold today, remaining capacity, unit, gate satisfaction, counter key - and is never rendered as a board.
  - Labour is deducted inside the sale with no pre-commit estimate; the wizard preview estimates from `estimateSale` only (`sale-estimate.ts:13-43`), which knows nothing about channel labour or premium.
  - The certification gate appears only as a refusal code after the fact, with no locked card and no link to the Certification desk.
  - Standing changes are posted but not shown per channel, and no history of on-time, late or unfulfilled events is kept.
  - Tomorrow's premium is never estimated from today's standing, so the feedback loop the prompt wants is invisible.
  - The capacity counter is per channel, crop and unit (`direct-channels.ts:21-26`), but the UI never shows the unit it is counting in.
  - The AI cockpit does not compare channels or report the standing outcome.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
