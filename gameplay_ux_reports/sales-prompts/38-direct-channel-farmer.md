# Direct channels - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/38-direct-channel-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, but not as a channel system. The build has a florist bench with grade rules and a serviceable-cooler gate (`florist-bench.tsx:70`, `:411`, `:528`), buyer-standing rows with score, band, price and terms multipliers (`protocol.ts:1243-1259`), and a `settle_florist_demand` action (`action-catalog.ts:1326-1330`, `action-fields.ts:943`). There is no direct-channel board, no per-channel capacity, no packing-labour line and no standing-to-premium feedback loop. A sale is a generic action with a generic preview and receipt (`action-dialog.tsx:753`, `:969-1129`), so the prompt's personal, capacity-limited, labour-charged experience is not delivered.

## What the prompt asks for

- Make direct channels feel personal: named customers, standing and a reliability premium.
- Cap daily sales honestly and show what capacity is left.
- Charge packing and delivery labour out of the premium, visibly.
- Gate channels behind certification with a clear reason and an unlock path.
- Show standing rise and fall from real fulfilment and feed it into tomorrow's premium.
- Provide a channel board, order list, packing panel, receipt, standing drawer and empty state.
- Preview premium at current standing, capacity, labour estimate and net.
- Give AI mode channel choice, capacity checks, standing changes and net per channel.

## Current UX support

Legend: yes = the flow exists and is legible end to end; partial = a generic or incomplete affordance exists; no = nothing in the dashboard.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Buyer standing with score, band, price and terms multipliers | partial | partial | no | `protocol.ts:1243-1259`; counterparty band vocabulary `counterparty-plan.ts:463-467` |
| Named florist outlet with grade rules | partial | partial | no | `florist-bench.tsx:27-39`; grade ladder `processing-desk.tsx:685` |
| Florist sale action exists | partial | partial | no | `action-catalog.ts:1326-1330`; `action-fields.ts:437`, `:943`; label `settlement-preview.ts:435` |
| Cooler gate on a florist sale | partial | no | no | `florist-bench.tsx:70`, `:411` |
| Direct-channel board with capacity meter | no | no | no | No channel board component; sales desk shows lots and contracts `market-desk.tsx:882`, `:959` |
| Daily capacity remaining and clamp | no | no | no | No capacity field in the sale action |
| Packing labour minutes and cost | no | no | no | No labour line in `action-dialog.tsx:753` deal block |
| On-time/late/unfulfilled standing events | no | no | no | Standing rows exist but no delivery event feed `protocol.ts:1243-1259` |
| Tomorrow's premium estimate from standing | no | no | no | Price multiplier published `protocol.ts:1247`; no projection |
| Certification gate with requirements link | no | no | no | No channel requirement surface |
| In-dialog sale receipt with gross/premium/labour/net | partial | partial | no | Generic receipt `action-dialog.tsx:969-1129` |
| AI channel comparison and standing outcome | no | no | partial | Decision trace `decision-trace-panel.tsx:326-335`; raw tool `:332` |

## Gaps

- There is no channel board. The florist bench is a grade-and-cooler view (`florist-bench.tsx:27-39`, `:70`, `:411`), not a CSA / farm stand / food hub board with premium, standing, capacity and gate state.
- Capacity is not modelled in the UI. The sale action takes a lot and quantity (`action-fields.ts:437`) with no daily cap, so a player cannot be told "40 of 60 orders left today".
- Packing labour is invisible. The shared deal block (`action-dialog.tsx:753`) has no labour minutes or cost, so a premium can look free.
- Standing has no fulfilment loop. Buyer rows carry a score and multipliers (`protocol.ts:1243-1259`) but no on-time/late/unfulfilled event feed or next-premium estimate.
- Certification gating is absent on channels; the generic language message about certification (`language.ts:774`) refers to programs, not direct channels.
- The receipt is generic (`action-dialog.tsx:969-1129`) and cannot reconcile gross, premium, labour, fees and net, nor label the premium as today's.
- The AI trace prints a humanized tool and the raw tool (`decision-trace-panel.tsx:149`, `:332`) with no channel capacity or standing payload.

## Proposed UX

- **Channel board** in Market > Direct: one card per channel (farm stand, CSA, food hub) with illustration, premium range, standing badge, capacity meter (`40 of 60 orders left today`), and open/locked state with a requirements link.
- **Order list**: today's orders with customer name, items, due time in words (`due in 2 h`) and status; the list is keyboard reachable and wraps at 360 px.
- **Packing panel**: items, read-only labour minutes and cost beside the order, and a `Ready` button; the player never types a labour figure.
- **Sale dialog** reusing the shared preview + receipt: quantity bounded by the lesser of lot quantity and today's remaining capacity, defaulted to the smaller, with a unit chip and `all remaining` quick pick; the deal block shows unit price at current standing, capacity remaining, labour estimate and net, labelled `today's premium - standing changes it tomorrow`.
- **Receipt**: gross, premium, labour, fees, net, capacity used and standing change, with `Sell another` / `Done`; the capacity meter updates in place.
- **Standing drawer**: history of on-time, late and unfulfilled events and the next premium estimate, with the sentence `On-time delivery: standing +2 -> tomorrow's premium +0.4%`.
- **Locked channel**: lists the certification requirement and links to the certification flow; empty state `No direct channels open. Grow a crop and check the Market.`
- **Manual**: keep the direct-sale and channel forms; render the same deal block and standing table from published data.
- **AI cockpit**: channel choice, capacity checks, standing deltas and net per channel in a comparison strip.

## Data and server needs

- Publish a typed direct-channel view: id/name, premium band, standing score/band, daily capacity and remaining, gate requirement and unlock state, per channel.
- Publish order rows with customer name, items, due day/time and status, and a read-only packing-labour quote (minutes and cost).
- Publish the standing event feed and tomorrow's premium estimate; the current buyer-standing row (`protocol.ts:1243-1259`) has only the current multiplier.
- Publish certification state as a gate the UI can explain; the UI only reads it.
- Redaction: customer names and standing are farm-private; keep them out of shared leaderboards and compare views.

## Accessibility

- Keyboard path: Market > Direct > channel > Sell / Pack > confirm; Escape closes the dialog with a discard guard and returns focus to the channel card.
- Standing badges use text and icons; capacity meters show numbers (`40 of 60 orders left today`).
- Premiums show percentage and money with the base price; order times are in words as well as clock values.
- Reduced motion disables the market-stall animation.
- At 360 px the channel board is one column, order rows wrap due-time and status under the customer name, there is no horizontal overflow, and every action target is at least 44 px.
- Axe is clean for serious/critical with the sale dialog open; each button name matches its visible label ("Sell at farm stand"), not a channel id.

## Player mental model and learnability

- **Prerequisites:** the student has a saleable lot and knows the Market lists buyers.
- **Likely misconception:** a direct channel is just a higher spot price. Capacity is limited, labour is charged and standing decides tomorrow's premium.
- **First success:** sell one farm-stand order within capacity, pack it, deliver on time and see the standing bump on the receipt.
- **Teaching order:** channel card, capacity, packing labour, on-time delivery, standing and tomorrow's premium, certification gates.
- **Safe practice:** the farm stand opens first with small capacity; an over-capacity sale is refused with the remaining amount shown.

## Usability risks

- **Selling above daily capacity** - prevention: capacity meter shows remaining; recovery: refusal shows the remaining amount and suggests another channel or tomorrow.
- **Ignoring packing labour in the premium** - prevention: labour estimate is in the preview; recovery: receipt itemizes premium minus labour.
- **Missing an order and losing standing** - prevention: due times are in words; recovery: order is marked unfulfilled with a recovery tip.
- **Entering a locked channel** - prevention: locked card lists the requirement; recovery: link to certification.
- **The premium read as guaranteed tomorrow** - prevention: receipt labels it `today's premium`; recovery: standing drawer shows the new estimate and events.
- **A zero-capacity channel read as broken** - prevention: meter says `0 of 60 left today - resets tomorrow`, not an empty bar; recovery: another channel or the next day.
- **A quantity clamped silently** - prevention: field maximum is capacity and over-entry names the remainder; recovery: `all remaining` quick pick fills the legal maximum.

## Emotional experience and pacing

- **Before:** neighborly pride - selling to people who know you.
- **During:** a busy packing rhythm with mild time pressure.
- **After:** satisfaction when customers return and the premium rises; a fair sting after a missed order.
- **Peak and ending:** delivering a big order on time is the peak; the standing drawer is the ending. Remove abstraction - customers have names.

## Juice and feedback moments

- **Order packed** (level 2): items check off and the box closes as labour books; reduced motion: checklist only; sound: box tap, opt-in.
- **On-time delivery** (level 3): standing rises and tomorrow's premium ticks up; reduced motion: number change; sound: none.
- **Capacity meter** (level 1): meter drains with each sale; reduced motion: numeric update; sound: none.
- **Locked channel** (level 1): card shows gate and requirements link; reduced motion: same; sound: none.

## Open questions

- Do named customers make standing feel personal enough to change behaviour?
- Is a missed order better taught by accident or by a scripted late delivery?
- Does packing labour need to be felt as effort, or is the receipt line enough?

## Acceptance criteria

- [ ] Each direct channel shows premium, standing, remaining capacity and gate status.
- [ ] A sale above daily capacity is refused with the remaining amount shown.
- [ ] Packing labour is deducted from the receipt and visible before commitment.
- [ ] Standing changes from on-time, late and unfulfilled deliveries and is visible.
- [ ] Tomorrow's premium estimate reflects the standing change.
- [ ] A certification-locked channel explains the requirement and links to the fix.
- [ ] The player cannot enter a premium or price.
- [ ] The result appears in the journal and inbox and links to the order and receipt.
- [ ] No raw tool name, JSON or channel id appears; channels and customers are named.
- [ ] Quantity is bounded by lot and remaining capacity, unit-labelled, defaulted, and an over-entry names the remainder.
- [ ] The sale review shows premium, capacity, labour and net before Confirm.
- [ ] The sale ends in an in-dialog receipt that reconciles gross, premium, labour, fees and net, and the meter updates in place.
- [ ] A test names the capacity clamp: a sale above remaining capacity is refused or clamped, never accepted.

## Core dependencies (out of scope)

- Premium percentages, capacity limits, labour rates and standing deltas are engine and catalog calibration.
- Which channels exist and their certification requirements are catalog truth; the UI only gates on them.
- Certification state comes from the certification system. A typed channel/capacity read model must exist before the board can show it; until then the UI says "not published" rather than inventing a limit.
