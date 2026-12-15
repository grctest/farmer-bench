# Direct channels - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/38-direct-channel-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the engine models channels properly (standing-scaled premium, daily capacity, packing labour, certification gate, standing deltas) and the guided sale can route to `sell_direct` with a dry-run preview, but the dashboard has no channel board, no capacity meter, no packing panel, no standing drawer, and the channel itself is a free-text field rather than a named picker.

## What the prompt asks for

- A channel board with a card per channel: premium range, standing badge, capacity meter and open/locked state.
- Honest daily capacity with the remaining amount always shown, and an over-capacity sale refused with the remaining figure.
- Packing labour as minutes and cost beside the order, read-only, deducted from the premium on the receipt.
- Certification gates with a plain reason and a path to unlock.
- Standing that rises and falls from real fulfilment and feeds tomorrow's premium.
- Named customers and orders with due times.
- An in-dialog receipt: gross, premium, labour, fees, net, capacity used and standing change.
- Today's premium labelled as today's, with standing's effect stated as tomorrow's estimate.
- A bounded quantity field with quick picks, and channel and lot pickers by name.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Channel board with premium, standing, capacity, gate | no | partial | no | `get_market_channels` returns `effectivePremiumPct`, `soldToday`, `remainingCapacity`, `gateSatisfied`, `enablingTool` (`quotes.ts:280-360`); no dashboard component renders them |
| Capacity cap with the remaining shown | partial | partial | no | `CAPACITY_EXCEEDED` carries `remaining` (`market-channels.ts:947-956`); `remainingCapacity` is in the sale details but never in a ticket |
| Packing labour booked and shown | partial | partial | no | `directLabourCostCents` (`direct-channels.ts:128-144`, charged at `market-channels.ts:1247`); no packing panel or pre-commit labour line |
| Certification gate with a path | partial | partial | no | `CERTIFICATION_REQUIRED` (`market-channels.ts:565-580`); the certification desk lists programmes and premiums but not the channels they unlock (`certification-desk.tsx:305-355`) |
| Standing rises/falls into tomorrow's premium | partial | partial | no | `directStandingDelta` (`direct-channels.ts:146-153`), applied at `market-channels.ts:1308`; buyer standing is shown per counterparty once a reputation record exists (`market-depth.tsx:255-330`, `buyer-standing.ts:104-149`) |
| Named customers and orders with due times | no | no | no | Delivery bookings exist only as generic settlement rows (`settlement-desk.tsx:394-488`) |
| In-dialog receipt with net and standing change | partial | partial | no | Generic receipt stage with up to four cents lines (`action-dialog.tsx:883-981`); `nextStanding` and `remainingCapacity` are not cents keys and never render |
| Channel picker by name | no | no | no | The `channel` field is free text: options exist only for `channelId`/`channel_id` from records (`entity-options.ts:277-298`, `action-fields.ts:759-763`) |
| Today's premium vs tomorrow's estimate | no | no | no | Premium is scaled by standing in `directPremiumPct` (`direct-channels.ts:90-98`) but the split is never labelled in the UI |
| Channel comparison for the AI cockpit | no | no | no | No channel data in the cockpit; the AI screen shows the raw log and decision trace (`components/ai/log-panel.tsx`) |

Legend: yes = the surface exists and is named; partial = the capability exists only through a generic tool form, a flat fact or inbox text; no = nothing in the dashboard.

## Gaps

- The guided sale wizard's "Channel" step lists tool families, not channels: `Sell grain`, `Sell to a direct channel`, `Sell product` (`grain-sale-wizard.tsx:17`, `:63-66`), and the real channel is typed later as an id in a text input.
- The nine catalog channels (six direct, including CSA at 22% premium and the food hub requiring `local_csa`) are never named in the UI.
- Capacity is enforced but never displayed before the sale; the remaining figure arrives only after a refusal, and even then it is a bare number in the details.
- Labour is charged in cash (`market-channels.ts:1247`) but the pre-sale estimate (`estimateSale`, `sale-estimate.ts:26-140`) shows only lot quality, not the channel premium or the labour deduction.
- Standing changes on delivery (`directStandingDelta`) but the receipt shows only cents keys, so the +2/-8 is invisible at the moment it happens.
- The buyer board compares buyers for a lot by standing multiplier (`market-depth.tsx:285-330`), which is the wrong model for a channel whose premium also depends on a headline percentage and remaining capacity.
- The certification gate has no link from a refusal to the certification desk, and the certification desk does not say which channels a certification opens.
- No order list, due times or miss markers reach the player, so "late deliveries lower your premium" cannot be learned from the interface.
- The AI cockpit has no channel comparison; `sell_direct` appears only as a logged tool call.

## Proposed UX

- **Direct channels board (Market desk, above the saleable lots).** One compact card per channel: icon, name, `+22% premium` (or `no premium`), standing badge (`standing 74 · steady`), a capacity meter with the number (`312 of 600 bu left today`), and an open/locked chip. The board is one row of cards, not a wall; each card expands in place.
- **Expanded channel card.** `Today's premium +22% at standing 74 · tomorrow +22.4% if you deliver on time`, `Packing 1.5 min/bu · $0.45/bu labour`, `Orders: 3 due today`, and a single primary verb `Sell here`.
- **Sale dialog.** Lot picker (name, grade, quantity, days to expiry), quantity field bounded by the lesser of the lot and remaining capacity with quick picks (`half`, `all remaining`), and a deal block before Confirm: `Unit price $5.12/bu (today's premium +22%)`, `Capacity 312/600 -> 600/600 after`, `Labour 480 bu x 1.5 min = 12 h = $216`, `Net $2,242` with `estimate` tags on anything not settled.
- **Packing panel.** For orders with a due time: items, read-only labour minutes and cost, and `Pack` - the player never types a labour figure.
- **Receipt.** Gross, premium, labour, fees, net, capacity used, and `Standing 74 -> 76 · tomorrow's premium +0.4%`, each line reconciled against the preview; `Sell another` / `Done`.
- **Standing drawer.** Event history (`on-time +2`, `late -2`, `unfulfilled -8`) with the resulting score, from the delivery outcome the engine already derives (`direct-channels.ts:155-196`).
- **Locked channel.** `Food hub needs Local CSA certification` with a `See certification` button that opens the certification desk filtered to it.
- **Primary flow:** Market > Direct channels -> channel card -> Sell here -> lot and quantity -> deal block -> Confirm -> receipt -> standing drawer.
- **Empty state:** `No direct channels open. Grow a crop and check the Market.`

## Data and server needs

- A typed sales slice for channels: `id`, `name`, `channelType`, `premiumPct`, `standing`, `band`, `capacity`, `soldToday`, `remainingCapacity`, `saleUnit`, `labourMinutesPerUnit`, `requiresCertification`, `certified`, `enablingTool` - the same row `get_market_channels` already builds (`quotes.ts:280-360`).
- Publish the sale's labour and standing delta on the dry-run details (they exist on commit, `market-channels.ts:1091-1145`), and add a net key (`netCents`) so `ticketCheck` can reconcile (`settlement-preview.ts:292-330`).
- Expose per-channel delivery bookings with due day and miss markers from `state.scheduled` (`direct-channels.ts:155-196`).
- Supply `channel` options to the dialog from the catalog rows, not only from records (`entity-options.ts:277-298`).
- Redaction: publish the channel premium and capacity; keep no hidden pricing terms.

## Accessibility

- Keyboard path: Market > Direct channels -> card -> Sell -> confirm; Escape closes the sale dialog with a discard guard and returns focus to the channel card.
- Standing badges use text and icons; capacity meters always show the numbers.
- Premiums show percentage and money with the base price.
- Order times are shown in words (`due in 2 h`) as well as clock values.
- Reduced motion disables any market-stall animation; the meter updates numerically.
- At 360 px the board is one column, order rows wrap their due time under the customer name, and no region overflows horizontally.
- Axe is clean with the sale dialog open; the capacity meter's accessible name includes the numbers (`312 of 600 bushels left today`), and each channel's button name matches its visible label (`Sell at farm stand`).

## Player mental model and learnability

- **Prerequisites:** the student has a saleable lot and knows the Market lists buyers.
- **Likely misconception:** a direct channel is just a higher spot price. Capacity is limited, labour is charged, and standing decides tomorrow's premium.
- **First success:** sell one farm-stand order within capacity, pack it, deliver on time and see the standing bump on the receipt.
- **Teaching order:** channel card, capacity, packing labour, on-time delivery, standing and tomorrow's premium, certification gates.
- **Safe practice:** the farm stand (no premium, no cap) opens first with one simple order; an over-capacity sale is refused with the remaining amount shown.

## Usability risks

- **Selling above the daily capacity** - prevention: the capacity meter shows remaining units; recovery: the refusal shows the remaining amount and suggests another channel or tomorrow.
- **Ignoring packing labour in the premium** - prevention: the labour estimate is in the pre-commit block; recovery: the receipt itemizes premium minus labour.
- **Missing an order and losing standing** - prevention: order due times in words; recovery: the order is marked unfulfilled with a recovery tip.
- **Entering a channel without certification** - prevention: the locked card lists the requirement; recovery: a link to the certification desk.
- **Trust risk: the premium read as guaranteed tomorrow** - prevention: `today's premium` on the card and receipt; recovery: the standing drawer shows the new estimate and the events behind it.
- **A zero remaining capacity read as a broken channel** - prevention: `0 of 600 left today - resets tomorrow`; recovery: another channel or the next day is offered.
- **A quantity clamped silently to capacity** - prevention: the field max is capacity and an over-entry names it; recovery: the `all remaining` quick pick fills the legal maximum.

## Emotional experience and pacing

- **Before:** neighbourly pride - this is selling to people who know you.
- **During:** a busy packing rhythm with mild time pressure.
- **After:** satisfaction when customers return and the premium rises; a fair sting after a missed order.
- **Peak and ending:** delivering a big order on time is the peak; the standing drawer is the ending. Remove abstraction: customers have names.

## Juice and feedback moments

- **Order packed** (level 2): items check off and the box closes as labour minutes book; reduced motion: checklist only; sound: a box tap, opt-in.
- **On-time delivery** (level 3, milestone): standing rises and tomorrow's premium ticks up on the receipt; reduced motion: number change; sound: none.
- **Capacity meter** (level 1): the meter drains with each sale; reduced motion: numeric update; sound: none.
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
- [ ] No raw tool name, JSON or channel id appears on the board, order list or receipt; channels are named and customers shown by name.
- [ ] A test names the capacity clamp: a sale above remaining capacity is refused or clamped to it, never accepted.

## Core dependencies (out of scope)

- Premium percentages, capacity limits, labour rates and standing deltas are engine and catalog calibration (`direct-channels.ts:11-153`, `markets.json` channels).
- Which channels exist and their certification requirements are catalog truth (`food_hub` requires `local_csa`).
- Certification state comes from the certification system; the UI only gates on it.
- Customer identities and order generation would need a demand model that the engine does not yet have.
