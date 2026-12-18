# Waterhemp - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/pest-08-waterhemp.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The current Weed screen is the strongest multi-season view in the pest family: it puts stage band, pressure, persisted seedbank with its one-season advisory projection, carryover, resistance and pass count in one labelled table and explicitly says the projection is advisory and excluded from settlement (`src/_astro/src/components/game/pest-desk.tsx:1180-1303`; `src/_astro/src/game/pest-plan.ts:1495-1610`). The profile is exact - $18/acre, 85% efficacy, 30% maximum loss, 250 degree-days (`src/farmbench/engine/pests.ts:477-488`) - and a plant-back gate is projected (`src/_astro/src/game/pest-plan.ts:1452-1489`). What the fantasy still lacks is the **tool ladder**: no row-per-tool table with mode, cost, efficacy, resistance effect and plant-back restriction, no weed patch map with a pattern legend, and no plant-back refusal dialog listing allowed crops and a wait period.

## What the prompt asks for

- Make weed pressure visible in the field and in the seedbank trend.
- Let the player choose a tool from a published ladder (herbicide, cultivation, mechanical) with honest cost and 85% efficacy.
- Make resistance a first-class visible consequence of repeated same-mode choices.
- Warn about carryover/plant-back restrictions before committing to next season's crop.
- Make competition cost up to 30% of yield on corn, early corn and soybean.
- Keep the 250 degree-day band advisory, not a guarantee.
- Guided Farm: weed map with patches, chip, Inbox alert, plan-queue chores, rotation suggestion, plant-back warning when choosing the next crop, and journal.
- Manual: More Tools -> Weed management, tool ladder table, spray/cultivate work order, seedbank chart, resistance panel, encyclopedia and history.
- AI cockpit: pressure/seedbank chart, tool decision trace, resistance trajectory and yield-loss attribution.
- Acres bounded 1..field acres and defaulted to the whole field; tools named from ladder rows, never a product id.
- Receipt with tool, cost, pressure/seedbank/resistance deltas and any plant-back note for next season.

## Current UX support

Legend: yes = the surface exists and shows the value; partial = something exists but is generic or id-led; no = absent from that mode.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Weed pressure + stage on a field card | partial | partial | no | Field stand card prints live pest pressure, which may be waterhemp (`field-stand-card.tsx:181-194`, `:383-391`) |
| Seedbank trend | yes | yes | no | Persisted → projected seedbank with advisory label (`pest-desk.tsx:1267-1279`; `pest-plan.ts:1526-1610`) |
| Stage band, carryover, resistance in one table | yes | yes | no | Weed screen table with sr-only stage text and advisory footnote (`pest-desk.tsx:1192-1302`) |
| Tool ladder (mode, cost, efficacy, plant-back) | no | no | no | Label catalog shows per-product facts, not a ladder (`pest-desk.tsx:1968-2037`); no cultivation row |
| `$18/acre`, 85%, 30% max loss | partial | partial | no | Profile published (`pests.ts:477-488`); compare shows catalog cost/efficacy (`pest-plan.ts:1387-1407`) |
| 250-degree-day advisory | partial | partial | no | Accrued share text (`pest-desk.tsx:1557-1560`) |
| No seedbank history read as empty, not zero | partial | partial | no | `not published (only inside a weed alert)` (`pest-desk.tsx:1268-1271`) |
| Plant-back gate | partial | partial | no | `plantBackGate` from observation v6 shown in Review (`pest-desk.tsx:209-211`, `:1638-1654`; `pest-plan.ts:1464-1489`) |
| Plant-back refusal dialog with allowed crops | no | no | no | No crop picker with allowed/blocked lists |
| Resistance trajectory/advice | partial | partial | no | Resistance history table and mode meter (`pest-desk.tsx:1766-1837`) |
| Yield loss 30% to lot and sale | partial | yes | partial | Grade discount and buyer comparison (`lot-quality.ts:39-61`, `:345`) |
| Receipt with pressure/seedbank deltas | no | no | no | Generic `ToolReceipt` settlement lines (`action-dialog.tsx:1082-1094`) |
| AI tool/resistance trace | no | no | partial | Tool/domain groups only (`decision-trace.ts:175-246`) |
| Empty state for weed records | partial | no | n/a | `No weed pressure or carryover reported` (`pest-desk.tsx:1186-1190`) |

## Gaps

- **No tool ladder.** `protectionCompare` builds spray / release / wait (`pest-plan.ts:1378-1442`); there is no row per tool with mode, efficacy, resistance effect and plant-back, and no cultivation or mechanical option.
- **No weed patch map or legend.** The farm map renders fields, herds and buildings (`farm-board.tsx:21`, `:137-187`) with no in-field patch layer or light/moderate/heavy legend.
- **Plant-back is a single gate, not a crop dialog.** `plantBackGate` reads one observation input (`pest-desk.tsx:209-211`) and shows a Clock line in Review (`:1638-1654`); there is no allowed/blocked crop list with a wait period.
- **Resistance is history, not a trajectory.** The history table and mode meter exist (`pest-desk.tsx:1766-1837`) but no "same mode now controls far less" projection is offered before Apply.
- **Degree days are a share.** `250 · X% accrued` advisory text with no band or maturity (`pest-desk.tsx:1557-1560`).
- **Acres are not bounded in the form.** Curated `spray_field` inputs omit acres (`action-fields.ts:565-576`); there is no whole-field default stepper.
- **Receipt omits deltas.** `receiptLinesFromDetails` filters to settlement keys (`settlement-preview.ts:37-49`, `:63-65`), so seedbank -8% and resistance unchanged are absent.
- **Trust risk: reference cost.** The compare shows `$18/acre` as a catalog fact with no explicit note that it is the published reference cost (`pest-desk.tsx:1353-1365`).

## Proposed UX

- **Weed map:** field grid with patch intensity and a light / moderate / heavy pattern legend (pattern + text, not colour alone); a table equivalent lists patches and acres.
- **Seedbank chart:** multi-year line with `this season's deposits` and `removed by control`, carrying the existing advisory footnote (`pest-desk.tsx:1297-1301`); a season-one empty state reads `no seedbank history yet`.
- **Tool ladder table:** one card per row on narrow screens - tool name, mode, `$/acre`, efficacy, resistance effect, plant-back restriction and notes; cultivation and mechanical rows appear with their different resistance profile.
- **Plant-back dialog:** `This herbicide can restrict next season's crop`, listing allowed crops first and blocked crops with a wait period; the control is disabled with the reason in the same row.
- **Treatment preview:** cost × acres, expected pressure drop, resistance delta and carryover warning beside Review.
- **Primary flow:** scout -> weed map -> ladder -> curated form with acres (1..field, default all) -> Review showing `Herbicide A - 40 acres - $720 - resistance +1, soybean plant-back 10 months` -> receipt with pressure, seedbank and resistance deltas plus the plant-back note -> plan next season's rotation with warnings visible.
- **Failure copy:** wrong stage, no cash, plant-back blocked, resistant escapes, duplicate, forged cost/efficacy - each specific and non-destructive.

## Data and server needs

- Publish a tool ladder with mode, cost, efficacy, resistance effect and plant-back per tool; the label catalog has per-product facts (`observation.ts:4434-4470`) but not a ladder or cultivation row.
- Publish per-crop plant-back windows with allowed/blocked lists; `plantBackGate` currently returns one global elapsed/required pair (`pest-plan.ts:1464-1489`).
- Publish a resistance trajectory (projected control loss at the next same-mode use) from engine constants.
- Publish accrued degree days, the 250 threshold and a maturity day (`pests.ts:850`).
- Carry pressure, seedbank and resistance deltas into receipt details so the domain receipt can restate them (`settlement-preview.ts:63-65`).
- Map alert tool names with `toolLabel` (`tool-labels.ts:60-64`); never show a product id on the ladder.

## Accessibility

- Keyboard path through map, ladder and confirm; action dialog traps focus and returns (`action-dialog.tsx:264`, `:284`).
- Patch intensity uses pattern + text; the legend's accessible name matches its words (light / moderate / heavy); the weed table has a caption and sr-only stage text (`pest-desk.tsx:1194-1256`).
- Units: `$/acre`, `%`, seeds/index, days, acres; charts have text summaries and reduced-motion options (`global.css:216-233`).
- At 360 px the weed map, ladder and seedbank chart stack without overflow; the ladder becomes one card per tool with every column as a labelled line; 44 px targets on rows and the apply footer; axe clean with the drawer open.

## Player mental model and learnability

- **Prerequisites:** the student has scouted a field and knows weeds compete with the crop.
- **Likely misconception:** one good herbicide solves weeds. The ladder shows cost, efficacy, resistance and plant-back per tool, and the seedbank shows the multi-year bill.
- **First success:** scout a patchy field, pick one ladder tool and see pressure fall with resistance and seedbank deltas reported.
- **Teaching order:** weed map -> tool ladder -> resistance -> seedbank -> plant-back.
- **Safe practice:** a refused application is specific and recoverable and the ladder can be browsed before committing.

## Usability risks

- **Repeating one mode until it fails** - prevention: resistance panel warns and ladder flags mode history; recovery: cultivation offers a different profile.
- **Planting behind carryover** - prevention: plant-back dialog runs first with allowed crops and wait; recovery: `Choose an allowed crop or wait` keeps the plan.
- **Judging control by this season only** - prevention: seedbank line shows deposits and removals; recovery: multi-year trend explains fewer escapes.
- **Treating the advisory band as a guarantee** - prevention: band tagged advisory; recovery: settled pressure is the decision input.
- **A tool disabled by plant-back without the reason** - prevention: ladder row says `Blocked: soybean plant-back 4 months`; recovery: an allowed crop or cultivation is offered in the row.
- **Trust risk: season-one seedbank read as zero** - prevention: `no history yet` with the first deposit after harvest; recovery: the chart explains its first data point.

## Emotional experience and pacing

- **Before:** annoyance at escapes above the canopy.
- **During:** strategic thinking - this year's cost against next year's resistance and seedbank.
- **After:** satisfaction when the seedbank falls, or a clear lesson when resistance rises.
- **Peak and ending:** the first season where the seedbank visibly drops is the peak; the plant-back-aware rotation plan is the ending.
- **Feeling to remove:** the false finality of a single herbicide pass.

## Juice and feedback moments

- **Tool applied** (level 2): weed patches fade and the ledger line posts; reduced motion: static patch change; sound: sprayer or cultivator, opt-in.
- **Seedbank chart** (level 1): line updates with deposits and removals labelled; reduced motion: static values; sound: none.
- **Resistance rise** (level 1): panel sentence explains what is reduced; reduced motion: same; sound: none.
- **Plant-back refusal** (level 1): dialog lists allowed and blocked crops clearly; reduced motion: same; sound: none.

## Open questions

- Do students plan across three seasons well enough for the seedbank chart to pay off?
- Is the plant-back rule understood as a future constraint or only as an error?
- Which tool should be the tutorial default so the first choice teaches rotation?

## Acceptance criteria

- [ ] A student can scout waterhemp, pick a tool and understand the cost without JSON.
- [ ] The ladder shows `85%` efficacy, resistance effect and plant-back.
- [ ] Resistance visibly rises with repeated same-mode use and reduces control.
- [ ] Seedbank trend responds to control choices and a missing history reads `no history yet`.
- [ ] Plant-back is refused with a specific, recoverable message.
- [ ] Yield loss up to 30% reaches the harvested lot and sale; advisory band never money.
- [ ] Acres bounded/defaulted; `$/acre`, `%`, months and days carry units.
- [ ] Review shows cost, resistance and plant-back together before Apply; receipt settles the same lines.
- [ ] No tool id, mode code or JSON appears on the ladder or receipt.
- [ ] At 360 px no overflow, axe clean with the drawer open; a test names the plant-back refusal.

## Core dependencies (out of scope)

- Weed species charge economics, tool ladder contents and efficacy values are catalog truth (`src/farmbench` read-only context).
- Seedbank and resistance models and carryover plant-back windows are engine policy.
- The 250-degree-day band (advisory-only), threshold and settlement wiring are engine-owned; the UI shows settled numbers only.
- A tool ladder and per-crop plant-back projection require server/engine support; this report does not invent control values.
