# Minimum-input flower farmer (low-cost cut-stem min/max) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/93-minimum-input-flower-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Needs core work - cheap seed, hand-cut labour, stress-driven grade and lot shelf life exist, but there is no Frugal plan card, no compare baseline, no saved-versus-lost ledger, and a flower lot cannot be sold without a serviceable cooler, so the persona's central "hold frugally" path is blocked by the engine.

## What the prompt asks for

- See the cheapest eligible seed, the stand's quality state, which inputs can be skipped and what the next step costs before spending.
- Establish cheaply: direct-seed instead of plugs, with seed deposit, short fill and unit shown.
- Skip spray and fertilizer on purpose, scout instead, and watch pest pressure, quality and heat stress actually respond.
- Cut by hand with owner hours, fatigue and a real per-cut labour charge.
- Grade lean with little or no postharvest line and see the grade that results.
- Hold without a cooler and see the real shelf life, with no hidden cooler requirement blocking a sale.
- Sell lower-grade bunches and compare realized margin against a high-input baseline under the same seed.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Cheapest eligible seed visible before buying | partial | partial | partial | `get_input_market` (`src/farmbench/tools/registry/markets.ts:1995`) and the input-market observation (`src/farmbench/engine/input-market.ts:1567`); flower seed 8c/seed vs plugs 45c/cell (`src/farmbench/catalog/data/products/seed.json:246-292`); no cheapest-path card or comparison |
| Direct-seed path with seed rate and unit | partial | partial | no | `plant_field` (`src/farmbench/tools/registry/field-work.ts:290`) accepts flower seed; the rate lives in the crop catalog (`src/farmbench/catalog/data/crops/cut_flowers.json`); the generic `plant` card (`src/_astro/src/game/action-catalog.ts:44-54`) shows no `no plugs` framing |
| Skip an input deliberately and see the risk | no | partial | partial | Skipping is simply not acting; pest pressure and stand condition are engine state and feed the grade (`src/farmbench/engine/flower-quality.ts:32-41,67-78`); no skip record, saved total or risk note exists anywhere |
| Hand-cut with owner hours, fatigue and labour | no | partial | partial | Per-cut labour posts (`src/farmbench/engine/crop-completion.ts:1519-1526,1630-1650`); fatigue is a glossary/crew concept (`src/_astro/src/game/glossary.ts:387-393`); no hand-cut panel or fatigue readout |
| Grade lean and see the resulting grade | no | partial | partial | Harvest grade ladder (`src/farmbench/engine/flower-quality.ts:55-79`); `process_harvest_lot` is Manual-only (`src/farmbench/tools/registry/crop-animal-expansion.ts:105`); no "grade capped" state is published |
| Hold without a cooler | no | no | no | `hold_flowers` requires a cooler (`src/farmbench/tools/registry/storage.ts:1780-1790`) and a flower sale is refused without one (`src/farmbench/tools/registry/market-channels.ts:761-775`); `advanceFlowerQuality` models a no-cooler mode (`src/farmbench/engine/flower-quality.ts:145-176`) but the sale path never reaches it |
| Sell cheap and see the settled price and grade | partial | yes | partial | `sell_direct` (`src/farmbench/tools/registry/market-channels.ts:465`); florist and cull channels (`src/farmbench/catalog/data/markets/markets.json:101-130`); no low-grade comparison or margin view |
| Compare low-input vs high-input margin | no | no | no | No baseline run, no compare drawer and no per-enterprise margin split beyond the aggregate flower budget (`src/_astro/src/components/game/finance-desk.tsx:727-766`) |
| Stress chips and grade trend on the stand | no | partial | partial | `flowerCutting` and stand state are projected (`src/farmbench/engine/observe-views.ts:2798-2812`) but unread by the client; storage guidance explains the 2-5C flower band (`src/_astro/src/game/lot-quality.ts:485-490,798-825`) |
| Warnings: pest threshold, heat, shelf under 2 days, grade below buyer | partial | partial | partial | Flowering-heat alert (`src/farmbench/engine/observe-alerts.ts:1262-1270`); Night expiry notice (`src/farmbench/engine/flower-enterprise.ts:951-1018`); generic pest scout suggestion (`src/_astro/src/game/suggestions.ts:133-165`) |
| Keyboard path, units, no colour-only, reduced motion, plain copy | partial | partial | no | Generic focus-trapped dialog (`src/_astro/src/components/game/action-dialog.tsx:52`); no flower vocabulary in the glossary (`src/_astro/src/game/glossary.ts:12-480`) |

Legend: yes = fully supported for that mode; partial = some support with a named gap; no = not supported.

## Gaps

- No Frugal plan card exists; nothing pairs a saved input dollar with its observed cost in grade or loss, so the persona's core lesson has no surface.
- No explicit "skip" verb: the player can only not spray, and the suggestion engine never offers a deliberate skip with a saved amount and a risk statement.
- The no-cooler path is engine-blocked at the sale gate (`src/farmbench/tools/registry/market-channels.ts:761-775`), directly contradicting the prompt's "no hidden cooler requirement"; `hold_flowers` also refuses without a cooler.
- There is no compare drawer and no high-input baseline; the flower budget is one aggregate margin (`finance-desk.tsx:727-766`) with no low-versus-high columns or estimate/settled markers.
- The hand-cut labour and fatigue story has no panel; the labour posting is buried in the ledger and the harvest result.
- The "seed is cheapest" fact is a raw price list; nothing ranks eligible lots or marks the cheapest.
- No flower glossary entries for direct seed, grade band, vase life or margin; `language.ts` has no flower codes (`src/_astro/src/game/language.ts:3-40`).

## Proposed UX

- **Frugal plan card** pinned at the top of the Flower desk: `Seed: cut flowers at $3.10/lb (cheapest)`, `Inputs skipped: 2`, `Saved: $184`, `Cost in grade: B instead of A on 2 cuts`, and one `Next cheap move` button. Saved and lost always sit side by side, never a lone green number.
- **Skip sheet:** choosing `Skip spray` previews `Saved $62; pest pressure likely rises; expected grade loss about 1 band` with estimate markers, records the skip in the journal, and offers `Apply anyway` as the secondary.
- **Stand card with stress trend:** bloom stage, chips `Pest`, `Heat`, `Dry` (icon + word), grade trend `A -> B -> B`, and `Inputs this season: 1 spray, 0 fertilizer`; each chip names the skipped input that likely caused it.
- **Hand-cut panel:** `5.5 owner hours needed, 3 available`, fatigue before/after as a labelled bar with text, `$88 labour`, and a `Cut by hand` primary; a short crew queues the cut to tomorrow with a notice.
- **Lean cooler strip:** each lot with stems, grade, `1 day left (no cooler)` and a decay word; under two days it turns amber with `Sell now` and `Cull` inline.
- **Direct sale panel:** buyer rows with standing, accepted grade, quantity and settled price; a refused grade names the alternative buyer.
- **Compare drawer** after the first sale: two columns `Low input` and `High input` with seed, inputs, labour, spoilage, revenue and margin; every row tagged `estimate` or `settled`, and an honest `Baseline unavailable` state when the engine cannot produce one.
- **Empty state:** "No stand yet. Cheapest seed first; skip the nursery and plant straight into the field." with a single `Shop cheapest seed` action.
- **Primary flow:** open Flower desk -> read the Frugal card -> buy cheapest seed -> direct-seed -> scout -> open Skip -> read saved/risk -> confirm -> hand-cut -> read hours, fatigue and labour -> lean-grade -> hold -> sell -> open Compare -> read both columns and the reconciliation.

## Data and server needs

- A `frugal` slice in `DeskViews` carrying cheapest eligible seed lots, inputs applied and skipped this season, saved cents and an observed grade/revenue cost, all labeled estimate or settled.
- A compare projection that runs or reads a high-input baseline for the same seed and field quality; until the engine can produce one, the drawer must receive `baselineUnavailable: true` rather than an invented column.
- A no-cooler holding and sale path for flower lots, or an explicit `coolingRequiredForOutlet` flag per channel so the UI can state the rule instead of a bare `COOLING_REQUIRED` (`src/farmbench/engine/infrastructure-assets.ts:384-452`).
- Per-lot shelf life, grade and cooler state on the storage desk view (`src/farmbench/engine/observe-views-slices.ts:171,215`).
- Owner hours, fatigue and labour cents from the cut settlement (`src/farmbench/engine/crop-completion.ts:1519-1526`), published in the harvest result rather than only the ledger.
- Keep `redactSeeds` unchanged (`src/_elysia/app/src/sessions/observation.ts:69-91`); a baseline is a derived comparison, not a seed reveal.

## Accessibility

- Keyboard path: Flower desk -> Frugal card -> Skip sheet -> Review -> Confirm, with focus trapped and restored (`useFocusTrap`, `src/_astro/src/components/game/action-dialog.tsx:52`).
- No colour-only stress or grade: every chip carries an icon and a word; the compare drawer has a text summary plus a table toggle.
- Units always with tabular figures: `$3.10/lb`, `12 acres`, `640 stems`, `22 bunches`, `2.90/bunch`, `1 day left`.
- The fatigue bar is text-backed (`4 of 6 hours used`), not a bare fill.
- Reduced motion stops count-ups and the saved-total tick; final numbers appear.
- 8th-grade copy; glossary entries for direct seed, grade band, vase life and margin on first use.

## Player mental model and learnability

- **Prerequisites:** inputs cost money and may help; flowers are cut and sold; cheap is not the same as profitable.
- **Likely misconception:** that skipping inputs is free money. The correction is the Frugal card pairing every skip with its observed cost in grade or loss.
- **First success:** a first hand-cut lot sold at a price that covers its seed and labour.
- **Teaching order:** cheapest seed, then hand-cut and sell, then a deliberate skip with its trade-off, then lean grading, then holding, then the comparison.
- **Safe practice:** practice mode; skips are labeled experiments and can be reversed next season; nothing irreversible without a confirm.

## Usability risks

- **Saved dollars are read as profit** - prevention: the Frugal card always shows saved and lost side by side; recovery: the compare drawer reconciles both.
- **Grade loss is blamed on luck** - prevention: each stress chip names the skipped input that likely caused it; recovery: apply the input and see the next cut.
- **A no-cooler sale is assumed blocked** - prevention: the sale panel states whether cooling is required for this outlet; recovery: the cull or quick-sale action.
- **An estimated margin is trusted as settled** - prevention: estimate and settled markers on every compare row; recovery: the receipt.

## Emotional experience and pacing

- **Before:** a gambler's optimism - I can do this on a shoestring.
- **During:** focused frugality, with a small thrill each time a skip is confirmed and a small worry as stress rises.
- **After:** vindication when margin beats the baseline; honest disappointment when it does not.
- **Peak and ending:** the peak is the first sale where saved inputs and a decent grade meet; the ending is the comparison that says what frugality was worth. Remove the feeling of being punished by invisible systems: every loss has a named cause.

## Juice and feedback moments

- **Seed purchased cheap** (level 1): the price line settles with a small `cheapest` tag; reduced motion: static tag; sound: none.
- **Skip confirmed** (level 2): the saved total ticks up while a risk note appears; reduced motion: static note; sound: a soft pencil check, opt-in.
- **Hand-cut lot minted** (level 2): the stem count ticks into the lot and the fatigue bar fills partway; reduced motion: final numbers; sound: a snip, opt-in.
- **Comparison beats baseline** (level 3): the two margin columns settle and the low-input column lifts with its number; reduced motion: final columns; sound: a quiet satisfied tone, opt-in.

## Open questions

- Does a student accept a lower grade as a fair trade for saved inputs, or do they feel cheated without a clear explanation?
- Is the high-input baseline a fair comparison when the two runs use different field quality?
- How much of the "skip" lesson should be taught before the first season ends?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The cheapest eligible seed is identifiable without buying anything.
- [ ] Direct seeding is presented as a real path with its seed unit and rate shown.
- [ ] Skipping an input shows the saved cost and an honest risk statement, and the stand's stress visibly responds if the engine models it.
- [ ] A hand cut posts a real labour charge and shows hours and fatigue.
- [ ] A no-cooler lot shows its actual shelf life, and a hidden cooler requirement never blocks the sale.
- [ ] The sale price is engine-settled and the ticket shows grade and quantity.
- [ ] The compare drawer labels every row as estimate or settled and reconciles saved against lost.
- [ ] Each stage (orientation, establishment, tending, cutting, grading, holding, sale) has a player-facing surface with an enabling action.

## Core dependencies (out of scope)

- Whether low-input choices actually change pest pressure, quality and price is engine modeling; the UI shows the engine's effect and an honest "no modeled effect" state if it is absent.
- A no-cooler holding path, a no-line grading path and a stem unit are catalog/engine capabilities; the UI must not simulate them.
- Direct-channel premiums, standing and capacity are engine truth.
- If the engine cannot produce a high-input baseline for the same seed, the compare drawer shows "baseline unavailable" instead of inventing one.

## Progress (2026-12-13)

- **Ledger:** Needs core work - core-deferred (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-14-scenario-personas-enterprises.md`): flower stand/lot detail; unified sale-gate banner across livestock/milk/flower/grain; ~75 code sentences.
- **Still open:**
  - No Frugal plan card exists; nothing pairs a saved input dollar with its observed cost in grade or loss, so the persona's core lesson has no surface.
  - No explicit "skip" verb: the player can only not spray, and the suggestion engine never offers a deliberate skip with a saved amount and a risk statement.
  - The no-cooler path is engine-blocked at the sale gate (`src/farmbench/tools/registry/market-channels.ts:761-775`), directly contradicting the prompt's "no hidden cooler requirement"; `hold_flowers` also refuses without a cooler. - core-blocked (partial plan marks this Needs core work)
  - There is no compare drawer and no high-input baseline; the flower budget is one aggregate margin (`finance-desk.tsx:727-766`) with no low-versus-high columns or estimate/settled markers.
  - The hand-cut labour and fatigue story has no panel; the labour posting is buried in the ledger and the harvest result.
  - The "seed is cheapest" fact is a raw price list; nothing ranks eligible lots or marks the cheapest.
  - No flower glossary entries for direct seed, grade band, vase life or margin; `language.ts` has no flower codes (`src/_astro/src/game/language.ts:3-40`).
- **Verification:** spot-checked in source: `florist-bench.tsx` exists and shows cooler temperatures; the no-cooler sale gate remains engine-side.
