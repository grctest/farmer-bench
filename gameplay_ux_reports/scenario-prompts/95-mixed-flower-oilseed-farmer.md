# Mixed flower + oilseed sunflower farmer (bunches and pounds) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/95-mixed-flower-oilseed-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine already separates ornamental flower ids (`cut_flowers`, `sunflower_flowers`, bunch) from oilseed sunflower (`sunflower`, lb), refuses a bunch-to-mass path and routes each to its own channels, but Guided Farm has no Two-block board, inventory split, channel router, shared-crew contention view or two-enterprise profit split.

## What the prompt asks for

- Tell the two blocks apart at a glance, with distinct crop, stand and lot identities and both price sets visible.
- Keep IDs honest: no generic sunflower id standing in for a cut flower, every lot traceable to its block.
- Share the field and rotation fairly, warn on a tight sunflower sequence, and never double-apply a rotation penalty.
- Share one labour pool without misbinding: a flower cut is never silently bound as a grain harvest.
- Keep units separate: bunches for flowers, pounds or bushels for oilseed, integers only, no bushel fallback converting a bunch lot.
- Keep channels separate: florist/direct for flowers, elevator or identity-preserved for sunflower, each rejecting the other's lot.
- Allocate profit honestly per enterprise across cash, receivables, inventory and NAV.
- Repeat both cycles and cross a year boundary without contaminating either.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Two-block board with enterprise, unit and stage | no | partial | partial | Separate crop ids and yield units (`src/farmbench/catalog/data/crops/sunflower.json`, `sunflower_flowers.json`, `cut_flowers.json`); the field desk lists fields generically (`src/_astro/src/components/game/field-desk.tsx:12-14`); no block cards or unit badges |
| Honest IDs and lot identity | partial | partial | partial | Flower lots mint `FL-<order>` (`src/farmbench/engine/crop-completion.ts:1535`); every lot carries `productId`; `isFlowerCropId` gates the flower enterprise (`src/farmbench/engine/flower-contract.ts:67-82`); no enterprise badge in the UI |
| Rotation strip with a verdict | partial | partial | partial | Rotation is a crop-plan concern (`src/_astro/src/game/glossary.ts:57-63`); field history is on the crop desk (`src/_astro/src/game/desk-views.ts:6`); no two-block timeline or tight-sequence chip |
| Shared crew without misbinding | partial | partial | partial | `assign-task` action (`src/_astro/src/game/action-catalog.ts:460-466`); crew and carry-over plans (`src/_astro/src/game/crew-plan.ts`, `src/_astro/src/game/carryover-plan.ts`); no contention view or block binding |
| Separate units, no bushel fallback | partial | yes | partial | Lots carry `unit`; `flowerLotMassPathRefusal` returns `FLOWER_BUNCH_ONLY` (`src/farmbench/engine/flower-enterprise.ts:47-74`); channel `unit_by_crop` (`src/farmbench/catalog/data/markets/markets.json:69,94`); the UI shows a generic unit string |
| Separate channels | partial | yes | partial | `florist_direct` accepts only flower ids (`src/farmbench/catalog/data/markets/markets.json:101-116`); sunflower takes `sunflower` in lb (`:135-142`); the market desk renders generic buyer rows (`src/_astro/src/components/game/market-desk.tsx:39-45`) |
| Profit split per enterprise | partial | partial | partial | A flower-enterprise panel exists (`src/_astro/src/components/game/finance-desk.tsx:727-766`) beside general finance; no per-enterprise cash, receivables, inventory and NAV columns or allocation rule |
| Shared cost allocation and reconciliation | no | no | no | No allocation rule or reconciling total anywhere; the flower budget is one aggregate (`src/farmbench/engine/flower-enterprise.ts:777-910`) |
| Year-boundary recap of both enterprises | partial | partial | partial | Season recap components exist (`src/_astro/src/components/game/season-recap.tsx`); no two-enterprise split or contamination check |
| Warnings: tight rotation, wrong channel, bushel on a bunch lot, crew contention | partial | partial | partial | Generic rotation and pest alerts; the wrong-unit refusal is a code (`FLOWER_BUNCH_ONLY`) with no flower copy (`src/_astro/src/game/language.ts:3-40`) |
| Keyboard path, units, no colour-only enterprise, reduced motion, plain copy | partial | partial | no | Generic focus-trapped dialog (`src/_astro/src/components/game/action-dialog.tsx:52`); no oilseed, identity-preserved, bunch or rotation-penalty glossary entries (`src/_astro/src/game/glossary.ts:12-480`) |

Legend: yes = fully supported for that mode; partial = some support with a named gap; no = not supported.

## Gaps

- No Two-block board exists; a player cannot see the flower block and the sunflower block side by side with unit badges.
- Lot identity has an `FL-` prefix for flowers but no visible enterprise tag on the lot passport (`get_lot_provenance` returns product and lineage, `src/farmbench/tools/registry/quotes.ts:616-670`).
- No inventory split view: the storage desk is one list (`src/_astro/src/components/game/storage-desk.tsx:83-130`), so a wrong-column lot would not be visibly wrong.
- No channel router: the market desk does not show which enterprise and unit each buyer accepts, and a mismatch surfaces as a raw code.
- No shared-crew panel: worker binding and contention are hidden in the generic workforce and task forms.
- No profit split with an allocation rule; the flower enterprise panel and general finance are adjacent but never reconcile.
- `FLOWER_BUNCH_ONLY` and related unit refusals have no player-facing text (`src/_astro/src/game/language.ts:3-40`).

## Proposed UX

- **Farm desk, Two-block board:** two large cards side by side. Flower block: crop name, a striped stripe, badge `bunches`, stage, `today: 320 stems cut, 32 bunches, 10 sold`. Sunflower block: badge `lb`, stage, `today: 18,400 lb harvested, 0 sold`. A thin shared band between them reads `Shared: crew 6, field 40 ac, rain 4 mm`.
- **Unit badges everywhere:** every quantity in the app carries its unit; a lot card shows `FL-2201 · 32 bunches · florist_a` or `L-2204 · 18,400 lb · No. 2`.
- **Rotation strip:** a field timeline with both blocks' crops per year and a verdict chip `Sunflower after sunflower: penalty expected` with an `Alternative crop` action.
- **Shared crew panel:** one row per worker with a single binding `Ana - sunflower harvest until 14:00`; contention shows `Flower cut queued 4 h` with a `Reassign` action.
- **Inventory split:** two columns with lot prefix, quantity, unit and grade; a cross-column tint and a `Wrong column?` flag if a lot lands in the other enterprise.
- **Channel router:** buyer rows with enterprise and unit; a mismatched lot is disabled with `The florist takes flower bunches, not sunflower pounds` and the correct channel link.
- **Profit split:** two columns plus a total row for cash, receivables, inventory and NAV, with the allocation rule stated in one line and a `Reconciles to finance` check.
- **Empty state:** "Two blocks, two units. Plant one of each to see the split; the flower block sells by the bunch."
- **Primary flow:** open the board -> plant one block -> see its unit badge and lot prefix -> plant the second -> watch the split populate -> cut flowers -> sell to the florist -> harvest sunflower -> sell by weight -> open the channel router on a mismatch -> read the reason -> open the profit split -> read both columns and the reconciled total.

## Data and server needs

- Enterprise tags on inventory lots and on the storage desk view (flower vs oilseed), plus a per-enterprise quantity and value roll-up.
- Per-enterprise cash, receivables, inventory and NAV buckets, or an honest combined line with a note where the engine has no separate flower NAV bucket.
- A shared-cost allocation rule published as data, with a reconciling total.
- Channel-to-enterprise and channel-to-unit mapping from `markets.json` so the router can disable a mismatched lot with a reason.
- Rotation history per block with a penalty verdict from the crop-plan state.
- Crew binding per worker per block and a wait estimate, from the workforce state.
- Keep `redactSeeds` unchanged (`src/_elysia/app/src/sessions/observation.ts:69-91`).

## Accessibility

- Keyboard path: Farm desk -> block card -> action -> Review -> Confirm, with focus trapped and restored (`useFocusTrap`, `src/_astro/src/components/game/action-dialog.tsx:52`).
- No colour-only enterprise: each block has a name, a stripe pattern and a unit badge, not just a colour.
- Units always with tabular figures: `10 bunches`, `18,400 lb`, `0.31/lb`.
- The two-block board collapses to a list on narrow screens; the rotation strip has a table toggle.
- Reduced motion stops block transitions; final numbers appear.
- 8th-grade copy; glossary entries for oilseed, identity-preserved, bunch and rotation penalty on first use.

## Player mental model and learnability

- **Prerequisites:** two crops can share a farm but not a buyer; a unit tells you what you are selling; rotation matters.
- **Likely misconception:** that sunflower is "basically a flower" because it looks like one. The correction is the unit badges - bunches versus pounds - and the channel router that refuses the wrong lot.
- **First success:** both blocks planted with distinct lot prefixes visible in the inventory split.
- **Teaching order:** one block and its unit, then the second block and its different unit, then the shared crew, then the channel rejections, then the profit split.
- **Safe practice:** practice mode; a sale is previewed; a plan can be edited before planting.

## Usability risks

- **The two blocks are confused** - prevention: names, stripes and unit badges everywhere, never a bare colour; recovery: each lot's prefix identifies its enterprise.
- **A shared crew is assumed to work both at once** - prevention: the crew row shows one binding at a time; recovery: the queue with wait time.
- **A bushel fallback silently converts a bunch lot** - prevention: the unit is on every quantity and a mismatch is refused; recovery: an unavailable state with the nearest valid unit.
- **A shared cost is double-counted** - prevention: the profit split shows the allocation rule and a total that reconciles; recovery: the allocation detail.

## Emotional experience and pacing

- **Before:** the pleasure of a plan with two engines.
- **During:** attentive switching, with a small satisfaction each time a channel accepts exactly the right lot.
- **After:** pride when both columns are positive; a sharp concern when one is not.
- **Peak and ending:** the peak is a day where a flower bunch sale and a sunflower pound sale both settle; the ending is the two-column season recap. Remove confusion: one wrong-unit moment is one too many.

## Juice and feedback moments

- **Both blocks planted** (level 2): the two cards settle with their unit badges and lot prefixes; reduced motion: static cards; sound: a soft two-note pattern, opt-in.
- **Flower bunch sale settles** (level 2): the bunch ticket settles with the florist standing; reduced motion: final ticket; sound: a warm register tone, opt-in.
- **Sunflower load sold** (level 2): the weight ticket settles by the pound; reduced motion: final ticket; sound: a low grain chime, opt-in.
- **Year recap** (level 3): the two profit columns settle and the total reconciles; reduced motion: final columns; sound: quiet completion, opt-in.

## Open questions

- Should the two enterprises ever share a field in the same year, or is a block-per-enterprise the clearer teaching model?
- Does a unit badge alone prevent the "sunflower is a flower" confusion, or does it need a short explicit contrast?
- How should a shared crew's cost be allocated for the profit split to feel fair?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Each block's card shows its enterprise, unit and lot prefix distinctly, without relying on colour.
- [ ] A lot's unit is shown on every quantity, and a mismatched channel is disabled with a reason.
- [ ] No bushel fallback can convert a bunch lot; a missing unit shows an honest unavailable state.
- [ ] Rotation history includes both blocks and shows a verdict for a tight sunflower sequence.
- [ ] A shared crew member shows one binding at a time and a wait estimate when contended.
- [ ] The profit split shows each enterprise separately and a total that reconciles.
- [ ] Each stage (orientation, IDs, rotation, shared labour, units, channels, profit) has a player-facing surface with an enabling action.

## Core dependencies (out of scope)

- Flower crop ids, lot-id namespaces, stem or bunch units and flower sale paths are catalog/engine truth; the UI must not fabricate them.
- Sunflower yields, oilseed prices, rotation penalties and identity-preserved settlement are engine models.
- Shared-labour cost allocation and NAV buckets per enterprise are engine/scoring authority.
- If the engine has no separate flower NAV line, the profit split shows the combined line with an honest note rather than a fabricated split.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-14-scenario-personas-enterprises.md`): flower stand/lot detail; unified sale-gate banner across livestock/milk/flower/grain; ~75 code sentences.
- **Still open:**
  - No Two-block board exists; a player cannot see the flower block and the sunflower block side by side with unit badges.
  - Lot identity has an `FL-` prefix for flowers but no visible enterprise tag on the lot passport (`get_lot_provenance` returns product and lineage, `src/farmbench/tools/registry/quotes.ts:616-670`).
  - No inventory split view: the storage desk is one list (`src/_astro/src/components/game/storage-desk.tsx:83-130`), so a wrong-column lot would not be visibly wrong.
  - No channel router: the market desk does not show which enterprise and unit each buyer accepts, and a mismatch surfaces as a raw code.
  - No shared-crew panel: worker binding and contention are hidden in the generic workforce and task forms.
  - No profit split with an allocation rule; the flower enterprise panel and general finance are adjacent but never reconcile.
  - `FLOWER_BUNCH_ONLY` and related unit refusals have no player-facing text (`src/_astro/src/game/language.ts:3-40`).
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
