# Mixed flower + oilseed sunflower farmer (bunches and pounds) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/95-mixed-flower-oilseed-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine cleanly separates the ornamental `sunflower_flowers` from the oilseed `sunflower` with different units, channels and a bushel-only refusal, rotation history exists, and a sale wizard names the flower family; but the dashboard has no two-block board with unit badges, no channel router that shows which enterprise each buyer accepts, no inventory split and no two-column profit split, so the separation is enforced in the engine and invisible in the interface.

## What the prompt asks for

- Tell the two blocks apart at a glance: distinct crop, stand and lot identities, with both price sets visible.
- Keep ids honest: no generic sunflower id standing in for a cut flower, and every lot traceable to its block.
- Share the field and rotation fairly: both blocks write history, neither double-applies a penalty, and a tight sunflower sequence is warned before planting.
- Share labour without misbinding: one pool, visible contention, and a flower cut never silently bound as a grain harvest.
- Keep units separate: bunches for flowers, pounds or bushels for oilseed, integers only, and no bushel fallback converting a bunch lot.
- Keep channels separate: florist/direct for flowers, elevator or identity-preserved for sunflower, each rejecting the other enterprise's lot.
- Allocate profit honestly: each enterprise's cash, receivables, inventory and NAV shown separately.
- Repeat both cycles in one year and cross a year boundary without contaminating either.
- Every preview names the enterprise, unit, channel and price; every receipt repeats them with the lot prefix.
- A mismatched channel is disabled with a visible reason, and a lot with no published unit shows an unavailable state, never a bare number.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Two blocks with distinct crop, stage and unit | partial | partial | no | Field cards list crop and stage (`field-desk.tsx:19`); storage lots carry product, quantity and unit (`protocol.ts:1474-1520`); no two-block board and no unit badge on a field |
| No generic sunflower id for cut flowers | yes | yes | n/a | Separate catalog ids `sunflower` and `sunflower_flowers` (`schemas.ts:68`, `catalog/data/crops/sunflower_flowers.json:2`); separate flower handling class (`flower-contract.ts:16-23`) |
| Lot traceable to its block | partial | partial | no | Flower lots carry `FL-<order>` or a zone id with `cutNumber` (`crop-completion.ts:1581`, `crop-zones.ts:1406-1413`); the passport shows field and zone (`lot-quality.ts:418-427`); no enterprise prefix scheme or split view |
| Rotation history and a tight-sequence verdict | partial | partial | no | Rotation & calendar and timeline in the Crop desk (`crop-desk.tsx:1745,1921`); `rotationHint` warns continuous-crop risk (`crop-plan.ts:491-531`); not per block |
| Shared crew with contention and binding | partial | partial | no | Workforce panel lists workers with role and skill (`workforce-panel.tsx:52-100`); work orders show operator qualification and crew slots (`work-orders-desk.tsx:140-141,184-185`); shift and fatigue warnings (`worker-plan.ts:79-107`); no per-block binding |
| Units kept separate, mismatch refused | partial | yes | no | Sale wizard names the flower family (`grain-sale-wizard.tsx:19-36`); the bushel-only gate refuses flower lots (`market-sale-paths.ts:283-304`, `language.ts:300`); channel rows show no unit or enterprise (`grain-sale-wizard.tsx:250-262`) |
| Channels kept separate with a reason | partial | yes | no | Florist channel takes both flower crops (`markets.json:101-116`); oil crush and elevator take `sunflower` in lb (`:130-142`); `UNACCEPTED_GRADE` explains a grade refusal (`language.ts:331`); the picker does not say which enterprise a channel serves |
| Inventory split by enterprise | no | partial | no | Storage desk groups lots by storage class (`storage-desk.tsx:232-240`) and the lot list shows product and unit; no per-enterprise columns or cross-column tint |
| Profit split with a reconciling total | partial | yes | yes | Planned acreage by enterprise in the farm plan (`finance-desk.tsx:760-790`, `farm-plan-panel.ts:10-75`); flower enterprise budget (`finance-desk.tsx:1390-1429`); no two-column cash/receivable/inventory/NAV split |
| Warnings: tight sunflower sequence, flower lot to a grain channel, bushel on a bunch lot, crew contention | partial | partial | partial | Rotation hint (`crop-plan.ts:491-531`); bushel-only refusal is engine-side (`market-sale-paths.ts:283-304`); no pre-commit warning in the UI |
| Preview names enterprise, unit, channel and price | partial | partial | no | Generic preview (`action-dialog.tsx:435-505`); the sale wizard shows a lot, unit and quote ladder (`grain-sale-wizard.tsx:119-166`) but not the enterprise |
| Receipt with lot prefix, unit and enterprise | partial | partial | no | Generic receipt with money lines and a seal (`action-dialog.tsx:884-940`); no enterprise line |
| Empty state teaching the two-unit farm | no | n/a | n/a | No mixed-enterprise empty state |

Legend: yes = a player-facing surface covers the requirement; partial = something exists but misses state, preview or recovery; no = nothing player-facing exists; n/a = the mode has no such surface.

## Gaps

- **No two-block board.** Fields are rows in one Field desk (`field-desk.tsx:19`); nothing groups the flower block and the sunflower block as two enterprises with their own unit badges.
- **The unit is not on the decision surface.** The channel picker lists labels only (`grain-sale-wizard.tsx:250-262`), so a player cannot see that the florist takes bunches while the elevator and crush take pounds until a sale is refused.
- **No inventory split.** Lots sit in one storage list by class (`storage-desk.tsx:232-240`); a mis-filed lot has no wrong-column tint or enterprise column to catch it.
- **No two-column profit split.** Planned acreage by enterprise exists (`finance-desk.tsx:760-790`) and the flower budget exists (`:1390-1429`), but cash, receivables, inventory and NAV are never shown per enterprise with a reconciling total.
- **Crew binding is not visible per block.** The work orders show qualification and crew slots (`work-orders-desk.tsx:140-141,184-185`) but not which block each worker is bound to or when a flower cut is queued behind a sunflower harvest.
- **Rotation is field-level, not block-level.** `rotationHint` speaks of a previous crop (`crop-plan.ts:491-531`); the tight sunflower sequence warning is not tied to the block card.
- **A wrong-unit refusal is post-hoc.** The engine refuses (`market-sale-paths.ts:283-304`) and the code is explained (`language.ts:300`), but the UI never shows the correct channel before commitment.
- **No cross-block receipt.** A cut or harvest receipt does not repeat the enterprise, unit or lot prefix (`action-dialog.tsx:884-940`).

## Proposed UX

- **Two-block board (always visible):** two large cards side by side, each with crop name, a stripe pattern plus a unit badge (`bunches` / `lb`), the stage and a today's-numbers row (`10 bunches graded` / `18,400 lb in the bin`). A thin shared band between them reads `Shared: 24 ac rotation · 3 crew`.
- **Rotation strip:** a field timeline with both blocks' crops per year and a verdict chip per sequence, e.g. `sunflower after sunflower - penalty expected`, tapping through to the alternative crop list.
- **Shared crew panel:** one worker per row with the block and task they are bound to, `busy on sunflower harvest until 14:00`, and a queue line for the waiting flower cut.
- **Inventory split:** two columns with lot id, product, quantity, unit and grade; a lot that lands in the wrong column gets a cross-column tint and a `Move or re-grade` action. A missing unit reads `unit not published`, never a bare number.
- **Channel router:** buyer rows with the enterprise and unit they accept (`Florist - flower bunches`, `Elevator - sunflower lb`, `Crush - sunflower lb`); a mismatched lot is disabled with the reason in text and the matching channel one tap away.
- **Sell dialog:** the enterprise, the unit, the channel, the price and the shared-labour cost on one preview block, with the lot picked from the split rows by product and unit, never a typed id.
- **Profit split:** two columns for cash, receivables, inventory and NAV, a total row that reconciles, and a footnote naming any allocation rule the engine applies.
- **Empty state:** "Two blocks, two units. Plant one of each to see the split; the flower block sells by the bunch." with `Plant flower block` and `Plant sunflower block` as the two primaries.
- **Primary flow:** board -> pick a block -> action -> preview naming enterprise and unit -> confirm -> receipt with the lot and enterprise -> check the split.
- **Progressive disclosure:** the board and the next action stay visible; rotation, crew, inventory and profit are drawers.

## Data and server needs

- Add an enterprise discriminator to field, stand and lot rows (`flower` / `oilseed`) in the TurnContext rather than inferring it from crop string in the client.
- Publish per-enterprise cash, receivables, inventory value and NAV rows, or an explicit `combined` bucket with a note when the engine has no split.
- Publish the channel terms per channel and crop (unit, accepted grades, capacity, standing) from the catalog (`markets.json:101-142`) to the channel picker.
- Publish the crew binding per worker per order (block, task, until) from the scheduler.
- Project rotation history per block and the penalty verdict from the engine's rotation model.
- Keep `redactSeeds` unchanged.

## Accessibility

- Keyboard path: Farm desk -> block card -> action -> confirm, focus trapped and restored (`action-dialog.tsx:217`).
- No colour-only enterprise: each block has a name, a stripe pattern and a unit badge.
- Units with tabular figures everywhere: `10 bunches`, `18,400 lb`, `0.31/lb`.
- The two-block board has a list view for narrow screens; the rotation strip has a table toggle.
- Reduced motion stops block transitions; final numbers appear.
- 8th-grade copy; "oilseed", "identity-preserved", "bunch" and "rotation penalty" are explained on first use.
- At 360 px the board becomes the list view and the channel router stacks with no horizontal overflow; block actions and crew rows keep 44 px targets.

## Player mental model and learnability

- **Prerequisites:** two crops can share a farm but not a buyer; a unit tells you what you are selling; rotation matters.
- **Likely misconception:** that sunflower is "basically a flower" because it looks like one. The correction is the unit badges - bunches versus pounds - and the channel router that refuses the wrong lot.
- **First success:** both blocks planted with distinct lot identities visible in the inventory split.
- **Teaching order:** one block and its unit, then the second block and its different unit, then the shared crew, then channel rejections, then the profit split.
- **Safe practice:** practice mode; a sale is previewed; a plan can be edited before planting.

## Usability risks

- **The two blocks are confused** - prevention: names, stripes and unit badges everywhere; recovery: each lot's id and unit identify its enterprise.
- **A shared crew is assumed to work both at once** - prevention: the crew row shows one binding at a time; recovery: the queue with its wait.
- **A bushel fallback silently converts a bunch lot** - prevention: the unit is on every quantity and a mismatch is refused; recovery: an unavailable state with the nearest valid unit.
- **A shared cost is double-counted** - prevention: the profit split shows the allocation rule and a total that reconciles; recovery: the allocation detail.
- **A channel row is disabled with no reason** - prevention: the row keeps the buyer name and writes `takes sunflower lb only`; recovery: the matching channel is one tap away.
- **A missing unit reads as zero** - prevention: every quantity shows its unit or `unit not published`; recovery: the lot passport names the unit or the honest gap.

## Emotional experience and pacing

- **Before:** the pleasure of a plan with two engines.
- **During:** attentive switching, with a small satisfaction each time a channel accepts exactly the right lot.
- **After:** pride when both columns are positive; sharp concern when one is not.
- **Peak and ending:** the peak is a day when a flower bunch sale and a sunflower pound sale both settle; the ending is the two-column season recap. Remove confusion: one wrong-unit moment is one too many.

## Juice and feedback moments

- **Both blocks planted** (level 2): the two cards settle with their unit badges and lot identities; reduced motion: static cards; sound: a soft two-note pattern, opt-in.
- **Flower bunch sale settles** (level 2): the bunch ticket settles with the florist standing; reduced motion: final ticket; sound: a warm register tone, opt-in.
- **Sunflower load sold** (level 2): the weight ticket settles by the pound; reduced motion: final ticket; sound: a low grain chime, opt-in.
- **Year recap** (level 3, milestone): the two profit columns settle and the total reconciles; reduced motion: final columns; sound: quiet completion, opt-in.

## Open questions

- Should the two enterprises ever share a field in the same year, or is a block-per-enterprise the clearer teaching model?
- Does a unit badge alone prevent the "sunflower is a flower" confusion, or does it need a short explicit contrast?
- How should a shared crew's cost be allocated for the profit split to feel fair?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Each block's card shows its enterprise, unit and lot identity distinctly, without relying on colour.
- [ ] A lot's unit is shown on every quantity, and a mismatched channel is disabled with a reason.
- [ ] No bushel fallback can convert a bunch lot; a missing unit shows an honest unavailable state.
- [ ] Rotation history includes both blocks and shows a verdict for a tight sunflower sequence.
- [ ] A shared crew member shows one binding at a time and a wait estimate when contended.
- [ ] The profit split shows each enterprise separately and a total that reconciles.
- [ ] No raw tool name, JSON or id appears on the two-block board, inventory split or channel router; lots are picked by product and unit, buyers by enterprise.
- [ ] The desk is keyboard-complete with Escape and focus return, axe-clean (no serious/critical), and free of horizontal overflow at 360 px.
- [ ] A test names the separation rule: a sunflower lot can never settle through the florist channel and a flower lot can never settle by weight.

## Core dependencies (out of scope)

- Flower crop ids, lot-id namespaces, stem or bunch units and flower sale paths are catalog/engine truth (`flower-contract.ts:16-60`); the UI must not fabricate them.
- Sunflower yields, oilseed prices, rotation penalties and identity-preserved settlement are engine models (`markets.ts:300-320,377-380`).
- Shared-labour cost allocation and NAV buckets per enterprise are engine/scoring authority.
- If the engine has no separate flower NAV line, the profit split shows the combined line with an honest note rather than a fabricated split.
