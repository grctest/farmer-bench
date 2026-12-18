# Flower culls, compost and waste - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/60-flower-cull-compost-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Florist bench renders a per-lot Cull tray with a cull badge, bunches, a market value, a last-disposal cost and buttons that open lot-prefilled actions, the compost windrow card exists with turns, cure days and an apply verb, and a waste-duties board lists deadlines and alerts. But flower culls still cannot feed compost, the tray's Dispose button opens a container-return collection that never touches the lot, there is no donation dialog, no waste-duty amount or due-day preview, no route dialog with a receipt, and no AI cockpit disposal view.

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
| Cull tray with one row per cull lot | partial | partial | no | `Cull tray` renders only when cull rows exist, inside the Florist bench (`florist-bench.tsx:315-369`), which sits on the Processing desk (`processing-desk.tsx:821`); no card on the farmstead board (`farm-board.tsx:536-566`) |
| Grade badge and plain-language cull | partial | partial | no | `cull` badge and "too damaged or old to sell as a fresh bunch" (`florist-bench.tsx:319`, `326`) |
| Reason chips: damage, disease, vase life | no | no | no | The tray row carries only lot, product, bunches, unit, value and disposal (`flower-cull-tray.ts:28-35`), although storage lots publish vase life and damage (`observation.ts:530-537`) |
| Cull boundary marked unsellable | partial | partial | no | Buyer rule "cull bunches never sell at the premium florist outlet" (`florist-bench.tsx:527-531`); sale gate "Cull flowers settle at the cull price" (`flower-plan.ts:77-83`) |
| Compost route from a cull lot | no | no | no | The bench says compost is not open to flower cull (`florist-bench.tsx:370-374`); windrows carry a herd `feedstockSpeciesId` (`manure-storage.ts:126-148`) fed from a manure facility (`manure-storage.ts:302-327`) |
| Compost windrow card with progress | partial | partial | no | Turns, cure days, temperature, feedstock and finished kg, plus Turn and Apply (`manure-desk.tsx:470-620`); finished kg hidden until cured (`:553-558`) |
| Apply finished compost to a field | partial | partial | no | `Apply compost` opens `manage_manure` apply (`manure-desk.tsx:590-607`) and credits the field nutrient card (`:613-618`) |
| Waste route that acts on the row's lot | no | partial | no | `collect_waste` only records a container-return collection (`operations.ts:226-269`); the catalog promises a `method` (`action-catalog.ts:825-832`) the form never renders (`action-fields.ts:744-750`); lot prefill is empty because the schema declares no lot key (`flower-cull-tray.ts:143-156`) |
| Disposal cost shown before commitment | no | no | no | The cost is 25c per bunch (`flower-enterprise.ts:49`, `710-713`); the tray shows only a past ledger posting (`florist-bench.tsx:335-339`) and only the newest 12 postings reach the client (`observation.ts:1748`, `1763`) |
| Waste ledger with amount and due day | partial | partial | no | Duty rows list deadlines/alerts with due days but "Interval, last done, cost and penalty: not published" (`manure-desk.tsx:1041-1067`); the rider is also "not published" when absent (`:930-931`); costs exist in the engine (`waste-system.ts:107-119`) |
| Donation eligibility and blocked reason | no | partial | no | A `donate` tool exists (`community.ts:1386-1391`) but has no catalog entry (only the irreversible list names it, `action-catalog.ts:2498-2513`); a cull donation attempt disposes at 25c a bunch (`community.ts:226-265`, `1442`) |
| Attempted cull sale visibly refused | partial | partial | no | `sell_direct` disposes a refused cull lot at a cost (`market-channels.ts:704-783`); the cull channel `flower_cull` pays -60% (`markets.json:118-140`); the receipt is generic (`action-dialog.tsx:1043-1134`) |
| Route receipt with "Route another lot" | partial | partial | no | Shared receipt, but the repeat control is "Do another" (`action-dialog.tsx:1127-1131`); no tray reconciliation |
| Empty state | no | no | no | The tray renders nothing with no cull rows (`florist-bench.tsx:315`); the Manure desk does have one (`manure-desk.tsx:494-500`) |
| AI cockpit disposal view | no | no | no | `/ai` shows job configuration, live output and a timeline (`AIScreen.tsx:421-441`, `697`); the decision trace is on run detail (`RunDetail.tsx:668`) |

Legend: yes = the mode supports it today; partial = a raw readout or one leg exists; no = nothing renders it. Guided Farm = `/game`, Manual = `/play`, AI cockpit = `/ai`.

## Gaps

- The tray lives one layer down in the Florist bench on the Processing desk (`processing-desk.tsx:821`); there is no Cull & Compost card on the farmstead map, no post-harvest tray and no cull journal entry.
- Reason chips are missing even though vase life and damage are already in the storage slice (`observation.ts:530-537`); the tray row type carries none of them (`flower-cull-tray.ts:28-35`), and disease or zero-vase-life reasons are not published as tray fields.
- The market `value` chip (`florist-bench.tsx:330-334`) multiplies the market quote by bunches (`flower-cull-tray.ts:63-67`). It is not what a cull lot earns - the cull channel pays a -60% premium (`markets.json:118-140`) - and it contradicts the buyer rule at `florist-bench.tsx:527-531`.
- `last disposal` (`florist-bench.tsx:335-339`) is a historical posting, not a preview. It disappears when the posting falls outside the 12-posting window (`observation.ts:1748`, `1763`), so the same lot can show a cost or nothing.
- The Dispose button opens `collect_waste`, which never touches the row's lot: it records a container-return collection and charges that duty (`operations.ts:226-269`). The tray prefill fills only keys the schema declares (`flower-cull-tray.ts:143-156`), and `collect_waste` declares only `collected` (`action-fields.ts:744-750`), so the form opens empty.
- The catalog says the dispose action takes a `method` (`action-catalog.ts:825-832`) but neither the form nor the tool reads it: the player is promised a route choice that does not exist.
- Disabled route buttons explain themselves only through a `title` tooltip (`florist-bench.tsx:349-354`), which is invisible on touch and to keyboard-only players.
- When no cull action is open the tray prints raw tool names: "Next: sell_direct (cull buyer) or collect_waste" (`florist-bench.tsx:341-345`).
- There is no compost action on the tray and no way to see windrow capacity or cure state from it; the exclusion is one sentence (`florist-bench.tsx:370-374`).
- No donation dialog exists: no eligible-lot list, no disabled unsound rows with a visible reason, and no warning that an attempt disposes at cost (`community.ts:226-265`, `1442`).
- No route dialog reconciles the tray to the windrow and the waste ledger; routing ends in the generic action receipt (`action-dialog.tsx:1043-1134`), not an in-dialog receipt with "Route another lot".
- The bench pre-filters lots to those carrying a flower stamp or unit (`florist-bench.tsx:66-68`), so a cull lot with only the generic grade never reaches the tray even though `flowerSaleGrade` would accept it (`flower-cull-tray.ts:41-46`).
- Rows are sorted by lot id (`flower-cull-tray.ts:78`) while the lot id is not shown in the tray, so the order looks arbitrary.
- The waste board cannot show the pending duty amount: the engine has a published cost table (`waste-system.ts:107-119`) but the row prints "not published" (`manure-desk.tsx:1064-1067`).
- The helper tests cover row filtering, the ledger memo, action ordering and prefill (`src/_astro/tests/flower-cull-tray.test.ts:27-90`); a Playwright spec exists for this prompt (`ux_playwright/specs/sales-prompts/60-flower-cull-compost-farmer.e2e.ts`) but I did not run it, so I cannot claim the rendered tray passes it.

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

- Publish a per-lot disposal quote (bunches x the published rate) instead of relying on a past ledger posting; `FLOWER_DISPOSAL_COST_CENTS_PER_BUNCH` exists (`flower-enterprise.ts:49`) but no context field carries it.
- Expose the cull channel price per flower product, or label the market quote as not the settled cull price; the ladder is explicitly not projected (`flower-plan.ts:97-103`).
- Add a lot-scoped disposal action that calls `disposeFlowerLot` with a bounded bunch count and returns a cost preview, replacing the `collect_waste` mapping for cull rows (`flower-enterprise.ts:680-745`).
- Extend the compost engine to accept flower feedstock, or publish the exclusion as an engine rule with the manure-only basis; windrows are herd-manure based (`manure-storage.ts:126-148`, `302-327`).
- Publish windrow capacity, feedstock and an expected finished-compost estimate with its basis.
- Publish waste duty amount, due day and standing hit per duty instead of the "not published" row (`manure-desk.tsx:1064-1067`; the amounts exist at `waste-system.ts:107-119`).
- Publish reason fields on the lot view (damage, disease, vase life) for the tray chips.
- Donation dialog data: eligible lots, refusal reasons and the disposal consequence of an attempt.
- Keep disposal postings addressable beyond the newest 12 (`observation.ts:1748`) or project a per-lot disposal summary.
- Add a stewardship summary to the AI cockpit decision trace: lots routed, refused sales and donation attempts.

## Accessibility

- The tray is a list of native buttons, so it is reachable, but every route button is `size="sm"` at 28 px (`florist-bench.tsx:349-352`, `button.tsx:25`), below the 44 px target.
- Disabled reasons must be visible text, not only `title` (`florist-bench.tsx:354`); a disabled button is not focusable, so a tooltip is unreachable by keyboard.
- The receipt is the only live region (`action-dialog.tsx:1065`); the tray has no announcement when a row's value or cost changes.
- Grade and route states are text today (`florist-bench.tsx:326`), which is the right default; keep colour as a supplement.
- Escape is handled with a discard prompt when the dialog is dirty (`action-dialog.tsx:262-271`); the tray should return focus to the row that opened it.
- At 360 px the row and button groups wrap (`florist-bench.tsx:324`, `347`), but the cost and value chips need labels and a stack rule to stay readable.

## Player mental model and learnability

- **Prerequisites:** the student knows a harvest produces lots and that some flowers are too damaged or old to sell; the grade ladder already teaches A/B/C/cull (`florist-bench.tsx:284-298`).
- **Likely misconception:** cull flowers can be sold or donated. The `value` chip (`florist-bench.tsx:330-334`) actively teaches that they are worth the market price, and a donation attempt then disposes them at 25c a bunch (`community.ts:226-265`).
- **First success:** the prompt wants the first cull routed to the windrow and the feedstock estimate to rise; today compost is refused (`florist-bench.tsx:370-374`), so the only first success is a paid exit.
- **Teaching order:** grade ladder -> cull tray -> reasons -> route -> ledger. The tray currently arrives only after a cull exists, with no introduction.
- **Safe practice:** the compost route is supposed to be the free, safe first choice; without it the first cull is already a spending decision.

## Usability risks

- **Pressing a route button on a cull row and getting a container-return form** - prevention: a lot-scoped route action with a cost preview; recovery: the receipt names the lot and the tray keeps the row until it is actually removed.
- **Selling a cull lot through a non-cull channel and silently destroying it** - prevention: a block card with the disposal cost before the call; recovery: the receipt names what was removed and offers `Compost` (`market-channels.ts:704-783`).
- **Reading `value $96` as cash the player will receive** - prevention: label it market quote and state "no cash for cull"; recovery: the sale receipt shows the cull price, not the quote.
- **Reading `last disposal $2.00` as today's disposal cost** - prevention: label it a past posting with its day; recovery: a live quote on the button.
- **A missing cost read as zero when the posting falls out of the 12-posting window** - prevention: a projected per-lot cost; recovery: a link to the full ledger.
- **A disabled route button with a tooltip-only reason** - prevention: the reason is written beside the button; recovery: the dialog explains the next enabling step.
- **Attempting to donate a cull lot and losing it** - prevention: the donation dialog disables unsound rows with the reason; recovery: `See eligible lots` filters to sound surplus.

## Emotional experience and pacing

- **Before:** mild distaste - waste feels like failure, and the tray's market value adds a pang of "what it could have been".
- **During:** currently a choice between a sale that may destroy the lot and a collection that ignores it; the intended routing trade is not represented.
- **After:** a receipt for a disposal cost or a waste collection, with no windrow payoff to soften it.
- **Peak and ending:** the intended peak is the tray emptying into the windrow and the ending is finished compost on a field; neither is reachable for flower culls today, so the current peak is the cost line. Remove shame from the cull itself.

## Juice and feedback moments

- **Route to compost** (level 2): the intended moment is the cull bunches shrinking while the windrow bar grows; reduced motion: instant numbers; sound: soft rustle, opt-in. It cannot fire until a compost route exists.
- **Disposal posted** (level 1): the ledger line appears with the amount and reason; reduced motion: same; sound: none. The tray shows `last disposal` (`florist-bench.tsx:335-339`), so the feedback arrives one visit late.
- **Donation blocked** (level 1): the disabled row shows the reason beside it; reduced motion: same; sound: none. There is no row to show it on.
- **Finished compost applied** (level 3): the field nutrient bars rise while the windrow empties (`manure-desk.tsx:613-618`); reduced motion: final bars; sound: none.

## Open questions

- Will players see the Cull tray before disposing, given it sits inside the Processing desk rather than on the farmstead map or the post-harvest screen?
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

- The finished-compost share, turn count, cure days and waste-duty amounts are engine calibration (`manure-plan.ts:180-182`, `waste-system.ts:107-119`); the UI displays them as published.
- Whether a flower-cull waste duty kind exists, and whether windrows may take flower feedstock, is an engine/catalog rule (`manure-storage.ts:126-148`).
- Food-safety soundness rules and donation eligibility are engine truth (`community.ts:226-265`); the UI only explains the outcome.
- Compost nutrient content and field application limits come from the soil systems.
