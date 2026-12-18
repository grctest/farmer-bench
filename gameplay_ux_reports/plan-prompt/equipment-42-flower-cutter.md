# Flower cutter - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/equipment-42-flower-cutter.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

**Partially supported** - the cutter is a real catalog machine with the exact two-crop scope, a `cut_flowers` work-order operation, a flower-cutter specialty with per-acre hours, 2,500 stems/h and wage postings, a cooler gate at settlement, and a strong post-harvest Florist bench. But there is no Guided cut flow, no pre-cut dialog with crew, estimate and cooler space, no bloom-stage readout (the engine still does not publish it), no rain-on-bloom warning, and no pass card that keeps the labour receipt. New this run: the field stand prints the enabling tool verbatim ("cut with ..."), and the cutter is catalogued as `kind: "mower"`, so its identity as a crew-operated flower machine rests entirely on the crop scope.

## What the prompt asks for

- The cutter as a real machine with a crew: acquire on a 7-day lead, mount on a tractor, bind a qualified crew, cut at a stem rate, pay wages.
- The exact scope: `cut_flowers` and `sunflower_flowers` only, never a combine, corn header or mower.
- Bloom stage, rain, cooler capacity and grade as the core decisions.
- Per-cut labour hours and the wage bill visible.
- Wear, service, repair, lay-up, resale and NAV.
- Guided Farm: shop card "Flower cutting implement", field quick action "Cut flowers", plan-queue chore, Inbox bunch report, journal, cooler card, crew panel, "Cut before the rain" suggestion.
- Manual: buy, lease, configure, a cutting work-order form with crew binding, cooler handoff.
- AI cockpit: a trace of the cutter, crew, per-cut hours, bloom decision, cooler destination and sale.
- A pre-cut review with estimate-labelled stems, hours, wages and cooler space, and a pass card that is the receipt.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Cutter as a distinct machine with prices and a 7-day lead | partial | partial | no | dealer prices and lead (`shop-dialog.tsx:157-174`); catalog `equipment.json:749-774` |
| Two-crop scope enforced | partial | partial | no | catalog scope `equipment.json:766-767`; crop-scope gate `machine-capability.ts:522-554`; the shop prints raw ids (`shop-dialog.tsx:175-184`) |
| `cut_flowers` work order operation | partial | partial | no | listed in `WORK_ORDER_OPERATIONS` (`work-orders.ts:94`); specialty map `scheduler/index.ts:265`; no Guided action starts it |
| Qualified crew and specialty | partial | partial | no | `FLOWER_CUT_SPECIALTY` min skill 0.6 (`labor.ts:13-17`); specialty label `workforce.ts:44`, task map `:132`; worker options `action-fields.ts:175` |
| Per-cut hours and wage posting | partial | partial | no | hours per acre 12/8 and 2,500 stems/h (`labor.ts:19-35`); postings `labor.ts:202`, `:349-353`; no UI shows the estimate before the cut |
| Cooler capacity gates the cut | partial | partial | no | cooling gate queues the harvest (`crop-completion.ts:1470-1486`); cooler capacity `infrastructure-assets.ts:370-380`; the Florist bench shows cooler state after the fact (`florist-bench.tsx:90-128`) |
| Bloom stage and rain decision | no | no | no | the stand says bloom stage is not published and shows GDD instead (`field-stand-card.tsx:591-594`); no rain-on-bloom warning exists |
| Bunch grade and sale value | partial | partial | no | Florist grade ladder and haircuts (`florist-bench.tsx:43-46`, `:276-295`); grade mix `:78-88`; market price not published `:271` |
| Enterprise budget with labour, cooler, packing, cull | partial | partial | no | `FlowerEnterpriseView` (`protocol.ts:3598`); rendered `florist-bench.tsx:162-187` |
| Wear, service, repair, lay-up, resale, NAV | partial | partial | no | machine dossier and care wizard (`equipment-desk.tsx:713-760`, `:840`); no cutter-specific detail page |
| AI replay of the crew and grade decisions | no | no | partial | `harvest_field` maps to crops (`decision-trace.ts:10`, `:71`) with no crew, hours or grade numbers |

Legend: yes = the mode exposes the task end to end; partial = data or a generic form exists but the player-facing step is incomplete; no = absent from that mode.

## Gaps

- **No "Cut flowers" entry.** The harvest action is the generic "Harvest a field" (`action-catalog.ts:263-272`); the flower-specific cut, its bloom window and its crew are never named in Guided Farm.
- **No pre-cut dialog.** Crew size, per-cut hours, wage estimate, cooler space and grade forecast exist only in engine code (`labor.ts:202`, `:349-353`; `crop-completion.ts:1470-1486`); no card previews them.
- **Bloom stage is not a player fact.** The engine reports cuts taken and GDD to the next cut (`field-stand-card.tsx:575-596`). (Partly fixed) The card now says bloom stage is not published (`:591-594`) instead of implying one, but the "cut before the rain" decision still has nothing to read.
- **No rain risk on open blooms.** The prompt's grade warning has no counterpart in the dashboard.
- **Cooler capacity is discovered at settlement.** A full or missing cooler queues the order at completion (`crop-completion.ts:1470-1486`) instead of warning before the crew is bound.
- **No wage receipt.** The posting carries hours and pay (`labor.ts:202`), but no pass card keeps them; the Inbox badge is the raw tool name (`journal-panel.tsx:533`).
- **The shop card prints raw ids.** "Works: harvest, cut_flowers" and "Crops: cut_flowers, sunflower_flowers" (`shop-dialog.tsx:175-184`) instead of "Cut flowers" and "Sunflower flowers".
- **The shop names the machine differently from the prompt.** The catalog calls it "Flower cutting bar and bunching wagon" (`equipment.json:750`); there is no "Crew-operated" badge or two-crop chip.
- **No crew binding form for a cut.** The worker picker exists in the generic action form (`action-fields.ts:175`), but the cut has no dedicated step that shows qualification, fatigue and hours.
- **No 7-day lead planning surface.** The lead appears only as a line on the dealer card (`shop-dialog.tsx:169-173`); nothing says what can be planned in the window or offers a lease.
- **The cutter has no detail page.** Condition, hours, service due, resale and lay-up live only in the generic machine list and dossier (`equipment-desk.tsx:247-289`, `:713-760`).
- **The AI trace cannot replay the cut.** `harvest_field` is grouped under crops (`decision-trace.ts:10`, `:71`) and the transcript lists tool names only.
- **(new) A raw tool name appears on the field stand.** The flower line renders `cut with ${enablingTool}` (`field-stand-card.tsx:587-589`), so the player reads engine syntax on a player surface, against the "no raw tool name" criterion.
- **(new) The machine's catalog kind is `mower`.** `kind: "mower"` with `capabilities: ["harvest", "cut_flowers"]` (`equipment.json:751`, `:766`) means the no-substitute rule is carried by crop scope, not by the machine's kind; the shop and care surfaces will group it with mowers while the prompt calls it a dedicated cutter.

## Proposed UX

- **Shop card:** "Flower cutting implement · Crew-operated", crop chips `Cut flowers`, `Sunflower flowers`, `7-day delivery` with the planned window, the three prices, and a note that no combine or mower will do.
- **Field stand card:** flower cuts taken, GDD to the next cut, and a `Cut window` chip when the engine says ready; when bloom stage is unknown, state that instead of implying one.
- **Pre-cut dialog:** field, acres, expected stems/ac marked `(estimate)`, crew picker with qualification and fatigue, per-cut hours, wage estimate `(estimate)`, weather line, cooler space after, and a grade forecast labelled `forecast`.
- **Pass card:** acres cut, stems, bunches, crew hours, wages posted, wear and cooler fill, with `Cut another block`; it stays open after the cut.
- **Cooler card:** capacity, bunches inside, temperature and RH, days held, and a `Move to sale` action; a full cooler blocks with the bunch cap and a sell or expand link.
- **Crew panel:** assigned cutters, qualification, fatigue, hours and wages posted, with the PPE state.
- **Primary flow:** notice a flowering block -> `Cut flowers` -> pick crew and cooler -> review estimates -> confirm -> watch crew hours -> read the pass card -> move bunches -> sell.
- **Mode labels:** a manual cut `Human`; a Night-resolved crew pass `AI-assisted`; a cockpit replay `AI`.
- **Withholding:** bloom stage and per-grade price are named as not published with the reason, rather than guessed.

## Data and server needs

- A Guided cut action and a typed cut preview on the harvest path: stems/ac (estimate), crew size and qualification, per-cut hours, wage estimate, cooler space after, and the weather line.
- Publish bloom stage or an explicit cut-window state on the field stand; today the observation carries cuts and GDD only (`field-stand-card.tsx:575-596`).
- Cooler capacity and load in the turn context before the cut, not only as a settlement gate (`crop-completion.ts:1470-1486`).
- A pass-card projection with stems, bunches, crew hours, wages posted and grade, built from the flower labour posting (`labor.ts:202`) and the bunch lot.
- Human-readable crop names in dealer rendering; the view carries ids only (`shop-dialog.tsx:175-184`).
- Crew qualification, specialty and fatigue as cut-form options with reasons (`workforce.ts:44`, `:132`).
- Replace the raw enabling-tool text on the field stand with a plain sentence (`field-stand-card.tsx:587-589`).
- Keep the Florist bench slice as the post-harvest surface; it already publishes lots, cooler readings and the grade ladder (`florist-bench.tsx:43-46`, `:90-128`).

## Accessibility

- Keyboard: crew picker, bloom or cut-window info, cooler, and confirm in order; 44 px steppers at 360 px.
- Stems, bunches, hours and wages each carry a unit; grade is text plus a chip.
- Weather risk is a sentence, not a colour.
- Reduced motion: stem counters and bunch stacking settle instantly.
- Screen-reader labels on the worker and cooler lists; the pre-cut dialog stacks in one column with no sideways scroll.
- Each grade chip's accessible name matches its visible letter and word.

## Player mental model and learnability

- **Prerequisites:** the student knows flowers are a crop with a harvest window and that a machine plus crew does the cutting.
- **Likely misconception:** any harvesting machine can cut flowers. Only the flower cutting implement works on the two flower crops, and a combine or mower damages the bloom.
- **First success:** acquire the cutter, bind a qualified crew, cut one small block and move the bunches into the cooler.
- **Teaching order:** the two-crop scope -> acquisition and the 7-day lead -> crew qualification -> the cut window and weather -> cooler capacity -> grade and sale.
- **Safe practice:** a small block with a nearby cooler lets the first cut finish even if the crew is slow.

## Usability risks

- **Selecting a combine or mower for the cut** - prevention: the form offers only the cutter for flower crops and greys the rest; recovery: the refusal is non-destructive and offers the cutter.
- **Cutting with no qualified crew** - prevention: the crew picker shows qualification and min skill before confirm; recovery: "Assign a qualified crew" opens the picker.
- **Overfilling the cooler** - prevention: the pre-cut dialog shows space and the bunch cap; recovery: sell or expand, and the pass card shows the overflow.
- **Trust risk: reading the wage estimate as the settled bill** - prevention: wages are marked `(estimate)` until the pass posts; recovery: the pass card shows posted hours and wages beside the estimate.
- **(new) Reading the stand's "cut with ..." as a recommendation** - prevention: the line names the crop action in words, not the tool; recovery: the cut card names the required crew and implement.

## Emotional experience and pacing

- **Before:** dawn-work anticipation and a little time pressure.
- **During:** busy, careful cutting with the crew's hours ticking.
- **After:** pride in a graded bunch; a fair lesson when rain wins.
- **Peak and ending:** the cooler filling with bunches is the peak; the grade and sale value is the ending. Remove the feeling that the crew worked for free.

## Juice and feedback moments

- **Cut starts** (level 2): the tractor and cutter line the block and stems begin to count; reduced motion: instant counters; sound: snips, opt-in.
- **Pass complete** (level 3): bunches stack into the cooler and the grade chip settles; reduced motion: final counts; sound: bucket set-down, opt-in.
- **Rain warning** (level 1): a rain chip beside the cut window with "Cut now or wait"; reduced motion: same; sound: none.
- **Crew fatigue** (level 1): the crew row shows fatigue next to hours; reduced motion: same; sound: none.

## Open questions

- Is the two-crop scope understood as a rule or as a limitation to argue with?
- Does the 7-day lead create a satisfying plan or just a wait?
- Which does a student feel more: wage cost or cooler space?

## Acceptance criteria

- [ ] A student can acquire, crew, cut, cool and sell without JSON or a tool name.
- [ ] The two-crop scope is enforced and explained in words.
- [ ] No combine, header or mower can complete a flower cut.
- [ ] Per-cut hours and wages are shown before and after, labelled estimate then posted.
- [ ] A missing or unqualified crew blocks the cut with a link to the picker.
- [ ] The cut window and weather risk are visible, or honestly not published.
- [ ] Cooler capacity gates the harvest with a pre-cut warning.
- [ ] Wear, service, repair, lay-up and resale settle once.
- [ ] The AI cockpit can replay the crew and grade decisions.
- [ ] No raw tool name, JSON or crop id appears on a player surface; the crops read "Cut flowers" and "Sunflower flowers".
- [ ] Every number is bounded and unit-labelled (stems, bunches, h, $, °, days).
- [ ] At 360 px there is no horizontal overflow, crew and cooler targets are 44 px, and axe reports no serious/critical violations.
- [ ] A test names the combine/mower refusal as non-destructive with the cutter offered.

## Core dependencies (out of scope)

- Cutting is not yet a schedulable work-order operation or specialty for `cut_flowers`; this is a core scheduler dependency. The UI must show the queue state honestly.
- Stem rate, bloom grade and cold-chain math live in the engine (`labor.ts:19-35`, `infrastructure-assets.ts:370-380`).
- The flower cooler is a capital asset with its own basis; capacity is engine-side.
- Per-grade settled prices and the cooler decay rate are not projected; the UI names them as unpublished (`florist-bench.tsx:271`, `:280`).
- Resale fee math is engine-side; the UI shows the published fee lines.
