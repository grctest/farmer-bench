# Cut-flower farmer (annual repeat-cut bunch enterprise) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/92-flower-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - repeat-cut windows and counters, state-derived florist grades, vase-life decay, a cooler gate, florist demand settlement and a flower-enterprise budget all exist in the engine and are reachable through Manual tools, but there is no Flower desk, stand card, cut panel, grading/cooler panel or florist channel panel in Guided Farm.

## What the prompt asks for

- Discover a bloom-capable crop, its sale unit (stems or bunches), cooling ability, buyers and next step before buying seed or plugs.
- Establish the stand honestly: order seed or plugs, raise and plant transplants, and see acreage, unit and expected first bloom.
- Tend the bloom: scout, spray with label and re-entry, irrigate, manage the greenhouse, and see flowering stage and heat sensitivity change quality.
- Cut repeatedly: each cut mints its own lot with its own labour and energy, and the stand stays open for the next cut.
- Grade, bunch and cool: stems into graded bunches, shelf life ticking down in the cooler, spoilage visible once.
- Sell to florists: a direct ticket with buyer standing, capacity, grade and a settled price that ignores a typed price.
- Close the year with a recap that separates "the enterprise works" from "it made money".

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Stand card: bloom stage, cuts taken, next cut window | no | partial | partial | `flowerCutting` is published per field (`src/farmbench/engine/observe-views.ts:2798-2812`, `src/farmbench/engine/observe.ts:1150-1156`) but no client module reads it (grep of `src/_astro/src` finds only the finance panel); the harvest gate uses the same cycle (`src/farmbench/tools/registry-work-order-harvest.ts:279-298`) |
| Crop guide: bloom stage, unit, heat sensitivity, expected cuts, shelf life | no | partial | partial | `get_crop_guide` exists (`src/farmbench/tools/registry/observability.ts:1676`); cut windows and 4 cuts/year live in the catalog (`src/farmbench/catalog/data/crops/cut_flowers.json`); no flower-specific guide layout |
| Establish the stand: seed or plugs, transplants, stand-created feedback | partial | partial | no | Flower seed and plug products exist (`src/farmbench/catalog/data/products/seed.json:246-278`); the generic `plant` action (`src/_astro/src/game/action-catalog.ts:44-54`) has no bloom date or unit badge; `raise_transplants`/`plant_transplants` are Manual-only (`src/farmbench/tools/registry/crop-animal-expansion.ts:845-920`) |
| Tend: scout, spray with label/REI, irrigate, greenhouse | partial | partial | partial | Generic `scout`/`spray`/`irrigate` actions (`src/_astro/src/game/action-catalog.ts:106-134`); bloom-spray hive warning only inside pest triage (`src/_astro/src/components/game/pest-triage-wizard.tsx:27,194-199`); greenhouse has a tool (`src/farmbench/tools/registry/greenhouse.ts:44`) but no desk surface |
| Cut the stand repeatedly, each cut a lot with labour | no | partial | partial | Flower gate plus `FL-<order>` lot mint (`src/farmbench/tools/registry-work-order-harvest.ts:279-298`, `src/farmbench/engine/crop-completion.ts:1535`); per-cut labour posting (`src/farmbench/engine/crop-completion.ts:1519-1526,1630-1650`); no cut panel or "stand remains open" copy |
| Grade, bunch and cool | no | partial | partial | Harvest grade ladder (`src/farmbench/engine/flower-quality.ts:55-79`); `hold_flowers` inside `manage_storage` (`src/farmbench/tools/registry/storage.ts:1749-1810`); cooler gate (`src/farmbench/engine/infrastructure-assets.ts:435-475`); no grading panel |
| Shelf life and spoilage visible once | no | partial | partial | `vaseLifeDaysRemaining` is projected (`src/farmbench/engine/observe-views-slices.ts:171,215`) but unrendered; Night expiry notices are recorded (`src/farmbench/engine/flower-enterprise.ts:951-1018`); storage desk shows a generic lot list (`src/_astro/src/components/game/storage-desk.tsx:83-130`) |
| Sell to florists: standing, capacity, settled price | partial | yes | partial | `settle_florist_demand` (`src/farmbench/tools/registry/diversification.ts:597-640`) and the `florist` action card (`src/_astro/src/game/action-catalog.ts:886-892`); `florist_direct` channel with accepted grades (`src/farmbench/catalog/data/markets/markets.json:101-116`); no standing or order-window panel |
| Enterprise budget and year recap | yes | yes | yes | Finance desk "Flower enterprise" panel (`src/_astro/src/components/game/finance-desk.tsx:727-766`); `get_flower_enterprise_budget` (`src/farmbench/tools/registry/diversification.ts:563-595`); no per-enterprise season recap |
| Warnings: window closing, heat, spray in bloom, cooler full, shelf under 2 days | partial | partial | partial | Flowering-heat alert (`src/farmbench/engine/observe-alerts.ts:1262-1270`); cooler full/unserviceable alerts (`src/farmbench/engine/observe-alerts.ts:2448-2477`); generic harvest suggestion (`src/_astro/src/game/suggestions.ts:105-121`) |
| Keyboard path, units, no colour-only state, reduced motion, plain copy | partial | partial | no | Generic dialog focus trap (`src/_astro/src/components/game/action-dialog.tsx:52`); no flower glossary terms (`src/_astro/src/game/glossary.ts:12-480`); no flower codes in `language.ts` (`src/_astro/src/game/language.ts:3-40`) |

Legend: yes = fully supported for that mode; partial = some support with a named gap; no = not supported.

## Gaps

- There is no Flower desk and no flower-desk component in `src/_astro/src/components/game/`; the only flower-specific surface is the finance panel (`finance-desk.tsx:727-766`).
- `flowerCutting` (cuts taken, expected cuts, GDD to next cut) and `vaseLifeDaysRemaining` reach the client payloads but are dead data; no `game/*-plan.ts` reader exists.
- The finance panel shows revenue, cost, margin and settled/cap bunches, but drops the published cost stack (labour, cooler, packing, cull loss) and headroom that `FlowerEnterpriseObservation` already carries (`src/farmbench/engine/flower-enterprise.ts:191-205`); `FlowerEnterpriseView` also omits them (`src/_elysia/app/src/protocol.ts:1105-1123`).
- A cut can be booked only through the generic harvest action; nothing tells the player this is cut 2 of 4 or that the stand stays open, and no cut preview shows expected stems, grade band or labour.
- `hold_flowers` is buried under More tools -> `manage_storage` with a free-text `action`; the cooler strip, slots, energy and condition have no UI.
- Sale of a flower lot is gated on a serviceable cooler (`src/farmbench/tools/registry/market-channels.ts:761-775`), and a missing cooler surfaces as `COOLING_REQUIRED` with no flower-specific explanation or path.
- The florist action card shows no standing, order window, accepted grade, capacity or estimate-versus-settled price; `settle_florist_demand` silently culls unsold supply (`src/farmbench/engine/flower-enterprise.ts:540-640`).
- No flower terms exist in the glossary or hints, and flower codes (`COOLING_REQUIRED`, `COOLER_FULL`, `QUALITY_REFUSED`, `FLOWER_BUNCH_ONLY`) fall through to the generic `explainCode` humanizer (`src/_astro/src/game/language.ts:34-40`).

## Proposed UX

- **Flower desk** as one tab on the existing Farm Office desk family, not a new shell: a stand list on the left, a selected-stand workspace on the right, collapsed to the stand card until the player opens a panel.
- **Stand card (always visible):** crop name with a small bloom icon, a growth bar to flowering, `Cuts 1 of 4`, `Next window 12 Jul - 20 Jul`, grade trend as `A -> B` with a word, and chips `Heat`, `Pest`, `Dry` (icon + word, never colour only). A secondary line links to the cooler and the florist headroom.
- **Cut panel:** stand fraction slider, `Expected 1,240 stems -> 124 bunches`, grade distribution as a three-segment bar with a table toggle, crew hours, energy, and a primary `Cut (2 of 4)` button. The confirm copy states "The stand stays open; next cut window opens in 9 days" and shows the minted lot id.
- **Grading & cooler panel:** raw lots on the left with stems, grade and vase life; graded bunches on the right with grade, bunch count and days remaining; a cooler strip with `42 of 60 bunches`, energy today, and condition. Amber under two days, with `Sell`, `Cool` and `Cull` inline.
- **Florist channel panel:** one row per buyer with a standing band (`Preferred`, `Standard`, `Paused`), open delivery window, accepted grades, quantity it will take, and `about 4.10/bunch` marked as an estimate. The sale ticket repeats grade, bunches, buyer and the engine-settled price with a `set by the market` note.
- **Bloom timeline:** a horizontal season strip with the four cut windows, cuts completed, and projected regrowth; a text summary below it for screen readers and reduced motion.
- **Empty state:** "No stand yet. The Shop sells cut-flower seed or plugs; a bloom crop is cut more than once in a season." with `Shop seed` as the only primary.
- **Primary flow:** open Flower desk -> read stand card -> open Cut -> review stems, grade band, labour and cut number -> confirm -> see the new lot and the cut counter tick -> open Grading & cooler -> cool -> open Florist -> read standing and headroom -> settle -> read the ticket.

## Data and server needs

- Extend `FlowerEnterpriseView` (`src/_elysia/app/src/protocol.ts:1105-1123`) with `labourCents`, `coolerCents`, `packingCents`, `cullLossCents`, `headroomBunches` and per-crop `cuts` so the finance panel can show the cost stack and the florist panel can show headroom.
- Add a bounded `DeskViews.flower` slice in `src/_elysia/app/src/protocol.ts:931-963`, built in `src/_elysia/app/src/sessions/observation.ts` from the field `flowerCutting` block plus stand stage, cut windows, grade trend and cooler id, capped per farm.
- Publish per-lot `vaseLifeDaysRemaining`, flower grade and cooler id on the storage desk lots (already typed at `src/farmbench/engine/observe-views-slices.ts:171,215`) and render them in the lot passport.
- Add a cooler structure view: bunch capacity, held bunches, energy, condition and serviceability, from `flowerCoolerStructures` and `flowerCoolingGate` (`src/farmbench/engine/infrastructure-assets.ts:390-475`).
- Publish florist standing, delivery window, accepted grades and a price band per flower crop; keep the settled price engine-owned (`marketPriceForLot` inside `settleFloristDemand`, `src/farmbench/engine/flower-enterprise.ts:530-560`).
- Surface the existing Night notices (`FLOWER_EXPIRY_DEADLINE`, `FLOWER_EXPIRED`, `FLOWER_SETTLEMENT`, `src/farmbench/engine/flower-enterprise.ts:1000-1018`) in the inbox with the lot id and an enabling action.
- Keep `redactSeeds` unchanged (`src/_elysia/app/src/sessions/observation.ts:69-91`); the demand cap is already a published number, not a seed.

## Accessibility

- Keyboard path: Flower desk -> stand list -> Cut panel -> Review -> Confirm, with focus trapped in the cut dialog and restored to the Cut button (`useFocusTrap` already exists, `src/_astro/src/components/game/action-dialog.tsx:52`).
- No colour-only state: bloom stage, heat, pest, grade and shelf life each carry an icon and a word; the grade bar has a table toggle.
- Units everywhere with tabular figures: `1,240 stems`, `124 bunches`, `4.10/bunch`, `6 days shelf life`, `12 Jul`.
- The bloom timeline has a text summary; the cooler strip exposes `held / capacity` as text, not just a fill.
- Reduced motion stops the bloom-bar fill, petal drift and count-ups; final numbers appear immediately.
- 8th-grade copy; add glossary entries for bunch, bloom window, grade band, vase life, standing and cull, explained on first use.

## Player mental model and learnability

- **Prerequisites:** flowers are grown, cut, and sold as stems or bunches; buyers pay different prices; cut flowers do not last forever.
- **Likely misconception:** that a cut ends the stand the way a grain harvest ends a field. The correction is the cut panel's explicit `stand stays open` and the timeline's regrowth marker.
- **First success:** the first cut that mints a lot and grades into at least one sellable bunch.
- **Teaching order:** the stand and bloom window, then cut and grade, then cool and sell, then repeat cuts, then heat and pest management.
- **Safe practice:** practice mode; a cut is previewed with stems, grade band and labour; a sale is inspectable; the first stand is small.

## Usability risks

- **The first cut is read as the harvest** - prevention: the cut preview says `Cut 1 of up to 4 this season`; recovery: the timeline shows the remaining windows and the stand card keeps the counter.
- **Stems are read as bunches** - prevention: every number names its unit and the grading step shows `1,240 stems -> 124 bunches`; recovery: the lot passport shows both.
- **Shelf life is forgotten in the cooler** - prevention: days remaining are on every bunch row and turn amber under two; recovery: an inline `Sell` or `Cull`.
- **A typed price is assumed to settle** - prevention: the price field is read-only with `set by the market`; recovery: the ticket shows the settled price and the grade behind it.

## Emotional experience and pacing

- **Before:** quiet anticipation - the first green rows and the first bud.
- **During:** attentive, hands-on rhythm: cut, grade, cool, sell, again.
- **After:** satisfaction when a florist order fills; a small pang when a cull is needed.
- **Peak and ending:** the peak is the first fully sold cut; the ending is the last cut of the season and the enterprise recap. Remove the treadmill feeling by showing what changed since the last cut (grade trend, vase life, headroom).

## Juice and feedback moments

- **First bloom** (level 3): the stand card's bar fills and the bloom window opens with a soft petal drift; reduced motion: a static `In bloom` chip; sound: a gentle chime, opt-in.
- **Cut complete** (level 2): stems count into the raw lot and the cut counter ticks to 2; reduced motion: final numbers; sound: a snip, opt-in.
- **Bunches graded** (level 2): the grade bar settles and shelf-life chips appear; reduced motion: static chips; sound: none.
- **Florist sale settles** (level 3): the ticket lines settle and the standing badge nudges up; reduced motion: final ticket; sound: a warm register tone, opt-in.

## Open questions

- Does a student feel the difference between cutting a stand and harvesting a field, or does it need a separate verb and animation?
- Is the stem-to-bunch conversion a good teaching moment, or does it obscure the economics?
- Should grade be shown first as a letter, a percentage, or a price band?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The stand card shows bloom stage and the next cut window before the first cut.
- [ ] A cut preview states that the stand remains open and which cut number this is.
- [ ] Stems and bunches are always labelled with their unit, and the conversion is shown.
- [ ] Each cut mints a lot with provenance and its own labour charge.
- [ ] Graded bunches show days of shelf life remaining, and spoilage happens once with a notice.
- [ ] A sale ticket shows grade, quantity, buyer standing and the engine-settled price; a typed price never settles.
- [ ] Each stage (orientation, establishment, bloom, first cut, repeat cuts, grading, sale) has a player-facing surface with an enabling action.

## Core dependencies (out of scope)

- Whether the catalog carries flower crop ids, stem or bunch units, a cooler asset and a florist channel is engine/catalog truth; the UI shows what exists and an honest "not available" state for what does not.
- Grade tables, vase-life days, bloom fractions, heat sensitivity and channel prices are engine models; the UI displays their output.
- Repeat-cut regrowth rules and per-cut labour are engine authority.
- If the engine cannot publish an expected price before a sale, the ticket shows "price at settlement" rather than an estimate.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-14-scenario-personas-enterprises.md`): flower stand/lot detail; unified sale-gate banner across livestock/milk/flower/grain; workspace tabs; ~75 code sentences.
- **Still open:**
  - There is no Flower desk and no flower-desk component in `src/_astro/src/components/game/`; the only flower-specific surface is the finance panel (`finance-desk.tsx:727-766`).
  - `flowerCutting` (cuts taken, expected cuts, GDD to next cut) and `vaseLifeDaysRemaining` reach the client payloads but are dead data; no `game/*-plan.ts` reader exists.
  - The finance panel shows revenue, cost, margin and settled/cap bunches, but drops the published cost stack (labour, cooler, packing, cull loss) and headroom that `FlowerEnterpriseObservation` already carries (`src/farmbench/engine/flower-enterprise.ts:191-205`); `FlowerEnterpriseView` also omits them (`src/_elysia/app/src/protocol.ts:1105-1123`).
  - A cut can be booked only through the generic harvest action; nothing tells the player this is cut 2 of 4 or that the stand stays open, and no cut preview shows expected stems, grade band or labour.
  - `hold_flowers` is buried under More tools -> `manage_storage` with a free-text `action`; the cooler strip, slots, energy and condition have no UI.
  - Sale of a flower lot is gated on a serviceable cooler (`src/farmbench/tools/registry/market-channels.ts:761-775`), and a missing cooler surfaces as `COOLING_REQUIRED` with no flower-specific explanation or path. - likely addressed - verify
  - The florist action card shows no standing, order window, accepted grade, capacity or estimate-versus-settled price; `settle_florist_demand` silently culls unsold supply (`src/farmbench/engine/flower-enterprise.ts:540-640`).
  - No flower terms exist in the glossary or hints, and flower codes (`COOLING_REQUIRED`, `COOLER_FULL`, `QUALITY_REFUSED`, `FLOWER_BUNCH_ONLY`) fall through to the generic `explainCode` humanizer (`src/_astro/src/game/language.ts:34-40`).
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
