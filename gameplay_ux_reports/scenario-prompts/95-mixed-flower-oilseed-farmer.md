# Mixed flower + oilseed sunflower farmer (bunches and pounds) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/95-mixed-flower-oilseed-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported — and the current tree has a stronger honesty hook than the earlier audit credited: the market desk now warns that "Quotes carry different units (for example per pound and per bunch); only prices with the same unit can be compared" (`src/_astro/src/components/game/market-desk.tsx:1196-1200`), work orders carry an `enterpriseId` badge (`src/_astro/src/components/game/work-orders-desk.tsx:121-123`), and buyer comparison shows lot, crop, quantity and unit (`:1282`). But there is no Two-block board, no Inventory split with lot prefixes, no Channel router that refuses the wrong enterprise, and no per-enterprise profit split. The units are visible on quotes and lots; the *separation* is not yet a designed experience.

## What the prompt asks for

- Tell a flower block and a sunflower oilseed block apart at a glance, with distinct identities and both price sets visible.
- Keep IDs honest: no generic sunflower id standing in for a cut flower; every lot traceable to its block.
- Share the field and rotation fairly: both blocks write history, no double rotation penalty, warn on a tight sunflower sequence.
- Share labour without misbinding: one pool, contention shown, no flower cut silently bound as a grain harvest.
- Keep units separate: bunches for flowers, pounds/bushels for oilseed, integers only, no bushel fallback converting a bunch lot.
- Keep channels separate: florist/direct for flowers, elevator/identity-preserved for sunflower, each rejecting the other lot.
- Allocate profit honestly: per-enterprise cash, receivables, inventory and NAV.
- Repeat both cycles in one year and cross a year boundary without contaminating either.
- Show a deal before commitment naming enterprise, unit, channel and price, with a wrong-channel refusal before commit.
- End cut, harvest, grade and sale in an in-dialog receipt naming the enterprise, lot prefix and unit.
- Keep a mismatched channel disabled with a visible reason and a missing unit labelled rather than zero.

## Current UX support

Legend: yes = a player-facing surface covers the requirement; partial = something exists but misses state, preview or recovery; no = nothing player-facing exists; n/a = the mode has no such surface.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Two-block board with unit badges | no | no | no | No enterprise-split board; stand card and Florist bench cover flowers only (`field-stand-card.tsx:575-593`, `florist-bench.tsx:148-204`) |
| IDs honest: lot traceable to block | partial | partial | no | Lot rows show `lotId`, crop, quantity, unit (`market-desk.tsx:1282`); no flower/oilseed namespace badge |
| Rotation strip for both blocks | partial | partial | no | Crop-plan/rotation tools exist; no two-block field timeline with verdict chips |
| Shared crew with one binding and contention | partial | partial | no | Work orders show enterpriseId, status, priority, due day, paused reason (`work-orders-desk.tsx:110-145`); no "busy on X until 14:00" binding |
| Units separate: bunches vs lb/bu, no fallback | partial | yes | no | Quote board warns different units cannot be compared (`market-desk.tsx:1196-1200`); lot rows carry unit (`:741,1282`) |
| Channels separate with rejections | partial | yes | partial | Buyer board with standing, blacklist, receivables (`market-desk.tsx:1288-1303`); no explicit enterprise/unit gate on each channel row |
| Profit split per enterprise | no | no | no | Finance desk has combined Cash/Debt/NAV chips and a flower enterprise panel (`finance-desk.tsx:1115-1122,1387-1429`); no two-column split |
| Deal before commitment names enterprise/unit/channel | partial | partial | no | Preview shows digest/before-after hash (`action-dialog.tsx:516-546`); no enterprise/unit block; some tools cannot be previewed (`:427-428`) |
| In-dialog receipt with lot prefix and enterprise | partial | partial | no | Generic receipt stage (`action-dialog.tsx:476-506`); no prefix/enterprise lines |
| Mismatched channel disabled with a reason | partial | partial | partial | Unit mismatch warning on quotes (`market-desk.tsx:1196-1200`); no per-channel disabled reason |
| Missing unit labelled, not zero | partial | partial | no | "unit not published" style gaps exist elsewhere (`finance-desk.tsx:1716`); lot picker shows unit when present |
| Keyboard, icon+word, units, 360 px | partial | partial | no | Focus trap/dialog semantics (`action-dialog.tsx:166,312-315`); glossary `bunch`, `grade`, test weight (`glossary.ts:121,864-868`) |

## Gaps

- **No Two-block board or Inventory split.** Nothing presents the two enterprises side by side with unit badges and lot prefixes; flower facts live on the stand card and Florist bench, oilseed facts in the generic grain market surfaces.
- **No Channel router.** The buyer board (`market-desk.tsx:1288-1303`) shows standing, blacklist and receivables but not "takes sunflower lb only" / "flower bunches only" with a one-tap correct channel.
- **No enterprise profit split.** The finance desk shows combined chips plus one flower enterprise panel (`finance-desk.tsx:1115-1122,1387-1429`); there is no cash/receivables/inventory/NAV split with a reconciling total.
- **No bushel-fallback guard visible.** The market desk warns about mixed units (`:1196-1200`) but nothing states that a bunch lot can never settle by weight; that rule is engine-side only.
- **Rotation and shared-labour contention are thin.** Work orders show enterpriseId and paused reasons (`work-orders-desk.tsx:121-145`) but no field timeline verdict or "busy until 14:00" binding.
- **Teaching gaps.** `glossary.ts` defines `bunch` and test weight (`:121,864-868`) but not "oilseed", "identity-preserved" or "rotation penalty"; `hints.ts:6-51` and `tutorial.ts` have no mixed-enterprise branch.
- **Receipt/Escape limits.** Escape only raises a dirty-discard prompt and returns in the receipt stage (`action-dialog.tsx:262-271`); dismissal relies on buttons.

## Proposed UX

- **One Farm desk Two-block board** as the single entry point: two large cards side by side, each with crop, coloured stripe *and* pattern, a unit badge (`bunches` / `lb`), stage, and today's numbers; a thin shared band between them shows shared field and crew. No new shell — reuse the stand card and market desk rows.
- **Inventory split:** two columns keyed by lot prefix and unit, with a cross-column tint if a lot ever lands in the wrong column. Reuse lot rows from `market-desk.tsx:1282` and add the prefix badge from the lot passport.
- **Channel router:** buyer rows carrying the enterprise and unit they accept, with a mismatched lot disabled in place and the reason in text ("takes sunflower lb only", "flower bunches only"); the matching channel is one tap away. Keep the mixed-unit quote warning (`:1196-1200`) as the trust anchor.
- **Rotation strip and Shared crew panel:** a field timeline with both blocks' crops per year and a verdict chip per sequence; one worker list with one binding at a time and a wait estimate when contended, reusing work-order status rows (`work-orders-desk.tsx:110-145`).
- **Profit split:** two columns for cash, receivables, inventory and NAV with a total that reconciles; if the engine has no separate flower NAV line, show the combined line with an honest note.
- **Primary flow:** Farm desk -> Two-block board -> choose block -> plant/cut/harvest/grade/sell -> Channel router checks unit -> receipt with prefix and enterprise -> update Inventory split and Profit split. AI cockpit gets a mixed-enterprise job view with codes.

## Data and server needs

- Project an `enterpriseId`/prefix/unit on every lot and work order (work orders already carry `enterpriseId`, `work-orders-desk.tsx:121-123`) so the board can group without client inference.
- Publish channel accepted enterprise + unit so the router can disable a wrong lot with a reason; keep the existing mixed-unit quote warning (`market-desk.tsx:1196-1200`).
- Publish a per-enterprise profit split or an honest "combined NAV only" marker; do not derive a flower share in the client.
- Publish rotation history for both blocks and a tight-sunflower verdict; keep `redactSeeds`.
- Surface no-raw-id discipline: lot rows currently show `lot.lotId` (`market-desk.tsx:1282`) — a named lot (crop/variety/prefix) should be the player-facing label.
- Add glossary entries for oilseed, identity-preserved and rotation penalty (`glossary.ts` lacks them; `bunch` and test weight exist at `:121,864-868`).

## Accessibility

- Keyboard path: Farm desk -> block card -> action -> Channel router -> receipt, focus trapped and restored (`action-dialog.tsx:166,282-284`), visible dismiss because Escape is gated (`:262-271`).
- No colour-only enterprise: each block has name, stripe pattern and unit badge; control names carry the block ("Sell flower lot", "Sell sunflower lot").
- Units with tabular figures: `10 bunches`, `18,400 lb`, `0.31/lb`; mixed-unit comparisons carry the warning text, never colour alone.
- At 360 px the Two-block board becomes a list view and the Channel router stacks with no horizontal overflow, 44 px block/crew controls, axe clean with a sale dialog open.

## Player mental model and learnability

- **Prerequisites:** two crops can share a farm but not a buyer; a unit tells you what you are selling; rotation matters.
- **Likely misconception:** sunflower is "basically a flower". Correction: unit badges plus the Channel router refusing the wrong lot, anchored by the quote warning (`market-desk.tsx:1196-1200`).
- **First success:** both blocks planted with distinct lot prefixes visible in the Inventory split.
- **Teaching order:** one block and unit, second block and different unit, shared crew, channel rejections, profit split.
- **Safe practice:** practice mode; a sale is previewed; a plan can be edited before planting.

## Usability risks

- **The two blocks are confused** - prevention: names, patterns and unit badges everywhere, never bare colour; recovery: each lot's prefix identifies its enterprise.
- **A shared crew assumed to work both at once** - prevention: one binding per worker row; recovery: queue with wait time.
- **A bushel fallback silently converts a bunch lot** - prevention: unit on every quantity and the mixed-unit warning (`market-desk.tsx:1196-1200`); recovery: honest unavailable state with nearest valid unit.
- **A shared cost double-counted** - prevention: profit split shows the allocation rule and a reconciling total; recovery: allocation detail.
- **A channel row disabled with no reason** - prevention: row keeps buyer name and writes the accepted unit; recovery: matching channel one tap away.
- **A missing unit read as zero** - prevention: unit or "unit not published" on every quantity; recovery: lot passport names the unit or the honest gap.

## Emotional experience and pacing

- **Before:** the pleasure of a plan with two engines.
- **During:** attentive switching, a small satisfaction each time a channel accepts exactly the right lot.
- **After:** pride when both columns are positive; sharp concern when one is not.
- **Peak and ending:** a day where a flower bunch sale and a sunflower pound sale both settle; the ending is the two-column recap. Remove confusion: one wrong-unit moment is one too many.

## Juice and feedback moments

- **Both blocks planted** (level 2): cards settle with unit badges and prefixes; reduced motion: static cards; sound: soft two-note pattern, opt-in.
- **Flower bunch sale settles** (level 2): bunch ticket settles with florist standing; reduced motion: final ticket; sound: warm register tone, opt-in.
- **Sunflower load sold** (level 2): weight ticket settles by the pound; reduced motion: final ticket; sound: low grain chime, opt-in.
- **Year recap** (level 3, milestone): two profit columns settle and the total reconciles; reduced motion: final columns; sound: quiet completion, opt-in.

## Open questions

- Should the two enterprises ever share a field in the same year, or is a block-per-enterprise the clearer teaching model?
- Does a unit badge alone prevent the "sunflower is a flower" confusion, or does it need an explicit contrast?
- How should a shared crew's cost be allocated for the profit split to feel fair?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Each block card shows enterprise, unit and lot prefix without relying on colour.
- [ ] A lot's unit is on every quantity and a mismatched channel is disabled with a reason.
- [ ] No bushel fallback converts a bunch lot; a missing unit shows an unavailable state.
- [ ] Rotation history includes both blocks with a verdict for a tight sunflower sequence.
- [ ] A shared crew member shows one binding at a time and a wait estimate when contended.
- [ ] The profit split shows each enterprise and a reconciling total, or an honest combined-NAV note.
- [ ] Lots are picked by named prefix/crop, not a typed id (`market-desk.tsx:1282` shows a raw id today).
- [ ] Each preview names enterprise, unit, channel and price and the receipt repeats them with the prefix.
- [ ] The desk is keyboard-complete with a visible dismiss, axe-clean, and free of horizontal overflow at 360 px.
- [ ] A test names the separation rule: a sunflower lot never settles through the florist channel and a flower lot never settles by weight.

## Core dependencies (out of scope)

- Flower crop ids, lot-id namespaces, stem/bunch units and flower sale paths are catalog/engine truth; the UI must not fabricate them.
- Sunflower yields, oilseed prices, rotation penalties and identity-preserved settlement are engine models.
- Shared-labour cost allocation and per-enterprise NAV buckets are engine/scoring authority; absent a separate flower NAV line the split shows a combined line with a note.
- Channel acceptance gates and the no-bushel-fallback rule are engine authority; the UI shows the refusal, not a workaround.
