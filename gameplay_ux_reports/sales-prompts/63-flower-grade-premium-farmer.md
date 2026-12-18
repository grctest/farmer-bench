# Flower grades and buyer standing - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/63-flower-grade-premium-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The current dashboard is much richer than the earlier audit assumed: the Florist bench stamps a real cull→A grade mix from persisted `flowerGrade`, the grade ladder helper marks the current rung and names the no-`was→now` honesty rule, buyer cards print band/score/price/payment terms plus an explicit "Not published" line for the delivery outcomes the engine never keeps, and the sale wizard shows a price-ladder estimate with a live sale gate. What still blocks the fantasy is the same seam as before, now re-verified against the current tree: `SaleableLotView` carries only `grade: string | null` (`src/_elysia/app/src/protocol.ts:1163-1196`) with no flower-grade field, so the market row prints `ungraded` for an A-grade bunch (`src/_astro/src/components/game/market-depth.tsx:167-180`, `src/_astro/src/components/game/market-depth.tsx:328-330`) while the storage passport prints `Flower grade` (`src/_astro/src/game/lot-quality.ts:507-509`). Buyer identity is still a raw `counterpartyId` (`src/_astro/src/components/game/buyer-card.tsx:136`; `src/_astro/src/components/game/market-depth.tsx:448-452`), the comparison is a static table rather than a chooser that reprices a lot (`src/_astro/src/components/game/market-depth.tsx:543-557`), and the channel buttons come from available tools rather than the buyer's suspension state (`src/_astro/src/components/game/grain-sale-wizard.tsx:67-70`, `src/_astro/src/components/game/grain-sale-wizard.tsx:258-269`).

## What the prompt asks for

- A grade ladder made tangible: A, B, C and cull, with a visible haircut at each rung and the reasons behind a grade.
- Standing shown as a visible relationship: a trust score that scales price and moves with delivery behaviour.
- Grades earned at harvest, carried on the lot, and not relabelable at the sale screen.
- A "what would improve this grade" hint across stem length, bloom count, turgor, damage and vase life.
- A combined grade × standing price breakdown inspectable before and after the sale.
- Guided Farm: a Flower Quality card, a Grade Inspector on each bunch lot, and standing badges on the Market board.
- Manual: Holdings → Bunch lot → Grade tab and More Tools → Markets → Buyers for standing detail.
- AI cockpit: a quality job view showing grade read, standing input and the settled price.
- A price-ladder card that updates live as the buyer changes, and a buyer standing widget with score, band, sparkline and recent outcomes.
- A lot badge with the same letter, word and shape everywhere; warnings for low standing, suspension and cull-only routing.
- An in-dialog receipt that keeps base, grade adjustment, standing multiplier, net and the standing change.
- Accessibility: keyboard path, non-color grade encoding, numeric dimensions, a table-readable ladder, reduced motion and an axe-clean 360 px dialog.

## Current UX support

Legend: **yes** = the surface exists and is named for this feature; **partial** = reachable only through a generic tool form, a flat fact or a raw slice; **no** = nothing in the dashboard.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Grade ladder with haircuts | partial | partial | no | `FLORIST_GRADE_LADDER` and `gradeLadder` mark the current rung and withhold a `was→now` pair (`src/_astro/src/game/processing-plan.ts:305-354`); the engine publishes each rung's `haircutPct` (`src/_elysia/app/src/protocol.ts:3568-3573`, `src/_elysia/app/src/protocol.ts:3613-3617`). |
| Grade mix on the bench | yes | partial | no | Grade mix bars and counts built from `lot.flowerGrade` (`src/_astro/src/components/game/florist-bench.tsx:78-83`, `src/_astro/src/components/game/florist-bench.tsx:160-176`). |
| Grade on the saleable-lot row | no | no | no | `SaleableLotView` has `grade` only, no flower grade (`src/_elysia/app/src/protocol.ts:1163-1196`); the row prints `lot.grade ?? 'ungraded'` (`src/_astro/src/components/game/market-depth.tsx:167-180`). |
| Grade dimensions (stem, blooms, turgor, damage, vase) | partial | partial | no | Storage passport prints vase life, turgor, damage and stem/bloom fields where published (`src/_astro/src/game/lot-quality.ts:507-540`; `src/_elysia/app/src/protocol.ts:1580-1587`); no dimension bars or plain-language reasons. |
| Grade Inspector / "why this grade" | no | no | no | `LotDetail` is a `<details>` with a flat quality `<dl>` and an inspection gauge list (`src/_astro/src/components/game/market-depth.tsx:124-165`, `src/_astro/src/components/game/market-depth.tsx:376-409`). |
| Standing score and band | yes | yes | no | Buyer card prints band, score, price and payment terms (`src/_astro/src/components/game/buyer-card.tsx:39-92`, `src/_astro/src/components/game/buyer-card.tsx:120-166`); board rows print the same (`src/_astro/src/components/game/market-depth.tsx:471-521`). |
| Standing sparkline and last-five outcomes | no | no | no | The engine keeps a delivery-standing score, not per-delivery outcomes or a payment record, and the card says so explicitly (`src/_astro/src/components/game/buyer-card.tsx:105-117`). |
| Buyer comparison repricing a lot | partial | partial | no | `buyerComparison` scales the lot's net by each buyer's relative multiplier, but only as a static table (`src/_astro/src/game/lot-quality.ts:339-367`; `src/_astro/src/components/game/market-depth.tsx:543-557`, `src/_astro/src/components/game/market-depth.tsx:622-690`). |
| Suspended buyer blocks the sale | partial | partial | no | Suspension is labelled with its authority (`src/_astro/src/components/game/buyer-card.tsx:25-32`) and sorted last, but channels come from available tools (`src/_astro/src/components/game/grain-sale-wizard.tsx:67-70`, `src/_astro/src/components/game/grain-sale-wizard.tsx:258-269`). |
| Combined grade × standing preview | partial | partial | no | Ladder prints Base/Grade/Standing/Net from the lot quote (`src/_astro/src/game/sale-estimate.ts:122-136`); the wizard shows it beside an itemized ticket (`src/_astro/src/components/game/grain-sale-wizard.tsx:128-171`). |
| Read-only grade at sale | yes | yes | no | Sale confirms only lot, crop and quantity (`src/_astro/src/components/game/grain-sale-wizard.tsx:87-101`); a typed price is declared ignored (`src/_astro/src/components/game/grain-sale-wizard.tsx:249-252`). |
| Cull routing and refusal | partial | partial | no | Cull rows and disposal actions are projected (`src/_astro/src/components/game/florist-bench.tsx:131-136`); the flower sale gate warns when cull settles at the cull price (`src/_astro/src/game/flower-plan.ts:77-90`). |
| Receipt with full ladder and standing delta | partial | partial | no | A shared receipt stage exists (`src/_astro/src/components/game/action-dialog.tsx:115`, `src/_astro/src/components/game/action-dialog.tsx:492-506`); settlement lines name estimates (`src/_astro/src/game/settlement-preview.ts:201-243`), but no standing-delta line is projected. |
| AI cockpit quality job view | no | no | partial | Decision trace shows humanized tool calls, domains and rejections (`src/_astro/src/components/game/decision-trace-panel.tsx:30-48`, `src/_astro/src/components/game/decision-trace-panel.tsx:122-159`); no grade/standing/price summary. |

## Gaps

- **The grade does not survive into the sale row.** `SaleableLotView.grade` is a nullable string with no `flowerGrade` sibling (`src/_elysia/app/src/protocol.ts:1163-1196`), while the persisted flower grade lives on `StorageLotView` (`src/_elysia/app/src/protocol.ts:1580`). The market row, haircut and therefore the wizard ladder all read `lot.grade` (`src/_astro/src/components/game/market-depth.tsx:167-190`, `src/_astro/src/game/sale-estimate.ts:42-55`), so an A-grade bunch reads as ungraded at par.
- **No Grade Inspector.** The lot only expands a flat `<dl>` plus generic gauges (`src/_astro/src/components/game/market-depth.tsx:124-165`, `src/_astro/src/components/game/market-depth.tsx:376-409`), so there is no "why this grade", no dimension bar with a numeric value and no agronomy target for the next lot.
- **Standing has no history surface.** The card deliberately reports "Not published" for the two facts the engine does not keep (`src/_astro/src/components/game/buyer-card.tsx:105-117`), so the last-five outcomes and any standing delta after a sale cannot be shown as a sparkline; they would have to be published by the server first.
- **Buyers are ids.** The card and comparison rows render `counterpartyId` in monospace (`src/_astro/src/components/game/buyer-card.tsx:136`; `src/_astro/src/components/game/market-depth.tsx:448-452`, `src/_astro/src/components/game/market-depth.tsx:649-655`) rather than a band-first human name.
- **Comparison is not a chooser.** `BuyerBoard` builds a sorted comparison for display but never lets a row reprice the selected lot or gate the sale (`src/_astro/src/components/game/market-depth.tsx:543-557`); the wizard's channels are tool names (`src/_astro/src/components/game/grain-sale-wizard.tsx:67-70`), and counterparties appear only as non-interactive badges (`src/_astro/src/components/game/grain-sale-wizard.tsx:272-288`).
- **The ladder's standing belongs to the lot's quote, not the chosen buyer.** `estimateSale` reads `lot.buyerStandingMultiplier` (`src/_astro/src/game/sale-estimate.ts:42-44`, `src/_astro/src/game/sale-estimate.ts:122-135`), so the board cannot show "this buyer's rate" as a selectable value.
- **No receipt standing line.** Settlement receipts store only the posted net and explicitly mark line items as not published (`src/_astro/src/components/game/market-depth.tsx:851-925`), so a "standing 78 → 80" line is not available today.
- **The AI cockpit is a call log, not a quality read.** `DecisionTracePanel` reports tool calls and rejection counts (`src/_astro/src/components/game/decision-trace-panel.tsx:30-48`, `src/_astro/src/components/game/decision-trace-panel.tsx:122-159`); it cannot say which grade the model read or which price it settled.

## Proposed UX

- **Flower Quality card** on the Farmstead board: one card, not a desk — `Flower lots by grade: A 12 · B 8 · C 3 · cull 2`, `best buyer Florist (Trusted 78)`, and one `next lot to sell` button that opens the inspector. Reuse the existing grade mix bar (`src/_astro/src/components/game/florist-bench.tsx:160-176`) and cap it at the four canonical rungs (`src/_astro/src/game/processing-plan.ts:305-311`).
- **Grade Inspector** opened from a bunch lot: four ladder rungs with the current one marked and each rung's haircut (`src/_elysia/app/src/protocol.ts:3568-3573`); dimension rows `stem 45 cm`, `blooms 6`, `turgor 82%`, `damage 3%`, `vase 7 d`, each with a numeric value and a bar; then one plain sentence per weak dimension (`Vase life is the limiting factor — cool within the hour`). Keep the honesty line that no prior grade is published (`src/_astro/src/game/processing-plan.ts:347-353`).
- **Price ladder card** attached to the inspector: `Base $6.50/bunch × 120 · Grade A +0% · Standing 78 (Trusted) ×1.14 · Net $889.20 (estimate)`, with the standing line labelled "the buyer's current rate, not a promise for tomorrow". Reuse `estimateSale` rows and the `<caption>`-labelled ladder table (`src/_astro/src/components/game/grain-sale-wizard.tsx:133-163`).
- **Buyer chooser** replacing the static comparison: rows named `Florist — Trusted, 78 of 100` with band, score, multiplier and estimated net; selecting a row recomputes the ladder. A suspended buyer stays in the list, disabled with `Suspended — deliveries blocked` and a `View standing` link — the same grouped-disabled pattern used for unavailable workers (`src/_astro/src/game/entity-options.ts:60-101`).
- **Sale receipt** keeps the settled ladder and adds `Standing 78 → 80 (+2, on-time delivery)` with a link to the delivery, using the shared receipt stage (`src/_astro/src/components/game/action-dialog.tsx:492-506`) and estimate/settled labelling (`src/_astro/src/game/settlement-preview.ts:31-49`).
- **One lot badge** — letter + word + shape — reused on the bench, the storage passport, the market row and the inspector, so the grade no longer changes identity between surfaces.
- **Cull route** — a `Cull buyer` card and `Route to compost` beside `Sell direct`, built on the existing cull tray (`src/_astro/src/components/game/florist-bench.tsx:131-136`) and flower sale gate (`src/_astro/src/game/flower-plan.ts:28-90`).
- **Warnings** — `This buyer is suspended — sales are blocked`, `Standing fell 8 points after an unfulfilled order`, `Cull grade sells only to the cull buyer`, each rendered by `SaleGateBanner`-style status rows with a next-step action (`src/_astro/src/components/game/sale-gate-banner.tsx:40-141`).
- **AI cockpit strip** — `grade read A · buyer Florist (78) · settled $889.20 · standing +2`, each figure linking to the underlying call in `DecisionTracePanel`.

## Data and server needs

- Add `flowerGrade`, `vaseLifeDaysRemaining`, `stemLengthCm`, `bloomCount`, `turgorPct` and `damagePct` to `SaleableLotView` (`src/_elysia/app/src/protocol.ts:1163-1196`) from the persisted `StorageLotView` fields (`src/_elysia/app/src/protocol.ts:1580-1587`), so the sale row carries the grade the settlement uses.
- Publish the chosen buyer's standing multiplier on the sale quote, or project both multipliers with their owners, instead of the single `buyerStandingMultiplier` on the lot (`src/_elysia/app/src/protocol.ts:1175`).
- Add a buyer display name beside `counterpartyId` in `CounterpartyStandingView` (`src/_elysia/app/src/protocol.ts:1243-1259`) so cards and rows can lead with a human name.
- Publish the standing delta and its reason in the settlement result; the engine currently keeps only a delivery-standing score, so per-delivery outcomes remain a "Not published" fact (`src/_astro/src/components/game/buyer-card.tsx:105-117`) unless the server starts projecting them.
- Expose the canonical haircut ladder already present in `FlowerGradeLadderView` and `FlowerEnterpriseView.gradeLadder` (`src/_elysia/app/src/protocol.ts:3568-3573`, `src/_elysia/app/src/protocol.ts:3613-3617`) to the inspector.
- Redaction/privacy: buyer standing and counterparty names are commercial data; show the farm's own score and band, never another operator's private terms, and keep request ids out of player copy.

## Accessibility

- Keyboard path: Quality card → lot → Grade Inspector → buyer chooser → sale dialog → receipt; focus is trapped in the dialog and returned to the lot card (`src/_astro/src/components/game/action-dialog.tsx:312-339`, `src/_astro/src/components/game/action-dialog.tsx:264`).

- Grades carry letter, word and shape (triangle/square/circle), never colour alone; the existing colour bars (`src/_astro/src/components/game/florist-bench.tsx:36-46`) become redundant emphasis.
- Dimension bars print their numeric value and a one-line text summary; the ladder is a real `<table>` with `<caption>` and column headers (`src/_astro/src/components/game/grain-sale-wizard.tsx:133-159`) and is announced row by row.
- Money and units use tabular figures (`$6.50/bunch`, `120 bunches`, `7 d`); `estimate` is a word chip, not a hue (`src/_astro/src/components/game/market-depth.tsx:817-821`).
- Reduced motion disables ladder fill and count-ups; the OS media query is already honoured (`src/_astro/src/styles/global.css:216`) and the JS path must match.
- At 360 px the ladder stacks label above value, buyer rows keep 44 px targets, and no table forces horizontal page scroll; accessible names match visible content (`Florist — Trusted, 78 of 100`, not an id). Axe must report no serious/critical findings on the inspector and dialog.

## Player mental model and learnability

- **Prerequisites:** the student knows a bunch lot has a grade and that a buyer's price differs from the base market price.
- **Likely misconception:** the grade can be improved at the sale screen. It is earned at harvest, so the sale form must show the grade as read-only text with its source (`graded at harvest, day 88`) and the inspector's hints must point at agronomy, not the form.
- **First success:** inspect an A-grade lot, compare two buyers' standing-adjusted quotes and sell at the better one.
- **Teaching order:** read the ladder → inspect the dimensions → compare buyers → sell → watch standing move.
- **Safe practice:** the first sale is one lot against two known buyers, no suspension and no possible standing loss; the sale always has a preview and an estimate marker (`src/_astro/src/components/game/action-dialog.tsx:427-428`).

## Usability risks

- **Trying to relabel a lot at sale** — prevention: grade is read-only with a source line, and sale commits only lot/crop/quantity (`src/_astro/src/components/game/grain-sale-wizard.tsx:87-101`); recovery: inspector hints name longer stems or cooler handling, not a form field.
- **Selling to a suspended buyer** — prevention: the chooser row is disabled with the suspension authority (`src/_astro/src/components/game/buyer-card.tsx:25-32`); recovery: `View standing` and an alternative open buyer, mirroring the "every buyer is suspended" route (`src/_astro/src/components/game/market-depth.tsx:585-590`).
- **Misreading the haircut ladder** — prevention: each rung prints a haircut number and a reason (`src/_elysia/app/src/protocol.ts:3568-3573`); recovery: the ladder updates live with the chosen buyer.
- **Losing standing without a cause** — prevention: the receipt carries the delta and reason; recovery: each delta links to the delivery. Until the server publishes outcomes, show `Not published` rather than inventing one (`src/_astro/src/components/game/buyer-card.tsx:105-117`).
- **Trust risk — the board quote differing from the payout** — prevention: one shared ladder includes the flower grade and is tagged estimate; the footer already says final settlement comes from the elevator ticket (`src/_astro/src/components/game/market-depth.tsx:366-370`); recovery: the receipt compares estimate with settled net.
- **Disabled-option risk** — a suspended or grade-ineligible buyer keeps its row with `Suspended — deliveries blocked` / `Takes A and B only`, never a silent disappearance.

## Emotional experience and pacing

- **Before:** curiosity about why a bunch graded as it did.
- **During:** analytical engagement with the dimension rows and the buyer comparison; the decision surface stays calm at level 1.
- **After:** pride when an A-grade earns a premium; motivation, not shame, at a C.
- **Peak and ending:** the combined grade-and-standing ladder settling is the peak; the receipt with both multipliers and the standing delta is the ending. Remove the feeling that the grade was a black box.

## Juice and feedback moments

- **Inspector open** (level 1): the current rung highlights with its haircut and reason; reduced motion: same; sound: none.
- **Buyer comparison** (level 1): the ladder recomputes as the selection changes, numbers stay exact; reduced motion: same; sound: none.
- **Sale settled** (level 2): the net counts up as grade and standing apply, then stops exactly on the settled value; reduced motion: final net with both multipliers; sound: coin drop, opt-in.
- **Standing band change** (level 2): band name steps up or down with the outcome; reduced motion: instant band; sound: none. Never celebrate a standing drop.

## Open questions

- Is a letter grade enough, or do students need each dimension score explained one by one before the ladder means anything?
- Should the cull buyer appear with the first cull lot, or earlier as a standing warning, and does early exposure spoil the first-success moment?
- Does showing the standing multiplier build trust or invite gaming — and does a "current rate, not a promise" caveat actually change behaviour?

## Acceptance criteria

- [ ] A student can inspect a grade, compare buyers and sell without reading JSON or a tool name.
- [ ] Every grade shows its haircut and the reason behind it; the inspector never invents a prior grade.
- [ ] The grade cannot be edited at sale time, and the UI says it came from the lot.
- [ ] Standing is shown with band, score and whichever outcomes the engine publishes; missing history reads "Not published".
- [ ] The combined grade-and-standing price is previewed before settlement and matches the receipt.
- [ ] A suspended buyer blocks the sale with an explanation and an alternative open buyer.
- [ ] The result is visible in the journal/inbox and inspectable from the lot.
- [ ] A failed sale leaves the lot, cash and standing unchanged.
- [ ] No raw tool name, JSON or buyer id appears on the market board; buyers are named and banded.
- [ ] Every number is bounded and unit-labelled: whole bunches capped by the lot, haircut and multiplier as %, net as $/bunch.
- [ ] Current state sits beside the choice: grade and standing band stay visible while quantity changes.
- [ ] The sale ends in an in-dialog receipt with the full ladder and the standing change.
- [ ] The 360 px inspector and sale dialog have no horizontal overflow and pass axe with no serious/critical findings.
- [ ] A test names the seam: an A-grade storage lot is not printed as `ungraded` on the saleable-lot row.

## Core dependencies (out of scope)

- Exact grade haircuts, dimension thresholds and the standing-to-price formula are engine calibration; the UI displays stable values (`src/_elysia/app/src/protocol.ts:3568-3573`).
- Which grades a buyer accepts, and buyer catalog records and display names, are catalog truth.
- Grade derivation from stand health and post-harvest decay, and standing bounds and the events that move standing, are engine rules; the UI explains outcomes and never recomputes them.
- Per-delivery standing outcomes and a payment record are not persisted by the engine (`src/_astro/src/components/game/buyer-card.tsx:105-117`); a sparkline requires a server projection, not a UI reconstruction.
