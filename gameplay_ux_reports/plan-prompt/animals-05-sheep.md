# Sheep flock - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/animals-05-sheep.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

Partially supported - sheep are a distinct species module with Home, Feed, Wool, Grazing, Health, Breeding, Sell and History tabs, and `WoolPanel` publishes clip grade, fleece age, annual-clip state, copper band, condition score and fly risk. The copper guard, however, is a read-only projection rather than a pre-commit safety decision, and there is no second-shear refusal card, no FAMACHA readout, no ewe/lamb cards and no graded wool/lamb receipt. Newly noted this run: `MineralsPanel` renders `copper.recommendedProductId` directly as "Use instead" (`animals-desk.tsx:860-870`) - a raw catalog id on a player surface - while the engine already publishes the severity, toxic threshold, withdrawal and sale gate (`herd-plan.ts:1319-1345`, `observe-alerts.ts:4278-4294`) that a proper warning dialog could use.

## What the prompt asks for

- Teach sheep hazards with consequences: cattle mineral is toxic, a full fleece raises flystrike risk, parasites need a plan.
- Make annual shearing a highlight: one clip per year, grade A wool, a visible payday, second shear refused.
- Run breeding/lambing with 147-day gestation and a lamb crop.
- Keep economics legible: lamb by grade, wool by grade, cull ewes.
- Reward good pasture and paddock rest over continuous grazing.
- Sheep card on the map, Flock detail screen, mineral-safety alert, shearing/lambing suggestions.
- Manual livestock tools scoped to the flock; AI cockpit mineral/drench/shear/breeding calls with toxic-mineral rejection.
- Mineral dialog stating exposed head, death-toll band, vet cost and 28-day withdrawal before "Feed anyway".
- Shearing and wool sales end on an in-dialog receipt and appear in the journal/inbox.

## Current UX support

Legend: yes = rendered end to end; partial = a value or shell exists; no = nothing reaches the screen.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Sheep as a distinct flock family with tabs | partial | partial | partial | `speciesModule` sheep tabs incl. `wool`, `grazing`, `breeding`, `sellable: true` (`herd-plan.ts:1074-1089`) |
| Buy 8-80 sheep at per-head price | partial | yes | yes | Catalog `8-80`, 147 d, 25000¢/head, products lamb/wool/manure (`animals.json`); shop card (`shop-dialog.tsx:345-393`); form head min 1 (`action-fields.ts:598-606`) |
| Flock card: head, BCS, fleece age, heat/strike risk, lambing countdown | partial | n/a | n/a | Map tile shows species, head, products, calving day, welfare/health (`farm-board.tsx:218-285`); no BCS/fleece/strike chip |
| Wool tab: clip grade, fleece age, annual clip | partial | n/a | n/a | `WoolPanel` rows (`animals-desk.tsx:1262-1285`), from `woolReadout` (`herd-plan.ts:1284-1301`) |
| Copper band, deficiency flags, fly risk, BCS | partial | n/a | n/a | `WoolPanel` (`animals-desk.tsx:1286-1315`); `mineralReadout` (`herd-plan.ts:1347-1351`) |
| Mineral safety decision before commit | no | partial | partial | `MineralsPanel` is read-only "engine projection" (`animals-desk.tsx:955-958`); `assess-copper` is a read-only verb (`action-catalog.ts:532-540`) |
| "Feed anyway" warning with death toll / vet / withdrawal | no | no | no | No such dialog; the panel shows dose/threshold/margin only (`animals-desk.tsx:820-870`) |
| Second shear refused with visible reason | no | no | no | `husbandry-shear` exists (`action-catalog.ts:616-624`), but no `clipTakenThisYear` gate or refusal card (`animals-desk.tsx:1280-1284` shows only a state label) |
| FAMACHA / drench plan | no | partial | partial | `NotPublished` for FAMACHA (`animals-desk.tsx:1333-1336`); drench via `herd-work-drench` (`action-catalog.ts:1067-1075`) |
| Breeding with 147-day gestation and ewe eligibility | partial | partial | partial | Breeding tab is timeline + lifecycle only (`animals-desk.tsx:2088-2095`); catalog `cycle: 147 d gestation` (`animals.json`) |
| Graded lamb / wool / cull-ewe sale | partial | partial | partial | Generic `sell-livestock` / `cull` verbs (`action-catalog.ts:512-522,1217`), Sell tab is gate + cull quote (`animals-desk.tsx:2116-2129`) |
| Paddock rest / continuous grazing cost | partial | n/a | partial | `GrazingPanel` heat/cold/forage (`animals-desk.tsx:1763-1820`); rotation is on the Pasture card, not the flock |
| Receipt in dialog + journal | partial | partial | partial | Generic receipt (`action-dialog.tsx:1043-1110`); no wool-clip-specific ticket |
| Empty state with starter guidance | no | n/a | n/a | Generic "No herds on the farm yet." (`animals-desk.tsx:3261-3263`) |

## Gaps

- **The copper guard is post-hoc.** `MineralCopperReadout` publishes `severityPct`, `toxicMgPerHead`, `marginMgPerHead`, a `withdrawal` and a `saleGate` (`herd-plan.ts:1319-1345`, engine build `observe-alerts.ts:4278-4294`), but `MineralsPanel` renders them as a read-only table and ends with "Read-only engine projection ... no mineral lot is consumed here" (`animals-desk.tsx:955-958`). No dialog computes exposed head × death-toll band × vet cost × 28-day withdrawal before commitment.
- **A raw product id is shown.** "Use instead" prints `copper.recommendedProductId` verbatim (`animals-desk.tsx:860-870`), violating the no-raw-id criterion; the catalog name is not projected to the view.
- **Second shear has no refusal surface.** `woolReadout.clipTakenThisYear` is rendered only as "taken this year" / "available" (`animals-desk.tsx:1280-1284`); there is no disabled `Shear` button with "already shorn this year" and no link to the existing clip. The shear verb is a `husbandry_task` (`action-catalog.ts:616-624`) with no annual gate in the guided card.
- **FAMACHA is explicitly unpublished.** `WoolPanel` renders `NotPublished` for "FAMACHA score" with the reason "no herd projection carries an eye-score reading" (`animals-desk.tsx:1333-1336`). A drench verb exists (`action-catalog.ts:1067-1075`) but has no score to act on.
- **Flystrike risk is a band word without a gauge story.** `flyRiskBand` is one row (`animals-desk.tsx:1306-1312`); there is no heat × fleece banner with "Shear or provide relief" as one action.
- **No ewe/lamb cards.** The Breeding tab is `section('reproduction')`, `ReproTimeline` and `LifecycleRows` (`animals-desk.tsx:2088-2095`); the observation carries `newborn` head and bedding/cold-wet flags (`foundation.ts:639-658`) but no per-ewe eligibility or lamb grade rows.
- **Alerts carry raw tool names in their message text.** Copper alerts say "call assess_copper_risk" (`observe-alerts.ts:3193-3200`) and the alert list prints the message verbatim (`evidence-lists.tsx:183`), so a raw tool name reaches the player despite `ToolChip` humanising the separate `enablingTool` field (`evidence-lists.tsx:137-154`).
- **No wool receipt.** The sale path is generic (`action-dialog.tsx:1043-1110`); there is no card with heads shorn, kg, grade, price per lb and money lines, and no "View wool lots" follow-up.

## Proposed UX

One Flock surface built on the existing herd page - no new desk. Reuse **farm map** tile, **HerdPage** tabs, **WoolPanel**, **MineralsPanel**, **SaleGateBanner**, **action dialog** (preview + confirmation + receipt), **suggestions**, **journal/inbox**, **Records** (wool lots), **crew panel** and the **shop** for mineral products.

- **Flock tile**: `Sheep · 42 head · BCS 2.6 · fleece 214 d · heat watch` with a copper/flystrike alert chip; one tile.
- **Flock header**: head, average BCS with a word band, fleece status (shorn/unshorn), heat and strike risk, lambing countdown, health.
- **Feed tab - mineral safety is the centrepiece**: a two-option picker. "Sheep mineral" is safe and preselected; "Cattle mineral mix" carries a copper warning with a **danger pattern**, and opening it shows a focus-trapped dialog stating exposed head, death-toll band, vet-cost estimate and the 28-day sale withdrawal before "Feed anyway" can be pressed. The safe choice is never the danger default.
- **Health tab**: FAMACHA score rows with a drench action, scrapie-tag status, lameness flags, and a copper-toxicity card that persists across days with mortality, vet bill and a withdrawal countdown - not a toast. The engine's `severityPct` / `marginMgPerHead` can drive the band (`herd-plan.ts:1327-1328`).
- **Wool tab**: fleece age, last shear year, expected clip kg and grade (labelled estimate), `Shear now` with the heat-relief benefit, and a blocked second-shear state reading "already shorn this year" with `View wool lots`. A booked shearing crew shows date, cost and available dates.
- **Breeding tab**: ewe rows with age/BCS eligibility and reasons, ram choice, expected lambing date and a lambing watch; 147-day gestation shown as a countdown, not a raw cycle string.
- **Sell tab**: lamb grade table, wool lot card with grade A and price per lb, and a cull-ewe quote with reasons.
- **Grazing tab**: paddock cards with forage and rest days, a rotation verdict, and a flystrike banner tied to heat and fleece status.
- **Receipt**: shearing and wool sales end on an in-dialog receipt (heads shorn, kg, grade, price per lb, money lines) with `View wool lots`; also post to the journal.
- **Empty state**: "No flock yet. A starter flock is 8-80 head; you will need pasture, hay and sheep mineral."

## Data and server needs

- Publish a pre-commit mineral-safety projection: exposed head, death-toll band, vet-cost estimate and withdrawal days. The engine already computes severity, toxic threshold and margin (`herd-plan.ts:1322-1328`, `observe-alerts.ts:4286-4294`).
- Replace `recommendedProductId` in the view with a product **name** plus copyable id (`animals-desk.tsx:860-870`).
- Publish FAMACHA eye scores, scrapie tags, lameness flags and copper-cause withdrawal on the flock row; the panel currently says none are published (`animals-desk.tsx:1333-1336`).
- Publish per-ewe eligibility (age/BCS), ram choice, expected lambing date and lamb grade/weight rows.
- Publish a graded wool-clip quote (kg band, grade estimate, heat-relief benefit) and a second-shear refusal reason; today `clipTakenThisYear` is a state label only.
- Redact raw tool names out of alert message text (`observe-alerts.ts:3193-3200`) while keeping the structured `enablingTool` for `ToolChip` (`evidence-lists.tsx:137-154`).
- No price field for a working animal appears here; sheep are sellable, so grade and price are estimates until settlement.

## Accessibility

- Keyboard path map → flock → tabs; the copper warning dialog is focus-trapped and the destructive choice is not the focused default.
- Copper danger uses icon + text + pattern, never colour alone; both mineral options have accessible names matching their visible text (`animals-desk.tsx:889-900` pattern).
- Wool kg, prices and countdowns use tabular figures with units; charts have text alternatives.
- Reduced motion turns off the shearing animation; the grade stamp is static.
- 360 px: the copper warning's consequence list stacks without horizontal overflow; all controls are 44 px on touch.
- Axe clean for serious/critical with the copper dialog open; "already shorn this year" is text in the disabled button's accessible name, not a badge colour.

## Player mental model and learnability

- **Prerequisites:** the student knows sheep give both meat and wool, and that a flock is bought, fed and bred.
- **Likely misconception:** all livestock minerals are interchangeable. Cattle mineral carries copper that can kill sheep, so the feed tab must treat the mineral choice as a safety decision, not a dropdown.
- **First success:** shear one flock, see kg and grade on the shearing card, and sell the wool clip.
- **Teaching order:** pasture and mineral safety → drenching and health → annual shearing → breeding and lambing → graded sales.
- **Safe practice:** the guided chain `Buy a flock → Shear once → Sell wool → Lamb a ewe` rehearses the copper warning before any real mineral choice.

## Usability risks

- **Feeding cattle mineral** - prevention: the copper warning with death toll, vet cost and 28-day withdrawal before confirm (`animals-desk.tsx:955-958` is read-only today); recovery: the copper card shows mortality, vet bill and withdrawal.
- **Attempting a second shear** - prevention: the wool tab shows last shear year and disables `Shear` with the reason; recovery: `View wool lots` opens the existing clip.
- **Guessing flystrike risk** - prevention: heat and fleece feed a strike banner; recovery: `Shear or provide relief` is one click.
- **Trusting the wool estimate** - prevention: clip estimate labelled until graded; recovery: the lot card shows settled grade and price.
- **A dangerous default in the mineral picker** - prevention: sheep mineral preselected, cattle mix never default; recovery: the warning still precedes confirm if changed.
- **A blocked second shear with no visible reason** - prevention: last shear date and a word reason on the disabled button; recovery: `View wool lots`.

## Emotional experience and pacing

- **Before:** the charm of a flock and a year of small jobs.
- **During:** vigilance - heat, fleece, parasites, lambs - with one sharp fear around the mineral choice.
- **After:** the shearing payday is a clean reward; a lambing loss or copper event is a hard, explained lesson.
- **Peak and ending:** shearing day is the peak; the wool lot sale is the ending. Copper death must feel preventable, never arbitrary.
- **Feeling to remove:** the blandness of a read-only copper table (`animals-desk.tsx:805-961`) where a safety decision should be.

## Juice and feedback moments

Guided Farm default level 2; decision surfaces level 1; outcomes level 2-3.

- **Shearing** (level 3): the fleece comes off in one pass and kg rolls into a grade card; reduced motion: instant kg and grade; sound: soft clipper hum, opt-in with visual twin.
- **Mineral warning** (level 1): the copper dialog holds focus with the death-toll text before confirm; reduced motion: same; sound: none.
- **Lambing** (level 2): a lamb card joins the flock with weight and BCS; reduced motion: static card; sound: none.
- **Wool clip sale** (level 2): the lot card stamps grade A and the price per lb posts; reduced motion: final values; sound: none.

## Open questions

- Is one annual shearing enough of a highlight to carry a year, or does the flock need a second seasonal beat?
- How graphic should the copper-toxicity consequence be for the intended student age?
- Do players learn the copper rule from the warning, or only after losing sheep once?

## Acceptance criteria

- [ ] A student can buy, feed, shear, breed and sell without reading JSON or a tool name.
- [ ] Feeding mineral, shearing and selling have a preview; the toxic mineral choice has a hard warning.
- [ ] Wool and lamb sales appear in the journal/inbox and are inspectable.
- [ ] The second shear in a year is refused with a clear reason.
- [ ] Copper toxicity shows mortality, vet cost and withdrawal as multi-day consequences.
- [ ] Flystrike risk rises with heat and full fleece and falls after shearing.
- [ ] Ewe breeding eligibility states the age/BCS reason when blocked.
- [ ] Lamb, wool and cull-ewe sales show distinct grades and prices.
- [ ] Paddock rest is visible and continuous grazing has a cost.
- [ ] A failed action leaves the flock unchanged and names the next step.
- [ ] Every number is bounded, unit-labelled and defaulted; clip kg and lamb value are estimates until graded.
- [ ] The mineral dialog states exposed head, death-toll band, vet cost and 28-day withdrawal before "Feed anyway".
- [ ] Shearing and sales end on an in-dialog receipt and also appear in the journal/inbox.
- [ ] The copper event is a persistent multi-day card, not a toast.
- [ ] A test would fail if the cattle-mineral choice stopped carrying its warning or a second shear became possible.

## Core dependencies (out of scope)

- Copper toxicity thresholds, mortality, wool grades and growth curves are engine calibration.
- Lamb and wool prices and buyer grading are catalog/engine truth.
- Flystrike, parasite and heat probabilities come from engine disease and weather models.
- Shearing labour availability is a worker/contractor system detail.
