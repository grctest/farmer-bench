# Flower culls, compost and waste - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/60-flower-cull-compost-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Florist bench now renders a per-lot Cull tray with a grade badge, bunches, market value, a last-disposal cost and buttons that open prefilled lot actions, but flower culls still cannot feed compost, there is no donation dialog, no waste-ledger amount, no route dialog with a receipt, and no AI cockpit disposal view.

## What the prompt asks for

- A "Cull & Compost" card on the farmstead map and a Cull Tray after each harvest, plus journal entries when a waste duty is charged.
- One cull row per lot: crop, bunches, grade badge, reason chips (damage, disease, zero vase life) and route buttons.
- Cull lots marked unsellable, with compost and waste offered instead of a sale, and no cash implied.
- Flower cull material feedable to a compost windrow, with finished compost returnable to fields.
- A waste cost that is real, accruing when a lot is left unmanaged and shown before it is charged.
- A protected donation outlet: unsound flowers refused with a visible explanation.
- A route dialog previewing disposal cost, feedstock added, expected finished compost, capacity and the duty if left, ending in a receipt with "Route another lot".
- Windrow progress as text, a real waste-ledger table, and plain-language "cull" copy.
- Manual entries under More Tools > Environment/Community, Holdings rows for cull and compost lots, and an AI cockpit disposal job view.
- Keyboard-complete, axe-clean, 360 px no-overflow, icon-plus-text states and no drag-only interactions.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Cull tray with one row per cull lot | partial | partial | no | `Cull tray` renders only when cull rows exist, inside the Florist bench (`florist-bench.tsx:319-344`), which sits on the processing desk (`processing-desk.tsx:818`) |
| Grade badge and plain-language cull | partial | partial | no | `cull` badge and "too damaged or old to sell as a fresh bunch" (`florist-bench.tsx:322-324`, `florist-bench.tsx:330`) |
| Reason chips: damage, disease, vase life | no | no | no | Storage publishes `vaseLifeDaysRemaining` and `damagePct` (`protocol.ts:1502-1509`), but a cull row shows neither (`florist-bench.tsx:327-344`) |
| Cull boundary marked unsellable | partial | partial | no | Buyer rule "sale is refused and routed to the cull channel (sell direct) or disposal" (`florist-bench.tsx:531-535`); sale gate "settle at the cull price, not the bunch price" (`flower-plan.ts:76-82`) |
| Compost route from a cull lot | no | no | no | The bench says compost is closed to flower cull (`florist-bench.tsx:374-378`); windrows draw stored manure feedstock (`manure-storage.ts:896-904`) |
| Compost windrow card with progress | partial | partial | no | Turns, cure days, temperature, feedstock and apply in the Manure desk (`manure-desk.tsx:505-564`); finished kg hidden until cured (`manure-desk.tsx:552-557`) |
| Apply finished compost to a field | partial | partial | no | `Apply compost` opens `manage_manure` apply (`manure-desk.tsx:589-605`) and credits the field nutrient card (`manure-desk.tsx:612-616`) |
| Waste route that acts on the row's lot | partial | partial | no | `collect_waste` reads only a `collected` boolean (`operations.ts:194-241`); the catalog promises a `method` (`action-catalog.ts:821-828`); prefill is empty for it (`flower-cull-tray.ts:143-156`) |
| Disposal cost shown before commitment | no | no | no | Cost is 25 cents per bunch (`flower-enterprise.ts:46`, `flower-enterprise.ts:710-713`); the tray shows only a past ledger posting (`florist-bench.tsx:339-343`) and postings are capped at 12 (`observation.ts:1541`, `observation.ts:1556`) |
| Waste ledger with amount and due day | partial | partial | no | Duty rows say "Interval, last done, cost and penalty: not published" (`manure-desk.tsx:1063-1066`); rider "not published" (`manure-desk.tsx:930`) |
| Donation eligibility and blocked reason | partial | partial | no | A `donate` action exists (`community.ts:1380-1390`, `action-catalog.ts:2506`) but there is no donation dialog; a cull donation attempt disposes at 25 cents a bunch (`community.ts:246-257`) |
| Attempted cull sale visibly refused | partial | partial | no | Non-cull channels dispose the refused lot (`market-channels.ts:703-738`, `market-channels.ts:762-782`); the receipt is generic (`action-dialog.tsx:883-935`) |
| Route receipt with "Route another lot" | partial | partial | no | Generic receipt with up to four cents lines (`action-dialog.tsx:883-935`, `action-dialog.tsx:905-910`); no tray reconciliation and no route-another control |
| Empty state | no | no | no | The tray returns null with no cull rows (`florist-bench.tsx:319`); the Manure desk does have one (`manure-desk.tsx:493-499`) |
| AI cockpit disposal view | no | no | no | The cockpit shows live output, jobs and recent runs (`AIScreen.tsx:793-807`, `AIScreen.tsx:882-889`); no routing or stewardship summary |

Legend: yes = the mode supports it today; partial = a raw readout or one leg exists; no = nothing renders it. Guided Farm = `/game`, Manual = `/play`, AI cockpit = `/ai`.

## Gaps

- The tray lives one layer down in the Florist bench on the processing desk (`processing-desk.tsx:818`); there is no Cull & Compost card on the farmstead map, no post-harvest tray and no cull journal entry.
- Reason chips are missing even though vase life and damage are already in the storage slice (`protocol.ts:1502-1509`); disease and zero-vase-life reasons are neither published nor shown.
- The market `value` chip (`florist-bench.tsx:334-338`) multiplies the market quote by bunches (`flower-cull-tray.ts:62-66`). It is the one number a cull lot cannot earn, and it contradicts the buyer rule at `florist-bench.tsx:531-535`.
- `last disposal` (`florist-bench.tsx:339-343`) is a historical posting, not a preview. It disappears when the posting falls outside the 12-posting window (`observation.ts:1541`, `observation.ts:1556`), so the same lot can show a cost or nothing.
- The Dispose button opens `collect_waste`, which never touches the row's lot: it records a container-return collection (`operations.ts:194-241`). The tray prefill fills only lot/product keys, so this action gets `{}` (`flower-cull-tray.ts:143-156`).
- The catalog says the dispose action takes a `method` (`action-catalog.ts:821-828`) but the tool ignores it; the player is promised a route choice that does not exist.
- Disabled route buttons explain themselves only through a `title` tooltip (`florist-bench.tsx:357-358`), which is invisible on touch and to keyboard-only players.
- When no action is open the tray prints raw tool names: "Next: sell_direct (cull buyer) or collect_waste" (`florist-bench.tsx:345-349`).
- There is no compost action on the tray and no way to see windrow capacity or cure state from it; the exclusion is one sentence (`florist-bench.tsx:374-378`).
- No donation dialog exists: no eligible-lot list, no disabled unsound rows with a visible reason, no warning that an attempt disposes at cost (`community.ts:246-257`).
- No route dialog reconciles the tray to the windrow and the waste ledger; routing ends in the generic action receipt (`action-dialog.tsx:883-935`), not an in-dialog receipt with "Route another lot".
- The bench pre-filters lots to those carrying a flower stamp or unit (`florist-bench.tsx:64-66`), so a cull lot with only the generic grade never reaches the tray even though `flowerSaleGrade` would accept it (`flower-cull-tray.ts:40-45`).
- Rows are sorted by lot id (`flower-cull-tray.ts:77`) while the lot id is not shown in the tray, so the order looks arbitrary.
- The helper tests cover row filtering, the ledger memo and action ordering (`flower-cull-tray.test.ts:27`, `flower-cull-tray.test.ts:69`, `flower-cull-tray.test.ts:89`); nothing tests the rendered tray or that Dispose targets a lot.

## Proposed UX

- Keep the tray in the Florist bench but also surface a Cull & Compost card in the Home tray whenever cull rows or a pending duty exist, with a count header ("3 cull lots · 42 bunches").
- Row anatomy: crop, bunches, grade badge, reason chips from published fields, and a plain line "No cash is paid for cull flowers." Drop the market value chip or relabel it "market quote, not paid".
- Two lot-scoped route buttons per row, each naming its consequence: `Compost - free` and `Dispose - $10.50` (bunches x 25 cents), the second only after the rate is published.
- Route dialog: Review block with disposal cost, feedstock added and expected finished compost (labelled estimate with cure days), windrow capacity after, and the pending duty if left. Confirm ends in a receipt: seal, feedstock or cost lines, windrow state, duty after, `Route another lot`.
- Donation dialog: sound surplus only; unsound rows disabled with "Cull and unsound flowers cannot be donated" written beside them, plus a footer "Donating cull material disposes of it at $0.25 a bunch - use Compost instead."
- Sale block card when a cull lot reaches a market channel: "This is a cull lot. Market buyers won't take it. Selling it here would dispose of it for $X." with `Compost` and `Keep it`.
- Empty state: "No cull material today. Keep it that way - healthy stands produce less waste."
- Primary flow: cull card -> inspect reasons -> route -> preview -> receipt -> windrow -> apply compost -> field nutrient card.
- Dispose must open a lot-scoped action with the lot prefilled and a bounded bunch quantity, not the container-return collection.
- Windrow card linked from the cull row so capacity, turns and cure days are visible before the routing decision.

## Data and server needs

- Publish a per-lot disposal quote (bunches x the published rate) instead of relying on a past ledger posting; `FLOWER_DISPOSAL_COST_CENTS_PER_BUNCH` exists in the engine (`flower-enterprise.ts:46`) but no context field carries it.
- Expose the cull channel price per flower product, or label the market quote as not the settled cull price; the price ladder is explicitly not projected (`flower-plan.ts:96-102`).
- Add a lot-scoped disposal action that calls `disposeFlowerLot` with a bounded bunch count and returns a cost preview, replacing the `collect_waste` mapping for cull rows.
- Extend the compost engine to accept flower feedstock, or publish the exclusion as an engine rule with the manure-only basis; windrows currently draw herd manure (`manure-storage.ts:896-904`).
- Publish windrow capacity, feedstock and an expected finished-compost estimate with its basis.
- Publish waste duty amount, due day and standing hit per duty instead of the "not published" row (`manure-desk.tsx:1063-1066`).
- Publish reason fields on the lot view (damage, disease, vase life) for the tray chips.
- Donation dialog data: eligible lots, refusal reasons and the disposal consequence of an attempt.
- Keep disposal postings addressable beyond the newest 12 (`observation.ts:1541`) or project a per-lot disposal summary.
- Add a stewardship summary to the AI cockpit decision trace: lots routed, refused sales and donation attempts.

## Accessibility

- The tray is a list of native buttons, so it is reachable, but every route button is `size="sm"` at 28 px (`florist-bench.tsx:353-357`, `button.tsx:25`), below the 44 px target.
- Disabled reasons must be visible text, not only `title` (`florist-bench.tsx:358`); a disabled button is not focusable, so a tooltip is unreachable by keyboard.
- The receipt is the only live region (`action-dialog.tsx:912`); the tray has no announcement when a row's value or cost changes.
- Grade and route states are text today (`florist-bench.tsx:330`), which is the right default; keep color as a supplement.
- Escape is handled with a discard prompt when the dialog is dirty (`action-dialog.tsx:215-224`); the tray should return focus to the row that opened it.
- At 360 px the row and button groups wrap (`florist-bench.tsx:328`, `florist-bench.tsx:351`), but the cost and value chips need labels and a stack rule to stay readable.

## Player mental model and learnability

- **Prerequisites:** the student knows a harvest produces lots and that some flowers are too damaged or old to sell; the bench's grade ladder already teaches A/B/C/cull (`florist-bench.tsx:287-303`).
- **Likely misconception:** cull flowers can be sold or donated. The `value` chip (`florist-bench.tsx:334-338`) actively teaches that they are worth the market price, and a donation attempt then disposes them at 25 cents a bunch (`community.ts:246-257`).
- **First success:** the prompt wants the first cull routed to the windrow and the feedstock estimate to rise; today compost is refused (`florist-bench.tsx:374-378`), so the only first success is a paid exit.
- **Teaching order:** grade ladder -> cull tray -> reasons -> route -> ledger. The tray currently arrives only after a cull exists, with no introduction.
- **Safe practice:** the compost route is supposed to be the free, safe first choice; without it the first cull is already a spending decision.

## Usability risks

- **Pressing `Dispose or compost waste` on a cull row and getting a container-return form** - prevention: a lot-scoped dispose action with a cost preview; recovery: the receipt names the lot and the tray keeps the row until it is actually removed.
- **Selling a cull lot through `Sell to a direct channel` with a non-cull channel and silently destroying it** - prevention: block card with the disposal cost before the call; recovery: the receipt names what was removed and offers `Compost`.
- **Reading `value $96` as cash the player will receive** - prevention: label it market quote and state "no cash for cull"; recovery: the sale receipt shows the cull price, not the quote.
- **Reading `last disposal $2.00` as today's disposal cost** - prevention: label it as a past posting with its day; recovery: a live quote on the button.
- **A missing cost read as zero when the posting falls out of the 12-posting window** - prevention: a projected per-lot cost; recovery: link to the full ledger.
- **A disabled route button with a tooltip-only reason** - prevention: the reason is written beside the button; recovery: the dialog explains the next enabling step.
- **Attempting to donate a cull lot and losing it** - prevention: the donation dialog disables unsound rows with the reason; recovery: `See eligible lots` filters to sound surplus.

## Emotional experience and pacing

- **Before:** mild distaste - waste feels like failure, and the tray's market value adds a pang of "what it could have been".
- **During:** currently a choice between a sale that may destroy the lot and a collection that ignores it; the intended routing trade is not represented.
- **After:** a receipt for a disposal cost or a waste collection, with no windrow payoff to soften it.
- **Peak and ending:** the intended peak is the tray emptying into the windrow and the ending is finished compost on a field; neither is reachable for flower culls today, so the current peak is the cost line. Remove shame from the cull itself.

## Juice and feedback moments

- **Route to compost** (level 2): the intended moment is the cull bunches shrinking while the windrow bar grows; reduced motion: instant numbers; sound: soft rustle, opt-in. It cannot fire until a compost route exists.
- **Disposal posted** (level 1): the ledger line appears with the amount and reason; reduced motion: same; sound: none. The tray shows `last disposal` (`florist-bench.tsx:339-343`), so the feedback arrives one visit late.
- **Donation blocked** (level 1): the disabled row shows the reason beside it; reduced motion: same; sound: none. There is no row to show it on.
- **Finished compost applied** (level 3): the field nutrient bars rise while the windrow empties (`manure-desk.tsx:612-616`); reduced motion: final bars; sound: none.

## Open questions

- Will players see the Cull tray before disposing, given it sits inside the processing desk rather than on the farmstead map or the post-harvest screen?
- Does showing market value on a cull row teach the loss or teach a false expectation of cash?
- If compost cannot take flower feedstock, is the stewardship lesson better served by an honest waste-only route with a clear cost, or should the engine add flower feedstock to windrows?

## Acceptance criteria

- [ ] A student can route cull flowers to compost or waste without reading JSON or a tool name.
- [ ] No sale tool offers cash for a cull flower lot, and an attempted sale is visibly refused with its disposal cost.
- [ ] Unsound flowers cannot be donated, the block explains why, and an attempt never silently destroys the lot.
- [ ] Compost feedstock is debited from the cull lot and finished compost is bounded and visible.
- [ ] An unmanaged cull lot shows its pending waste cost before it is charged.
- [ ] Disposal and donation results appear in the journal/inbox and can be inspected.
- [ ] A failed route or blocked donation leaves cash, inventory and standing unchanged.
- [ ] No lot id, windrow id or tool name appears on the tray, donation dialog or ledger; lots and windrows come from named lists.
- [ ] The disposal cost and the composting alternative are on the route control before it is pressed, with the duty amount and due day.
- [ ] A disabled donation row carries its reason in visible text, and a pending duty is labelled rather than shown as zero.
- [ ] Routing ends in an in-dialog receipt reconciling to the windrow card and waste ledger, with "Route another lot".
- [ ] The tray-to-route flow is keyboard-complete, axe-clean and free of horizontal overflow at 360 px, with 44 px targets.
- [ ] A cull row's Dispose button acts on that row's lot, and a test fails if it stops doing so.

## Core dependencies (out of scope)

- The finished-compost share, turn count, cure days and waste-duty amounts are engine calibration; the UI displays them as published.
- Whether a flower-cull waste duty kind exists, and whether windrows may take flower feedstock, is an engine/catalog rule.
- Food-safety soundness rules and donation eligibility are engine truth (`community.ts:246-257`); the UI only explains the outcome.
- Compost nutrient content and field application limits come from the soil systems.
