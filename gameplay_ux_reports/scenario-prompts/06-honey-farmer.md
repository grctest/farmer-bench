# Honey farmer (apiary only) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/06-honey-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The Apiary desk is a real, tabbed surface — Hives, Bloom, Forage, Pollination and Siting (`src/_astro/src/components/game/apiary-desk.tsx:34-43`) — with per-hive health, population, honey kg, mites with a Varroa season factor, queen status, feed ETA, winter feed deficit and winter risk (`src/_astro/src/components/game/apiary-desk.tsx:98-170`), a treatment-withdrawal gate (`src/_astro/src/game/apiary-plan.ts:372-377`, `src/_astro/src/game/apiary-plan.ts:423-424`), a HONEY_PRODUCT_ID constant and a "no modelled supply pressure" disclosure (`src/_astro/src/game/apiary-plan.ts:551-559`), and a Contracts tab reading pollination contract records (`src/_astro/src/components/game/apiary-desk.tsx:672-720`). The handbook defines Varroa, super, split, requeen and carryover, and the glossary distinguishes the treatment window (`src/_astro/src/game/glossary.ts:1032`). The gaps are decisive for the fantasy: the extraction-plan versus Evening-harvest distinction has no UI, contract offers are raw records rather than cards with required hives/fee/fallback, an uninspected hive simply omits its mite row rather than saying "not inspected", and there is no apiary-only recap with winter losses and treatment costs.

## What the prompt asks for

- Read the apiary on one screen: strength, queen, mites, withdrawal, split readiness, winter risk, bloom, standing and next action.
- Establish and place colonies with forage, drift, water and contract terms before moving hives.
- Keep colonies alive: feed, water, treat, requeen, split and reposition with cost, honey risk and winter consequence visible.
- Pollinate: compare offers, hives required, accept and know the miss penalty.
- Harvest honestly: distinguish planning an extraction from the Evening harvest that mints a lot, with grade, moisture and storage capacity first.
- Sell with oversupply, carryover, standing and holds visible on an itemized ticket.
- Close the year with honey, contract revenue, treatment cost and winter losses.
- Guided Farm: Apiary card and Hives/Colonies/Bloom/Contracts/Honey/Sell/History tabs with suggestion cards.
- Accessibility: keyboard path, non-color status, tabular units, chart text summaries, 360 px, 44 px targets and an axe-clean treat dialog.
- Failure recovery: withdrawal, water, shortfall, storage, mite pressure and residue-hold refusals with next actions.

## Current UX support

Legend: **yes** = the surface exists and is named for this feature; **partial** = reachable only through a generic tool form, a flat fact or a raw slice; **no** = nothing in the dashboard.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Apiary card / tabbed screen | partial | partial | no | Apiary desk with five tabs (`src/_astro/src/components/game/apiary-desk.tsx:34-43`); no board-level Apiary card projected. |
| Hive facts (health, honey, mites, queen, winter) | yes | yes | no | `hiveFacts` publishes health, population, honey kg, mites × season factor, queen, feed ETA, winter deficit/risk and water (`src/_astro/src/components/game/apiary-desk.tsx:98-170`). |
| Treatment withdrawal | yes | yes | no | Withdrawal + hold ticks gate hive work (`src/_astro/src/game/apiary-plan.ts:372-377`, `src/_astro/src/game/apiary-plan.ts:423-424`). |
| "Not inspected" rather than zero mites | no | no | no | A missing `miteLevel` simply adds no fact row (`src/_astro/src/components/game/apiary-desk.tsx:112-119`). |
| Bloom / forage calendar | partial | partial | no | `bloomWindows`, `fieldBloomRows`, `foragePct` and `forageWeather` are projected (`src/_astro/src/game/apiary-plan.ts:14-29`); desk tab exists but no recommendation lead time. |
| Contracts / offers | partial | partial | no | Pollination contract records are listed (`src/_astro/src/components/game/apiary-desk.tsx:672-720`); no field/window/hives/fee/fallback card. |
| Extraction plan vs Evening harvest | no | no | no | HONEY_PRODUCT_ID and stored grade exist (`src/_astro/src/game/apiary-plan.ts:551`, `src/_astro/src/components/game/apiary-desk.tsx:148-154`), but no UI names the two-step distinction. |
| Honey oversupply / carryover / holds | partial | partial | no | Settlement risk and taint grade are shown per hive (`src/_astro/src/components/game/apiary-desk.tsx:195-196`, `src/_astro/src/components/game/apiary-desk.tsx:698-703`); no sale-side oversupply or hold reason. |
| Itemized honey ticket | partial | partial | no | Generic settlement ticket groups base/adjustments/premiums/fees/net (`src/_astro/src/components/game/market-depth.tsx:759-836`); no honey-specific oversupply line. |
| In-dialog receipt | yes | yes | no | Shared step/preview/receipt stages (`src/_astro/src/components/game/action-dialog.tsx:115`, `src/_astro/src/components/game/action-dialog.tsx:492-506`). |
| Winter risk / loss cause | partial | partial | no | Winter risk and feed deficit per hive (`src/_astro/src/components/game/apiary-desk.tsx:131-140`); no season recap of losses with cause. |
| AI cockpit apiary view | no | no | partial | Decision trace lists calls and rejections (`src/_astro/src/components/game/decision-trace-panel.tsx:30-48`, `src/_astro/src/components/game/decision-trace-panel.tsx:122-159`); no hive or bloom delta. |
| Honest market disclosure | yes | yes | no | The apiary plan states no neighbour hive/forage pressure is modelled (`src/_astro/src/game/apiary-plan.ts:555-559`). |

## Gaps

- **No extraction-versus-harvest teaching surface.** The product id and stored grade exist (`src/_astro/src/game/apiary-plan.ts:551`, `src/_astro/src/components/game/apiary-desk.tsx:148-154`), but no button says "no lot created" or marks the Evening harvest as the only lot-minting action.
- **Contract offers are records, not offers.** The Contracts tab filters and lists records (`src/_astro/src/components/game/apiary-desk.tsx:672-720`) with no field, bloom window, required hives, fee, booking-fee fallback or reserved-colony count.
- **Uninspected hives read as empty.** A missing `miteLevel` produces no row (`src/_astro/src/components/game/apiary-desk.tsx:112-119`), so a player cannot tell "not inspected" from "zero mites".
- **No store capacity gate before harvest.** Storage lots publish holding temperature and humidity (`src/_astro/src/components/game/apiary-desk.tsx:155-169`), but the harvest action has no capacity preview.
- **No sale-side oversupply explanation.** "No modelled supply pressure" is disclosed at the apiary-plan level (`src/_astro/src/game/apiary-plan.ts:555-559`), yet the sale ticket has no oversupply adjustment or residue-hold line.
- **No apiary-only recap.** The generic `SeasonRecap` (`src/_astro/src/components/game/season-recap.tsx`, `src/_astro/src/game/season-recap.ts`) cannot show honey, contract revenue, treatment cost and winter losses together.
- **No treatment picker detail.** Products-on-hand, efficacy band and withdrawal days are not projected beside the treat dialog; the shared form is the only editor (`src/_astro/src/components/forms/schema-form.tsx`).
- **AI cockpit lacks hive state deltas.** `DecisionTracePanel` has no apiary fields (`src/_astro/src/components/game/decision-trace-panel.tsx:122-159`).

## Proposed UX

- **Apiary card** on the Farmstead board: colonies, average strength, mite chip, bloom state, supers, honey in store and winter-risk badge; open the desk from one button, reusing the hive card chip vocabulary (`src/_astro/src/components/game/apiary-desk.tsx:60-76`) and the board's card grammar (`src/_astro/src/components/game/farm-board.tsx`).
- **Apiary desk tabs** keep Hives, Bloom, Forage, Pollination and Siting, and add Honey and History tabs to match the prompt's loop; reuse existing tab state (`src/_astro/src/components/game/apiary-desk.tsx:34-43`) instead of a new screen.
- **Colonies tab**: per-hive cards with queen age, brood, mites, feed stores, split readiness and a care log. Show `Mites: not inspected — last check day 180` when no reading exists, never a blank, and a treatment dialog that names product, stock on hand, efficacy band, supers affected and withdrawal end date before Review.
- **Honey tab**: two visually distinct actions — `Plan extraction (no lot created)` and `Harvest in the Evening (mints a lot)` — with supers, grade, moisture, storage bins, carryover and oversupply. The plan result explicitly says "no lot created; harvest in the Evening to sell", reusing the receipt stage (`src/_astro/src/components/game/action-dialog.tsx:492-506`).
- **Contracts tab**: offer cards with field, bloom window, required hives, reserved colonies, shortfall, fee and the booking-fee fallback; accepting keeps the chosen hive count if refused and offers `Reassign hives` or `Decline`.
- **Bloom tab**: the calendar strip projects forage-by-week and places hives on each seam with a "forage this week" band, using the existing bloom/forage projections (`src/_astro/src/game/apiary-plan.ts:14-29`).
- **Sell tab**: buyer channels with capacity and standing, lot holds with a reason, and an itemized ticket that marks oversupply as an estimate until settlement (`src/_astro/src/game/settlement-preview.ts:31-49`).
- **Recap**: honey kg, contract revenue, treatment cost and winter losses with named causes (mites, stores, queen), with `not available` for an apiary-only margin the engine cannot settle.
- **AI cockpit strip**: `call treat · hives 6 · withdrawal ends day 212 · lot not minted · rejected code`, linked to trace rows.

## Data and server needs

- Publish a `not inspected` state and last-inspection date for mite readings; the hive projection currently omits the row entirely (`src/_astro/src/components/game/apiary-desk.tsx:112-119`).
- Distinguish extraction planning from the Evening harvest in the action catalog and publish a `lotMinted` flag plus a `no lot created` result line; today only a product id exists (`src/_astro/src/game/apiary-plan.ts:551`).
- Publish contract offers with field, bloom window, required hives, reserved colonies, fee, booking-fee fallback and delivery evidence around the existing contract records (`src/_astro/src/components/game/apiary-desk.tsx:672-720`).
- Project product-on-hand, efficacy band and honey-withdrawal days for the treat dialog, plus storage capacity for the harvest preview.
- Publish sale-side oversupply, carryover and hold reasons, and an apiary-only recap; the "no modelled supply pressure" disclosure already exists (`src/_astro/src/game/apiary-plan.ts:555-559`) and should be shown to the player, not only internally.
- Keep colony growth, Varroa cost/efficacy, bloom bonuses, forage factors, honey grade, oversupply and the Evening gate in the engine; the UI reads and labels them.
- Redaction/privacy: contract counterparties are commercial data; show the farm's own standing and public fee terms only.

## Accessibility

- Keyboard path: map → Apiary card → tabs (arrows, Home/End) → dialog → confirm, with focus trapped and restored (`src/_astro/src/components/game/action-dialog.tsx:312-339`).
- Mite, withdrawal, oversupply and winter risk carry icon plus word; the existing tone chip helper is text-bearing (`src/_astro/src/components/game/apiary-desk.tsx:52-76`).
- Units everywhere with tabular figures — `kg honey`, `mites per 100 bees`, `8 hives`, `cents/lb`; the fact grid right-aligns numeric values (`src/_astro/src/components/game/apiary-desk.tsx:78-95`).
- Bloom calendar and honey history get text summaries and table toggles, following the inspection-gauge pattern (`src/_astro/src/components/game/market-depth.tsx:376-409`).
- Reduced motion removes bee and count-up animations; numbers land final and the OS query is honoured (`src/_astro/src/styles/global.css:216`).
- 8th-grade copy; Varroa, super, split, requeen and carryover resolve on first use through handbook chips (`src/_astro/src/game/glossary.ts:1032`).
- At 360 px the bloom strip and contract cards scroll inside their own rows and the hive cards stay one column; every target ≥44 px, names match visible text (`Harvest in the Evening`, not `mint_lot`), and axe is clean with the treat dialog open.

## Player mental model and learnability

- **Prerequisites:** bees need food, water and a queen; honey comes from bloom; mites and winter kill colonies; a contract rents hives a field also needs.
- **Likely misconception:** harvesting honey is one button and more hives always mean more honey. The Honey tab must show extraction as planning while the Evening harvest mints the lot, and the Bloom tab must show forage is finite.
- **First success:** place a colony near a bloom and sell the first honey lot after an Evening harvest.
- **Teaching order:** place → inspect → feed/water → harvest and sell → mites/treatment → split/requeen → contracts → winter preparation.
- **Safe practice:** practice mode with a starter colony; extraction plans are reversible because they create no lot, and sales are previewed.

## Usability risks

- **An extraction plan read as a harvest** — prevention: the result says `no lot created` and only the Evening button mints; recovery: the Honey tab shows reduced colony honey and the missing lot.
- **Treatment applied without seeing withdrawal** — prevention: the dialog states withdrawal days and affected supers before confirm; recovery: the hive chip and care log show the countdown (`src/_astro/src/game/apiary-plan.ts:372-377`).
- **Contract accepted without enough hives** — prevention: the offer card shows required hives, reserved colonies and shortfall; recovery: reassign or decline before the window.
- **Trust risk — sale price looks final while oversupply moves it** — prevention: mark the adjustment as an estimate until settlement (`src/_astro/src/game/settlement-preview.ts:31-49`); recovery: the settled ticket shows each line and source.
- **An uninspected hive shows zero mites** — prevention: `not inspected` with the last date; recovery: inspect from the Colonies tab before treating.
- **Disabled-option risk** — an out-of-stock treatment or one whose withdrawal overlaps harvest stays in the picker, disabled with `out of stock` / `withdrawal would overlap your harvest`, with links to the Shop or Honey tab.

## Emotional experience and pacing

- **Before:** curiosity and a little awe at a colony the player cannot fully see inside.
- **During:** calm inspection punctuated by a mite count, swarm or contract deadline; routine work stays at level 1.
- **After:** satisfaction when honey posts; tenderness and a lesson when a colony is lost to winter.
- **Peak and ending:** the first full honey sale is the peak; the winter-loss recap is the ending. Remove randomness — every loss names cause and the choice that could have changed it.

## Juice and feedback moments

- **Honey harvest** (level 2): the super gauge fills and the lot card settles on kg, grade and moisture; reduced motion: final numbers with a 150 ms highlight; sound: soft hum, opt-in.
- **Queen found during inspection** (level 1): the queen chip lights once with her age; reduced motion: static chip; sound: none.
- **Contract secured** (level 3): the field seam and reserved hives settle together with the fee; reduced motion: static summary; sound: one warm note, opt-in.
- **Winter loss** (level 2): a quiet card with cause and stores left; reduced motion: static card; sound: one low note, opt-in.

## Open questions

- Should the player see individual bees or only colony-level state — where is the line between wonder and noise?
- Is the bloom calendar best as a strip, a map or a weekly report for a student learning which field a hive needs?
- How much of the extraction-versus-harvest distinction should be taught by text versus by a safe failed attempt?
- Should contracts and honey compete for the same hives explicitly, or should the game quietly reserve them and explain the reservation?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Planning an extraction is visibly distinct from the Evening harvest that mints a lot.
- [ ] A treatment shows its honey withdrawal before it is applied.
- [ ] A contract offer shows field, bloom window, hives required and the booking-fee fallback before acceptance.
- [ ] Honey oversupply, carryover and buyer standing are visible before a lot is sold.
- [ ] A colony loss states its cause and the stores left.
- [ ] Storage capacity is checked before harvest, not after.
- [ ] No raw tool name, JSON or id appears on the apiary surface; pickers are labelled by strength, grade and channel.
- [ ] Every number is bounded, unit-labelled and defaulted where safe; a missing mite count says `not inspected`, never 0.
- [ ] The treat, harvest and contract dialogs show the deal before confirm and end in an in-dialog receipt.
- [ ] With the treat dialog open: axe clean, keyboard path completes, 360 px no horizontal overflow.
- [ ] A test names the extraction-versus-harvest distinction: planning creates no lot and only the Evening harvest mints one.

## Core dependencies (out of scope)

- Colony growth, Varroa cost/efficacy, bloom bonuses, forage factors, honey grade and oversupply are engine calibration; the UI displays outputs.
- Honey, colony and pollination prices and buyer-channel rules are catalog/engine truth.
- The Evening harvest gate, honey holds and contract reservation are engine rules; the UI surfaces their state and reasons.
- If the engine cannot produce an apiary-only margin, the recap shows an honest unavailable state instead of a UI estimate.
