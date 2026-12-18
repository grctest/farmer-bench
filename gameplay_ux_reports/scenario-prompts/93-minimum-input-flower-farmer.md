# Minimum-input flower farmer (low-cost cut-stem min/max) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/93-minimum-input-flower-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The dashboard publishes enough of the low-input story to be honest: the Florist bench shows grade mix, vase life, cull share and a labour/cooler/packing/cull-loss cost stack (`src/_astro/src/components/game/florist-bench.tsx:78-134,148-204`), suggestions name saved-seed and fatigue problems (`src/_astro/src/game/suggestions.ts:352-375,397-406`), and the glossary defines seed identity and flower units (`src/_astro/src/game/glossary.ts:676-718,856-891`). But there is no Frugal plan card, no deliberate "skip this input" control with a paired saved-vs-lost trade, no lean-cooler strip independent of a real cooler, and no compare drawer. The current code even states cool-chain break and per-grade prices as "not published" (`florist-bench.tsx:49-52,270-272`), so a frugality comparison cannot be fabricated.

## What the prompt asks for

- See the cheapest eligible seed lots, stand quality state, skippable inputs and next cost before spending.
- Establish cheaply: direct-seed instead of plugs, with seed deposit, short fill and seed unit shown.
- Withhold inputs on purpose and see whether pest pressure, quality and heat stress actually degrade.
- Cut by hand with owner hours, a real per-cut labour charge and honest fatigue/feasibility.
- Grade lean with little or no postharvest line and see the grade actually obtained.
- Hold without a cooler and see real shelf life with no hidden cooler requirement blocking a sale.
- Sell lower-grade bunches through direct channels and compare realized margin to a high-input baseline.
- Keep a running saved-vs-lost ledger that pairs every skipped cost with its observed consequence.
- Show a deal before commitment: cost saved, risk accepted, no-cooler shelf life and buyer grade.
- End buys, skips, cuts and sales in an in-dialog receipt stating what was saved and what was lost.
- Warn on pest pressure above threshold, heat in bloom, shelf life under two days and grade below buyer spec.
- Never hide that a saved input may have cost grade, that a price is engine-settled, or that a no-cooler lot has shorter life.

## Current UX support

Legend: yes = a player-facing surface covers the requirement; partial = something exists but misses state, preview or recovery; no = nothing player-facing exists; n/a = the mode has no such surface.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Frugal plan card: seed, skipped inputs, saved total | no | no | no | No such surface; suggestions only flag saved seed / isolation (`suggestions.ts:352-375`) |
| Cheapest eligible seed identifiable without buying | partial | partial | no | Input market is a generic form; no "cheapest" marker or price/lb and short-fill readout on a card |
| Direct-seed path with seed unit and rate | partial | partial | no | `plant_field` form exposes `seed_units` with step and hint (`action-fields.ts:541-555`); no explicit "no plugs" path card |
| Skip an input with saved cost and visible risk | no | no | no | No skip control; `hints.ts` is six generic lines and has no skip branch |
| Stress/quality state visibly responds to a skip | partial | partial | partial | Grade mix and cull share on bench (`florist-bench.tsx:78-134,162-204`); no named cause linking a skip to the grade |
| Hand-cut with owner hours, fatigue, labour charge | partial | partial | no | Fatigue on crew cards (`people-desk.tsx:342-343`), fatigue suggestion (`suggestions.ts:397-406`), enterprise labour line (`florist-bench.tsx:186-189`); no per-cut hours readout |
| Grade lean without a postharvest line | partial | partial | no | Florist grade ladder and mixed grades (`florist-bench.tsx:284-295`); no "no line, grade capped" state |
| Hold without a cooler; real shelf life | partial | partial | no | Vase-life days and holding temp/RH appear only when published (`florist-bench.tsx:243-266`); cool-chain "not published" note (`:49-52`) |
| Direct sale of lower-grade bunches | partial | yes | no | `sell_direct`/`settle_florist_demand` exist but only crop+quantity; bench shows accepted grades and headroom (`:193-204`) |
| Compare low vs high input margin | no | no | no | No compare drawer; season recap has no flower rows |
| In-dialog receipt with saved/lost and "Do another" | partial | partial | no | Generic step/preview/receipt stages (`action-dialog.tsx:115,476-506`); no saved/lost lines or frugal repeat verb |
| Deal visible before commitment | partial | partial | no | Preview shows digest and before/after hash (`action-dialog.tsx:516-546`); no saved-vs-risk block for a skip |
| Empty state / first-cut teaching | no | n/a | n/a | Bench returns `null` with no lots (`florist-bench.tsx:72`); `tutorial.ts` has no frugality branch |
| Keyboard, icon+word, units, 360 px | partial | partial | no | Focus trap and accessible names (`action-dialog.tsx:166,312-315`); glossary `vase-life`, `bunch`, `cool-chain`, `seed-sku` (`glossary.ts:676-891`) |

## Gaps

- **No Frugal plan card or skip control.** Nothing in `src/_astro/src` renders skipped inputs or a saved-dollar total; `hints.ts` has six entries and none mention skipping a spray or fertilizer.
- **No causal link from skip to loss.** The bench shows grade mix and cull share (`florist-bench.tsx:78-134,162-204`) but no chip names the skipped input that likely caused a grade drop.
- **The no-cooler path is not a workspace.** Holding facts appear only when the engine publishes them (`florist-bench.tsx:243-266`) and the bench notes decay rate and per-grade settled prices as "not published" (`:49-52`); there is no "held without cooling" state and no shelf-life readout when unknown.
- **The compare drawer does not exist.** No surface places a low-input margin beside a high-input baseline; the season recap has no flower enterprise rows.
- **The lot field is mislabeled.** `manage_storage` labels its lot field "Grain lot" even for `hold_flowers` (`action-fields.ts:751-754`).
- **The sale is two fields.** No lot picker, grade filter, headroom or price band; lot rows can say "market price not published" (`florist-bench.tsx:270-272`).
- **Teaching is thin.** `hints.ts:6-51` and `tutorial.ts` (no flower branch) do not teach that cheap is not the same as profitable; the glossary does define `seed-sku`, `seed-isolation`, `vase-life`, `bunch` and `cool-chain` (`glossary.ts:676-891`).
- **Receipt/Escape limits.** The dialog Escape handler only raises a dirty-discard prompt and returns in the receipt stage (`action-dialog.tsx:262-271`); some tools cannot be previewed at all (`:427-428`).

## Proposed UX

- **One Flower desk** with a Frugal plan card at the top: chosen seed and price, inputs skipped with a running `Saved` total, and one line `This cost so far: grade B instead of A`. No new shell; reuse the stand card, bench rows and action dialog.
- **Skipped-input control:** a suggestion-style row "Skip this spray" that records the deliberate skip; the preview block pairs `Saved $X` with `Risk: expected grade loss 1 band` labelled as an estimate, and a "may not be modelled" note when the engine has no effect — recovery is the stress trend and the compare drawer.
- **Hand-cut panel:** hours available, hours this cut needs, fatigue before/after and the labour charge, with owner hours and any hired cutter shown honestly. Reuse crew-card fatigue (`people-desk.tsx:342-343`).
- **Lean cooler strip:** each lot with stems, grade, days of vase life left without cooling, or "not tracked" when the engine has no value — never a blank read as zero; inline Sell/Cull.
- **Direct sale panel and compare drawer:** buyers with standing, accepted grade and settled price; a two-column Compare drawer (low input vs high input) with seed, inputs, labour, spoilage, revenue and margin, each marked estimate or settled, or "baseline unavailable".
- **Primary flow:** Flower desk -> Frugal card -> cheapest seed -> hand-cut -> skip decision with paired trade -> grade -> hold -> sale -> Compare drawer. AI cockpit gets a read-only flower job view with codes; Manual keeps the schema forms.

## Data and server needs

- Publish skip events and their observed consequence as a `DeskViews` slice (next to `flowerEnterprise`, `protocol.ts:2818`) so the Frugal card can pair saved vs lost without client inference.
- Publish a no-cooler vase-life value or an explicit `not tracked` marker; keep cool-chain and per-grade price gaps honest (`florist-bench.tsx:49-52,270-272`).
- Extend `get_input_market`/`order_input` projections with cheapest-eligible flag, price/lb and short fill; keep `redactSeeds`.
- Publish a high-input baseline for the same seed, or have the Compare drawer say "baseline unavailable" instead of inventing one.
- Surface saved-seed and isolation suggestions (`suggestions.ts:352-375`) and fatigue suggestions (`:397-406`) in the inbox with enabling actions.
- Add glossary entries for "skip", "margin" and "direct seed" on first use; existing `seed-sku`/`vase-life`/`bunch` entries can be reused (`glossary.ts:676-891`).

## Accessibility

- Keyboard path: Flower desk -> Frugal card -> skip/cut/sale -> preview -> receipt, focus trapped and restored (`action-dialog.tsx:166,282-284`); provide a visible dismiss because Escape is gated (`:262-271`).
- No colour-only stress or grade: each chip has icon + word; the grade bar has a table toggle.
- Units always: `$3.10/lb`, `12 ac`, `640 stems`, `22 bunches`, `2.90/bunch`, `1 day left`; "not tracked" and "market price not published" where absent.
- At 360 px the Frugal card, stress chips and Compare drawer stack with no horizontal overflow, 44 px skip/cut targets, axe clean with skip preview and sale dialog open.

## Player mental model and learnability

- **Prerequisites:** inputs cost money and may help; flowers are cut and sold; cheap is not the same as profitable.
- **Likely misconception:** skipping inputs is free money. Correction: the Frugal card pairs every skip with its observed cost in grade or loss.
- **First success:** a first hand-cut lot sold at a price covering seed and labour.
- **Teaching order:** cheapest seed, hand-cut and sell, a deliberate skip with its trade, lean grading, holding, then the comparison. Reuse glossary seed and vase-life terms (`glossary.ts:676-891`).
- **Safe practice:** practice mode; skips labelled as experiments; nothing irreversible without confirm.

## Usability risks

- **Saved dollars are read as profit** - prevention: Frugal card always shows saved *and* lost side by side; recovery: Compare drawer reconciles both.
- **Grade loss blamed on luck** - prevention: each stress chip names the skipped input; recovery: apply the input and see the next cut.
- **A no-cooler sale assumed blocked** - prevention: sale panel states whether cooling is required; recovery: quick-sale or cull.
- **An estimated margin trusted as settled** - prevention: estimate/settled markers on every Compare row; recovery: the receipt.
- **A skip preview with no visible reason when unmodelled** - prevention: always show the saved amount beside the risk and a "may not be modelled" note; recovery: stress trend and Compare drawer.
- **A no-cooler lot read as zero shelf life** - prevention: days remaining or "not tracked", never blank; recovery: Sell/Cull on the same row.

## Emotional experience and pacing

- **Before:** gambler's optimism - "I can do this on a shoestring".
- **During:** focused frugality, a small thrill on each skip, small worry as stress rises.
- **After:** vindication when margin beats the baseline; honest disappointment when it does not.
- **Peak and ending:** first sale where saved inputs and decent grade meet; the Compare drawer says what frugality was worth. Remove the feeling of punishment by invisible systems: every loss has a named cause.

## Juice and feedback moments

- **Seed purchased cheap** (level 1): price line settles with a small `cheapest` tag; reduced motion: static tag; sound: none.
- **Skip confirmed** (level 2): saved total ticks up while a risk note appears; reduced motion: static note; sound: soft pencil check, opt-in.
- **Hand-cut lot minted** (level 2): stem count ticks into the lot and fatigue bar fills partly; reduced motion: final numbers; sound: a snip, opt-in.
- **Comparison beats baseline** (level 3, milestone): margin columns settle and the low-input column lifts; reduced motion: final columns; sound: quiet tone, opt-in. Only if a real baseline exists; otherwise no effect.

## Open questions

- Does a student accept a lower grade as a fair trade for saved inputs, or feel cheated without a clear explanation?
- Is the high-input baseline a fair comparison when the two runs use different field quality?
- How much of the skip lesson should be taught before the first season ends?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The cheapest eligible seed is identifiable without buying, with unit price and short fill shown.
- [ ] Direct seeding is a real path with seed unit and rate shown.
- [ ] A skip shows saved cost and an honest risk in the same preview block; the stand's stress visibly responds if the engine models it.
- [ ] A hand cut posts a labour charge and shows hours and fatigue.
- [ ] A no-cooler lot shows labelled shelf life or "not tracked", and no hidden cooler requirement blocks a sale.
- [ ] The sale price is engine-settled and the ticket shows grade and quantity.
- [ ] The Compare drawer labels every row estimate/settled and reconciles saved against lost, or says "baseline unavailable".
- [ ] A skip preview pairs saved cost and risk before confirm and the receipt states both.
- [ ] The lot field is named "Lot" (not "Grain lot") for `hold_flowers` (`action-fields.ts:754`).
- [ ] The desk is keyboard-complete with a visible dismiss, axe-clean, and free of horizontal overflow at 360 px.

## Core dependencies (out of scope)

- Whether low-input choices change pest pressure, quality and price is engine modelling; the UI shows the engine's effect and an honest "no modelled effect" state (the bench already says "not published" for some flower facts, `florist-bench.tsx:49-52`).
- A no-cooler holding path, a no-line grading path and a stem unit are catalog/engine capabilities; the UI must not simulate them.
- Direct-channel premiums, standing, capacity and a high-input baseline are engine truth; absent a baseline the drawer shows "baseline unavailable".
- Saved-seed fines, licensing and per-cut labour are engine/catalog authority (`glossary.ts:706-718`, `src/farmbench/engine/labor.ts`).
