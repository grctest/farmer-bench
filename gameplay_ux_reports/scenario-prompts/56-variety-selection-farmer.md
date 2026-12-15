# Variety selection - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/56-variety-selection-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Crop desk publishes a variety table, seed lots, per-field pH and a seed-stewardship card, but there is no field-fit card, no honest ranking, no market strip beside the comparison, no order drawer that stages the deal, and no variety identity on the stand or at harvest.

## What the prompt asks for

- A Seed board on the Crop desk with a field-fit card, a variety comparison, a market-offers strip, an order drawer and a stewardship panel.
- A field-fit read: soil class and its ceiling, compaction, stone risk, lime age, water and the last three crops, each as a chip with a word and a value.
- A variety ranking by maturity, remaining GDD and frost risk, explicitly marked as general guidance rather than field-specific.
- Market offers kept visually separate from the ranking, never merged into it.
- An order flow for variety, seed units with acres implied, deposit, delivery date, refuge acres and total, plus a pending-order list with cancel and refund preview.
- Planting that binds variety, machine and operator, and records the variety on the stand.
- Stewardship counted from real refuge and cleanout evidence, with a relicense path for saved trait seed.
- A payoff read: seed premium, establishment, class and stone effects, yield, grade and settlement reconciled against last year.
- Keyboard path, non-colour ranking, units everywhere, compact table and text export, reduced motion, 8th-grade copy with maturity/refuge/cleanout/GDD/SKU explained on first use.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Field-fit card (soil, stone, lime, water, history) | partial | partial | no | Scattered across pH gauges `crop-desk.tsx:973-999`, pH band and lime ceiling `crop-desk.tsx:951-961`, lime verdict `lime-card.tsx:206-381`, stone survey `field-pass-planner.tsx:53-114` and water board `field-desk.tsx:1197-1326`; no single card. |
| Variety table | yes | partial | no | `crop-desk.tsx:1079-1182` renders maturity offset, yield potential, disease resistance and seed-cost premium from `input-plan.ts:946-1015`; static and unsorted. |
| Ranking with maturity/cold-risk trade-offs | no | no | no | No rank column and no remaining-GDD or frost input; the table prints catalog offsets only (`crop-desk.tsx:1153-1167`). |
| "General ranking - not adjusted for this field" honesty label | no | no | no | The only caveat concerns lot binding (`crop-desk.tsx:1175-1179`), not field adjustment. |
| Market offers beside the ranking | no | partial | no | Seed products live in the shop seeds tab (`shop-dialog.tsx:78-95`); nothing on the Crop desk separates offers from genetics. |
| Order drawer with deal summary | partial | partial | no | The generic order form has product/quantity and optional delivery/refuge (`action-fields.ts:312-315`, `480-517`); `action-summary.ts:75-166` shows unit price, on-hand, cost, cash after and delivery, but not deposit or acres implied. |
| Pending-order list with cancel/refund | no | partial | no | A pending count is folded into "Already on farm" (`action-summary.ts:130-139`); cancel is only the Manual `cancel_input_order` tool (`src/farmbench/tools/registry/inputs.ts:492-498`). |
| Plant with variety, seed units, machine, operator | partial | yes | no | Plant action binds field, machine and operator (`action-catalog.ts:152-166`); variety/population/depth are optional dialog fields (`action-fields.ts:314-318`, `521-547`). |
| Stewardship panel (refuge planted vs required, cleanout, SKU) | partial | partial | no | Seed production card `seed-production-card.tsx:15-241`, refuge line `110-116`, saved-seed block `134-161`; it audits harvested lots, not an ordered or planted trait variety. |
| Refuge fields on an order | yes | yes | no | Optional refuge acres/total (`action-fields.ts:504-517`) with a cross-check (`action-catalog.ts:2528-2538`). |
| Variety identity on the stand | no | no | no | Stand card has no variety tag (`field-stand-card.tsx:469-540`); seed lots carry `variety` on the server (`protocol.ts:4025-4033`) but it never reaches the field card. |
| Harvest comparison by variety | partial | partial | no | Lot and field performance exists, but no variety attribution and no last-year comparison on the Crop desk. |
| Saved-seed relicense path | yes | yes | no | Saved-seed block with the fine and a Relicense button (`seed-production-card.tsx:134-161`). |
| Teaching, empty state, compact/export | no | no | no | No variety hint in `hints.ts:6-8`; "No seed lots reported" instead of a next step (`crop-desk.tsx:1015-1016`); no compact mode or text export. |

Legend: yes = a named dashboard surface covers it; partial = a raw record, generic form or read tool covers part of it; no = nothing in the dashboard covers it.

## Gaps

- There is no Seed board: the pieces sit in five unrelated Crop desk sections - seed lots and population (`crop-desk.tsx:1013-1077`), varieties (`1079-1182`), pH (`951-999`), amendments (`1001-1005`) and seed production (`1007-1011`).
- The variety table cannot answer "which variety for Field 5": there is no field input, no rank, no sort, no cold-risk band and no "why this ranks" line.
- Market offers are off the desk, so comparing genetics against destination prices means leaving the comparison (`shop-dialog.tsx:78-95`).
- The order dialog never states the deposit, the acres implied by bags, or the refuge line as part of the deal before Confirm; `action-summary.ts:75-166` stops at cost and cash after.
- Stewardship is backwards-looking: `SeedProductionCard` audits seed already harvested, while a refuge on an in-flight order only exists as two optional number fields (`action-fields.ts:504-517`).
- The stand card never says which variety is in the ground, so the player cannot connect the seed decision to the emergence they see.
- No empty state teaches "compare, then order before the planting window"; the section just reports emptiness (`crop-desk.tsx:1015-1016`).
- The population gauge (`crop-desk.tsx:1057-1072`) has no target band, so "too thick" and "too thin" are unreadable.

## Proposed UX

- **One Seed board** under the Crop desk field strip with three tabs - Compare, Order, Stewardship - and a persistent field-fit card above them. Reuse the existing desk shell and card vocabulary; no new global navigation.
- **Field-fit card:** a chip row for soil class with its fixed ceiling, compaction band, stone risk, lime age in seasons, soil water against capacity, last three crops and standing/planned crop. Each chip carries a word plus a value; a missing value says "not published" with the read that would provide it.
- **Compare tab:** rows per variety with rank number, maturity (early/mid/full word plus day offset), cold-risk word, yield potential, seed cost per acre, disease resistance and a one-line "why this ranks" sentence. A sort control (fit, maturity, cost) and a footnote: "General ranking - not adjusted for this field."
- **Field fit stays a separate column**, never folded into the rank, so the honest-gap rule in the prompt is visible rather than implied.
- **Market strip:** a thin strip above the table, separated by a rule and labelled "Market offers - not part of the ranking"; a destination with no offer shows "no offer today" and the board's refresh time rather than a zero.
- **Order drawer:** product and variety pickers, bags as a whole-number stepper with acres implied, unit price x bags, deposit, delivery date, refuge acres still owed, cash after and total, all above Confirm. Blocked orders write the reason on the button face and name the smallest fix.
- **Pending-order list** under the deal: ETA, short-fill or strike chip, and Cancel with a refund preview that names the restocking share.
- **Stewardship tab:** a counted bar of refuge required versus planted, cleanout hours, SKU gate, documents filed, next required evidence, and the relicense block with its fine.
- **Stand card after planting:** a variety tag, seeds per acre, establishment factors and the expected-yield note, so the genetics are visible where the player watches emergence.
- **Primary flow:** select field -> read field-fit chips -> sort compare -> open one variety -> order drawer shows deal -> Confirm -> pending row -> plant binds variety and machine/operator -> stand card tags the variety -> harvest comparison appears at settlement.

## Data and server needs

- A seed-offer projection on the Crop desk: per destination, today's price, stock and refresh time, keyed by product and variety.
- Order deposit and restocking share surfaced in `order_input` details and in the pending-input projection that already feeds `action-summary.ts:105-116`.
- A crop/variety binding on seed and harvest lots so the variety can reach the stand card and the harvest comparison; the dashboard already states this binding is missing (`crop-desk.tsx:1175-1179`).
- A per-field fit projection carrying soil class ceiling, compaction, stone risk, lime age and history in one block, reusing values the lime, stone and water boards already read.
- Refuge required versus planted for an ordered or planted trait variety, not only for harvested seed lots (`seed-production-card.tsx:110-116`).
- Remaining-GDD and frost-risk inputs for the ranking, or an explicit server-side rank with its basis.

## Accessibility

- Full keyboard path: map -> Crop desk -> Seed board tab -> comparison row -> order drawer -> Confirm; focus trapped in the dialog and restored to the row (`action-dialog.tsx:137`, `216-235`).
- No colour-only ranking: the rank number and the maturity word carry the order; the cost premium keeps its sign.
- Units on every number: seeds/ac, bags, $/ac, days, %.
- The comparison table needs a compact mode and a text export; at 360 px it becomes one card per variety with the same cost and maturity labels and no horizontal scroll.
- Reduced motion stops row reordering; the new order appears in its new position at once.
- Maturity, refuge, cleanout, GDD and seed SKU are explained on first use, linking to the existing glossary entries (`glossary.ts:691-696`).
- The Confirm control is a 44 px sticky footer target on narrow widths; axe serious/critical clean on the board and drawer.

## Player mental model and learnability

- **Prerequisites:** varieties differ; fields differ; seed costs money and arrives later; some crops need refuge.
- **Likely misconception:** the highest-yielding variety is always best. The comparison must show cost, maturity risk and field fit beside yield.
- **First success:** order one variety, see it planted, and see its name on the stand card.
- **Teaching order:** field fit, then comparison, then order, then planting, then stewardship, then the harvest comparison.
- **Safe practice:** practice mode; an order can be cancelled before delivery with a refund preview, and a planting is previewed before it binds.

## Usability risks

- **The general ranking is read as field-specific** - prevention: the table labels itself "not adjusted for this field" and the field-fit card sits above it; recovery: the fit column shows the local modifiers that differ.
- **A short fill or supplier strike is discovered at planting** - prevention: pending-order state and ETA on the seed board; recovery: alternate varieties from the comparison or a new order.
- **A disabled Order button with an invisible reason** - prevention: when stock cap, cash or refuge blocks the order, the reason and the blocking number are written on the button; recovery: the smallest fix (cut bags, add refuge acres, wait for delivery) is offered as a link.
- **Trust risk - a missing market quote read as zero** - prevention: "no offer today" with the refresh time, and the ranking keeps its own column; recovery: the market strip reopens the board.

## Emotional experience and pacing

- **Before:** curiosity and mild season anxiety, anchored by the field-fit card.
- **During:** deliberate comparison of honest trade-offs, then the relief of a staged order.
- **After:** anticipation while the stand emerges; pride or a lesson at harvest.
- **Peak and ending:** the peak is a matched field outyielding its neighbour; the ending is the variety-trial summary. Remove the feeling of gambling: every choice shows its reasons.

## Juice and feedback moments

- **Variety ordered** (level 2): the order row locks with a delivery chip and the pending list updates; reduced motion: static row; sound: one paper sound, opt-in.
- **Stand planted** (level 2): the field tile fills with the crop colour and the variety tag appears; reduced motion: colour and tag only; sound: none.
- **Harvest comparison** (level 3): the variety's yield line settles against last year's; reduced motion: final lines; sound: none.

## Open questions

- Should the ranking ever read field data, or is a separate field-fit score the honest design?
- How many varieties can a student compare before the table becomes noise?
- Is the harvest comparison the right reward, or does the stand card need a mid-season readout?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The ranking is labelled general and kept separate from market offers.
- [ ] The order shows cost per acre, deposit, delivery date and refuge requirement before Confirm.
- [ ] Planting shows the variety and the seed actually consumed on the stand card.
- [ ] Refuge and cleanout are counted from real planted acres, not caller claims.
- [ ] A saved-seed or unlicensed lot is refused with the relicense or certified-seed path.
- [ ] Bags are a whole-number stepper bounded by stock cap and cash, with implied acres shown.
- [ ] Variety and field are pickers; no SKU or id is typed by hand.
- [ ] The drawer keeps its receipt until dismissed, and the pending list shows the same numbers.
- [ ] At 360 px the comparison has no horizontal overflow and every row keeps cost and maturity labels.
- [ ] A blocked order names its reason on the control, and axe reports no serious or critical violation on the board or drawer.

## Core dependencies (out of scope)

- Variety traits, yield potential and maturity are catalog/engine truth.
- Soil-class multipliers, lime staleness, compaction and stone damage are engine models.
- Seed pricing, deposits, supplier fills and strikes are engine rules.
- Refuge and seed-SKU gates, stewardship fines and specialty settlement are engine authority.
