# Variety selection - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/56-variety-selection-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Crop desk publishes a static variety table, seed lots and population gauges, per-field lime verdicts and a seed-production/refuge card, and the generic action dialog gives almost every action a Review-then-Confirm-with-receipt path. What is missing is the *seed board* the prompt imagines: no field-fit card, no honest maturity/cold-risk ranking, no market strip beside the comparison, no order drawer that carries deposit and implied acres, and no variety identity on the stand or at harvest. The strongest current evidence is a self-declared engine gap: the variety section prints "Not published - seed and harvest lots do not carry a crop or variety binding to the dashboard" (`src/_astro/src/components/game/crop-desk.tsx:1181-1185`), which means the payoff half of this persona cannot be built in the client alone.

## What the prompt asks for

- A Seed board on the Crop desk with a field-fit card, a variety comparison table, an Order drawer, a Stewardship panel and a market-offers strip.
- A field-fit read: soil class with its fixed ceiling, compaction, stone risk, lime age, water and the last three crops, each as a chip with a word and a value.
- A variety ranking by maturity, remaining GDD and frost risk, explicitly labelled as general guidance rather than field-specific.
- Market offers kept visually separate from the ranking, never merged into it.
- An order flow: product/variety pickers, bags as a whole-number stepper bounded by stock cap and cash, acres implied, deposit, delivery date, refuge acres and total, with a pending-order list and a refund-preview cancel.
- Planting that binds variety, machine and operator, and records the variety on the stand card.
- Stewardship counted from real refuge and cleanout evidence, with a relicense path for saved trait seed and a visible refusal consequence.
- A payoff read: seed premium, establishment, class/stone/lime effects, yield, grade and settlement reconciled against last year's variety on the same field.
- Honest gaps: "general ranking - not adjusted for this field", "no offer today" with a refresh time, and a reason on any blocked Order control.
- Keyboard path with focus trap/restore, non-colour ranking, units everywhere, compact table plus text export, 8th-grade first-use explanations, reduced motion, and 360 px with no horizontal overflow and axe-clean surfaces.

## Current UX support

Legend: yes = a named dashboard surface covers it; partial = a raw record, generic form or read tool covers part of it; no = nothing in the dashboard covers it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Variety comparison table | yes | partial | no | Static rows of maturity offset, yield potential, disease resistance and seed-cost premium (`crop-desk.tsx:1116-1177`), fed by `varietyCatalog()` (`input-plan.ts:948`). |
| Ranking with maturity/cold-risk trade-offs | no | no | no | No rank column, no remaining-GDD or frost input; catalog offsets only (`crop-desk.tsx:1149-1174`). |
| "General ranking - not adjusted for this field" label | no | no | no | The only caveat printed is the missing crop/variety binding, not field adjustment (`crop-desk.tsx:1181-1185`). |
| Field-fit card (soil, stone, lime, water, history) | partial | partial | no | Scattered: pH/lime verdict (`lime-card.tsx:129-149`, `276-351`), stone load/ceiling meter (`field-pass-planner.tsx:55-115`, `field-ops-plan.ts:36-80`), soil water/trafficability (`field-desk.tsx:1192-1326`); no single card. |
| Market offers beside the ranking | no | partial | no | Shop products show name/category/price/on-hand (`shop-dialog.tsx:69-109`); nothing on the Crop desk separates offers from genetics. |
| Order drawer with unit price, on-hand, arriving, cash after, delivery | partial | partial | no | Generic deal lines from `orderLines()` (`action-summary.ts:78-198`) shown in "The deal" (`action-dialog.tsx:753-784`). |
| Deposit, restocking share, implied acres | no | no | no | No deposit or acres-implied line in the summary; only on-hand/pending/cash/delivery (`action-summary.ts:120-171`). |
| Pending-order list with cancel/refund | no | partial | no | Pending quantities folded into "Already on farm" (`action-summary.ts:133-142`); cancel exists only as a registry tool, not a basket surface. |
| Plant binds field, seed units, machine, operator | yes | yes | no | Plant action with field/machine/operator targets and optional variety/population (`action-catalog.ts`, `action-fields.ts`); Review/Confirm/receipt in `action-dialog.tsx:115-196`. |
| Refuge required vs planted from real evidence | partial | partial | no | Harvested seed lots show refuge acres/total/required pct/met and cleanout hours (`seed-production-card.tsx:102-127`); no order-time refuge line. |
| Saved-seed relicense path with fine | yes | yes | no | Saved-trait block states planting is refused, prints the fine and offers a Relicense button (`seed-production-card.tsx:135-161`). |
| Variety identity on the stand | no | no | no | Stand card shows cropId, emergence, crust loss and establishment credit but no variety tag (`field-stand-card.tsx:440-569`). |
| Harvest comparison by variety / last year | no | no | no | No variety binding exists server-side; the desk says so explicitly (`crop-desk.tsx:1181-1185`). |
| First-use hints, teaching empty state, compact/export | partial | partial | no | Generic hints cover plant/till/fertilize (`hints.ts:5-9`); glossary explains seed-sku/refuge/relicense (`glossary.ts:676-714`); no variety-specific hint, compact mode or text export. |

## Gaps

- **No Seed board.** The pieces live in unrelated Crop desk sections: seed lots and population (`crop-desk.tsx:1019-1083`), varieties (`1085-1188`), lime verdict (`lime-card.tsx:207-381`) and seed production (`seed-production-card.tsx:22-242`). There is no shared field context across them.
- **The table cannot answer "which variety for Field 5?"** No field id, soil class or GDD enters it; rows are catalog offsets (`crop-desk.tsx:1149-1174`), so the "not adjusted for this field" honesty rule cannot even be displayed.
- **The deal is incomplete before Confirm.** `orderLines()` stops at unit price, on-hand, cost est, cash after and delivery (`action-summary.ts:122-171`). Deposit, restocking share and implied acres are absent, so the button can still reveal a new number.
- **Stewardship is backwards-looking.** `SeedProductionCard` audits *harvested* lots (`seed-production-card.tsx:27`, `67-187`); an order-time refuge argument is only an optional number field in `action-fields.ts`, with no required-versus-registered readout.
- **No variety on the stand.** `field-stand-card.tsx:460-470` shows a `cropId` badge but never a variety, breaking the causal chain from the seed choice to emergence.
- **No payoff closure.** Both the variety table and the seed card print "Not published" for the missing binding (`crop-desk.tsx:1181-1185`); there is no last-year comparison surface.
- **Empty state is not a teacher.** "No seed lots reported." (`crop-desk.tsx:1021-1022`) gives no next action; the prompt wants "compare, then order before the planting window."
- **No compact mode or text export** for the comparison table, both explicit prompt requirements.

## Proposed UX

- **One Seed board** under the Crop desk field strip, with tabs Compare / Order / Stewardship and a persistent field-fit card above them. Reuse the existing Card/Tabs/Badge/MetricGauge vocabulary and the desk shell; no new global navigation.
- **Field-fit card:** a chip row for soil class and its fixed ceiling, compaction band, stone risk (`field-ops-plan.ts:36-80` already computes load-vs-ceiling and hours at 3 ac/h), lime age in seasons, soil water against capacity (`field-desk.tsx:1233-1257`), and the last three crops. Each chip carries a word plus a value; a missing value says "not published" with the read that would supply it — matching the honesty pattern at `water-desk.tsx:1903-1907`.
- **Compare tab:** rows per variety with rank, maturity word (early/mid/full) plus day offset, a cold-risk word, yield potential, seed cost per acre, disease resistance and a one-line "why this ranks". A footnote reads "General ranking - not adjusted for this field"; field fit stays a *separate* column so the honest gap is visible. A Compact toggle renders one card per variety at 360 px, plus a text export of the same rows.
- **Market strip:** a thin band above the table, divided by a rule and labelled "Market offers - not part of the ranking"; a destination with no offer shows "no offer today" and the board's refresh time rather than a zero. Offers come from the existing Shop product rows (`shop-dialog.tsx:88-97`), not a new catalog.
- **Order drawer:** reuse `action-dialog.tsx` step/preview/receipt stages. Product and variety pickers come from `entity-options.ts`; bags are a whole-number stepper bounded by stock cap and cash, with acres implied shown beside it. Above Confirm, "The deal" (`action-dialog.tsx:753-784`) must show unit price × bags, deposit, cash after, delivery date, refuge acres still owed and total. A blocked Order writes its reason on the button face (`title`/adjacent text as in `action-dialog.tsx:846-858`) and names the smallest fix.
- **Pending-order list:** ETA, short-fill or strike chip, and Cancel with a refund preview naming the restocking share; the row and the basket show identical numbers after dismissal, in the same persistence model as the receipt stage (`action-dialog.tsx:1043-1083`).
- **Stewardship tab:** counted refuge required vs planted, cleanout hours, SKU/variety gate, documents filed, next required evidence, and the saved-seed relicense block with its fine (`seed-production-card.tsx:135-161`). A breach consequence that the engine decides at settlement prints "Not published" rather than a guess, as it does today (`seed-production-card.tsx:129-134`).
- **Stand card after planting:** add a variety tag next to the cropId badge (`field-stand-card.tsx:460-464`), with seeds/ac and the establishment credit's stated basis (`field-stand-card.tsx:543-569`), so the genetics are visible where emergence is watched.
- **Primary flow:** field → field-fit chips → sort Compare → open one variety → Order drawer shows the full deal → Confirm → pending row → plant binds variety + machine + operator → stand card tags variety → harvest comparison appears at settlement. All actions reuse the plan tray (`plan-tray.tsx`) as "order → plant → file stewardship document".

## Data and server needs

- A seed-offer projection on the Crop desk: per destination, today's price, stock and refresh time, keyed by product and variety — the server already publishes input prices and supply shocks (`protocol.ts:3263`, `market-desk.tsx:1009-1172`).
- Deposit and restocking-share fields on order details and on the pending-input projection (`protocol.ts:4746`) so `action-summary.ts` can print them.
- A crop/variety binding on seed and harvest lots. The dashboard already states this is missing (`crop-desk.tsx:1181-1185`); until the engine publishes it, the stand tag and last-year comparison are honest "not published" states, not client guesses.
- A per-field fit projection combining soil class ceiling, compaction, stone risk, lime age and history in one block, reusing values the lime, stone (`field-ops-plan.ts:36-80`) and water (`field-desk.tsx:1192-1326`) boards already read.
- Remaining-GDD and frost-risk inputs, or a server-side rank with its stated basis; without one the client must not imply a field-adjusted order.
- Privacy: all of the above are farm-state projections already present in the session view; no operator keys or provider data belong on this surface (`redact.ts:25-45`).

## Accessibility

- Full keyboard path: map → Crop desk → Seed board tab → comparison row → Order drawer → Confirm; focus is trapped in the dialog and restored to the originating row (`action-dialog.tsx:264`, focus handling in the dialog primitive).
- No colour-only ranking: the rank number and maturity word carry the order; the cost premium keeps its sign (`crop-desk.tsx:1160-1173`).
- Units on every number: seeds/ac, bags, $/ac, days, %, with tabular figures as the existing tables do (`crop-desk.tsx:1116`).
- Compact mode and a text export of the comparison table are required; at 360 px it becomes one card per variety with the same cost and maturity labels and no horizontal scroll.
- Reduced motion stops row reordering; the new order appears in its final position at once, consistent with the reduced-motion policy (`global.css`).
- Maturity, refuge, cleanout, GDD and seed SKU are explained on first use — glossary entries already exist for GDD, seed SKU, seed refuge and seed relicense (`glossary.ts:44`, `676-714`); "maturity" and "cleanout" need new entries or a linked gloss.
- The Confirm control is a 44 px sticky footer target on narrow widths; axe serious/critical clean on the board and drawer; each row's accessible name reads variety, maturity and cost per acre, matching the visible row.

## Player mental model and learnability

- **Prerequisites:** varieties differ; fields differ; seed costs money and arrives later; some crops need refuge.
- **Likely misconception:** the highest-yielding variety is always best. The comparison must show cost, maturity risk and field fit beside yield, and the "not adjusted" label must be unmissable.
- **First success:** order one variety, see it planted, and see its name on the stand card — currently blocked by the missing variety binding, so the achievable first success today is a reviewed order with a complete deal and receipt.
- **Teaching order:** field fit → comparison honesty → order deal → planting → stewardship → harvest comparison.
- **Safe practice:** practice mode; an order can be cancelled before delivery with a refund preview, and a planting is previewed (`action-dialog.tsx:427-428`) before it binds.

## Usability risks

- **The general ranking is read as field-specific** - prevention: the table labels itself "not adjusted for this field" and the field-fit card sits directly above; recovery: the fit column shows the local modifiers that differ.
- **A short fill or supplier strike is discovered at planting** - prevention: pending-order state, ETA and shock badge on the seed board (the shock fields already exist at `action-summary.ts:174-195`); recovery: alternate varieties from the comparison or a new order.
- **A disabled Order button with an invisible reason** - prevention: when stock cap, cash or refuge blocks the order, the reason and blocking number are written on the button (the dialog already exposes `planBlockedReason` at `action-dialog.tsx:846-858`); recovery: offer the smallest fix as a link.
- **Trust risk - a missing market quote read as zero** - prevention: "no offer today" with the refresh time, and the ranking keeps its own column; recovery: the market strip reopens the Shop board.
- **Trust risk - a saved-seed fine is a surprise** - prevention: the plant preview names the trait restriction and fine (`seed-production-card.tsx:135-145`); recovery: relicense or buy certified seed.

## Emotional experience and pacing

- **Before:** curiosity and mild season anxiety, anchored by the field-fit card.
- **During:** deliberate comparison of honest trade-offs, then the relief of a staged order with the full deal visible.
- **After:** anticipation while the stand emerges; pride or a lesson at harvest.
- **Peak and ending:** the peak is a matched field outyielding its neighbour; the ending is the variety-trial summary. Remove the feeling of gambling: every choice shows its reasons.

## Juice and feedback moments

- **Variety ordered** (level 2): the order row locks with the delivery chip and the pending list updates; reduced motion: static row; sound: one paper sound, opt-in.
- **Stand planted** (level 2): the field tile fills with the crop colour and the variety tag appears; reduced motion: colour and tag only; sound: none.
- **Refuge met** (level 2): the stewardship row turns to met with the acre numbers; reduced motion: static row; sound: none.
- **Harvest comparison** (level 3): the variety's yield line settles against last year's; reduced motion: final lines; sound: none.
- Decision surfaces (Compare, Order drawer) stay at level 1; no confetti or screen shake, per the attention budget.

## Open questions

- Should the ranking ever read field data, or is a separate field-fit score the honest design given the engine publishes no rank?
- How many varieties can a student compare before the table becomes noise, and at what point does a compact card view beat a table?
- Is the harvest comparison the right reward, or does the stand card need a mid-season variety readout before the binding gap is closed?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The ranking is labelled general and kept separate from market offers.
- [ ] The order shows cost per acre, deposit, delivery date and refuge requirement before Confirm, and Confirm reveals no new number.
- [ ] Planting shows the variety and the seed actually consumed on the stand card, or states that the binding is not published.
- [ ] Refuge and cleanout are counted from real planted/harvested evidence, not caller claims.
- [ ] A saved-seed or unlicensed lot is refused with the relicense or certified-seed path and its fine.
- [ ] Bags are a whole-number stepper bounded by stock cap and cash, with implied acres shown.
- [ ] Variety and field are pickers; no SKU or id is typed by hand.
- [ ] The drawer keeps its receipt until dismissed, and the pending list shows the same numbers.
- [ ] At 360 px the comparison has no horizontal overflow and every row keeps cost and maturity labels.
- [ ] A blocked order names its reason on the control, and axe reports no serious or critical violation on the board or drawer.

## Core dependencies (out of scope)

- Variety traits, yield potential, maturity and any rank or cold-risk score are catalog/engine truth; the client must not invent a rank.
- Soil-class yield multipliers, lime staleness, compaction and stone damage are engine models (`field-ops-plan.ts` only reads published stone fields).
- Seed pricing, deposits, restocking share, supplier fills and strikes are engine rules; the client only projects them.
- Refuge and seed-SKU gates, stewardship fines and specialty settlement are engine authority (`seed-production-card.tsx:129-134` already declines to guess a consequence).
- A crop/variety binding on seed and harvest lots is required before stand tagging and last-year comparison can be real; until then the UI shows "not published."
