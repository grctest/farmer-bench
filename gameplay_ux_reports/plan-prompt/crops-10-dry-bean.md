# Dry beans - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/crops-10-dry-bean.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The dashboard has a solid general grain-quality and storage vocabulary: grade discounts, moisture with a projected value, dockage, wet holding, mycotoxin risk and PHI all appear on the lot ticket (`src/_astro/src/game/lot-quality.ts:39-218`), and grain storage guidance explains drying to a safe moisture band and warns above a generic 20 °C warm threshold (`:796-841`). Rotation is a first-class field-history model that names dry bean among the legumes (`src/_astro/src/game/crop-plan.ts:473`, `:1012-1108`). What is absent is the dry-bean lesson itself: there is no 35 °C gentle-drying ceiling, no 16-22% harvest band, no sunflower/Sclerotinia pressure meter, and no explanation of the low 40 lb/ac nitrogen target. The generic grain path would actively mislead a student by applying warm-grain advice to a crop whose rule is "air below 35 °C".

## What the prompt asks for

- Teach storage sensitivity: harvest at 16-22%, dry to 15% with air below 35 °C, keep the bin cool.
- Make the three-year rotation and shared Sclerotinia risk with sunflower visible before planting.
- Show the low 40 lb/ac nitrogen target as intentional, not a missing input.
- Make splits and foreign matter part of the grade story.
- Cover the contract fallback and feed diversion.
- Guided Farm: spring plan board with rotation warning, dryer control card, harvest banner, market desk.
- Manual: crop guide, rotation-history panel, dryer settings form, field drawer, plant/scout/spray/harvest/dry/sell actions.
- AI cockpit: job card with stand, Sclerotinia pressure, moisture and drying decisions.
- Dryer air-temperature dial bounded to a safe band with a hard 35 °C line, default below it, updating time/fuel/heat damage before the batch.
- Bin picker by name with airflow; lot ticket with grade, splits, dockage and net.
- Accessibility: keyboard dial with 35 °C announced by name, live-region warning, 360 px stacking, 44 px targets, axe-clean.

## Current UX support

Legend: yes = surface exists and shows the required information; partial = something exists but a required part is missing or generic; no = nothing player-facing exists.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Dry-bean guide with drying ceiling and rotation note | no | no | no | Crop guide is generic name/category/maturity/seed rate/stand life (`crop-desk.tsx:1690-1744`); no crop-specific card |
| 35 °C gentle-drying ceiling | no | no | no | Grain guidance warns only above 20 °C (`lot-quality.ts:582,803-817`); no 35 °C line anywhere |
| Harvest band 16-22% and 22% severe gate | no | no | no | Harvest action describes maturity/moisture/gate generically (`action-fields.ts:1163-1165`); no bean band |
| Three-year rotation / Sclerotinia warning | partial | partial | no | Field history shows seasons, rotation verdict, consecutive years and reasons (`crop-plan.ts:1012-1108`; `crop-desk.tsx:1922-2035`); no sunflower-host naming |
| Low 40 lb/ac N target explained | no | no | no | No explanation in the crop guide or field card; generic nitrogen glossary only (`glossary.ts:730-741`) |
| Splits and foreign matter on the grade ticket | partial | partial | no | Ticket shows dockage, cracked grain, bin mixing and grade discount (`lot-quality.ts:57-150`); no "splits" label |
| Moisture and wet-holding consequences | yes | yes | no | Moisture, projected moisture, moisture discount, wet holding and mycotoxin lines (`lot-quality.ts:94-172`) |
| Dryer air-temperature control with preview | no | no | no | Storage desk is read-only guidance (`storage-desk.tsx:240-361`); dryer appears only as a record count (`:578,641`) |
| Bin picker by name and airflow | partial | partial | no | Storage records are searchable (`storage-desk.tsx:886-895`); no bin picker with airflow on a dry action |
| Rotation field chip / consecutive years | yes | yes | partial | Crop desk field chip shows accepted/penalised/rejected and consecutive years (`crop-desk.tsx:1885-1913`) |
| Feed diversion / contract fallback | no | no | no | No channel explanation on the lot card or market surface |
| Empty state / gentle-harvest lesson | no | no | no | Crop guide empty state only (`crop-desk.tsx:1698-1702`) |

## Gaps

- **The 35 °C ceiling is absent.** Grain guidance uses a 20 °C warm threshold (`lot-quality.ts:803-817`), so the gentle-drying rule that defines dry beans has no player-facing home.
- **No harvest-moisture band.** `harvest` only says maturity, moisture and machine capacity gate the action (`action-fields.ts:1163-1165`); the 16-22% window and 22% severe gate are not shown.
- **Rotation history is generic.** The field timeline names crops and a verdict (`crop-desk.tsx:1922-2035`) but never says sunflower shares Sclerotinia with dry bean or recommends a three-year break.
- **Low N looks like a missing input.** Nothing explains why 40 lb/ac is intentional (`glossary.ts:730-741` is generic nitrogen).
- **Splits are not a grade line.** The ticket has cracked grain and dockage (`lot-quality.ts:128-150`) but no split-bean category.
- **No dryer form or receipt.** `storage-desk.tsx:240-361` publishes guidance only; there is no dial, no cost/time preview and no drying receipt.
- **No feed diversion or contract fallback** on the lot or market surface.

## Proposed UX

- **Dry-bean guide card.** Storage-sensitive badge, a "drying ceiling" card — "Air above 35 °C damages seed quality; dry to 15%" — the 16-22% harvest band with the 22% severe gate, the 40 lb/ac N note ("dry beans fix little N; this is a deliberate low target"), and a rotation diagram naming sunflower as a shared host.
- **Rotation-history panel.** Extend the existing field timeline (`crop-desk.tsx:1922-2035`) with a per-field Sclerotinia pressure meter and a "why three years?" explainer. Use the existing consecutive-years and reasons lines (`:2006-2020`) as the base; add the named host when the engine publishes it.
- **Field card.** Stage timeline with pod fill and maturity, disease pressure chip, water/nitrogen stress, and a "harvest moisture 16-22%" chip that turns red above 22%.
- **Harvest panel.** Expected moisture against the band, a drydown forecast and shatter warning; reuse the harvest action's why/watch text (`action-fields.ts:1163-1165`) as the inline help.
- **Dryer card.** Air-temperature dial bounded to a safe band with a hard 35 °C line, default below it, keyboard arrow/typed/Home-End, target-moisture stepper, expected time, fuel cost and a heat-damage warning. Show current grain moisture, bin temperature and days held beside the setting, plus projected grade and dollars before the batch runs. The 35 °C line is named in text and announced by the live region. Reuse the **action dialog** preview/receipt stages (`action-dialog.tsx:115,1043-1082`).
- **Bin card and lot ticket.** Moisture, temperature, days held, spoilage and aeration; grade, splits, foreign matter, moisture and net from `lotQuality` (`lot-quality.ts:39-218`), with drying-versus-feed-diversion side by side.
- **Empty state.** "No dry beans yet" with a "gentle harvest" lesson. Reuse **Records/Crop guide**, **field card**, **storage desk**, **action dialog**, **market desk**, **suggestions** and the **AI cockpit**; no new desk.

## Data and server needs

- Publish a crop-specific handling profile for dry bean: harvest band, 35 °C air ceiling, target moisture and the low-N target. The frontend currently mirrors only the pumpkin produce profile (`lot-quality.ts:593-602`).
- Publish sunflower/Sclerotinia shared-host pressure per field; the field-history projection currently carries seasons, verdict, penalty factor and reasons only (`crop-plan.ts:1012-1037`).
- Publish split-bean and foreign-matter shares on saleable lots; the ticket reads dockage and cracked grain today (`lot-quality.ts:128-150`).
- Publish dryer input/output moisture, air temperature held, fuel cost and any quality loss so the receipt can be exact.
- Redaction: an unpublished moisture value must read "not published", never zero (`storage-desk.tsx:305-306` shows the precedent).

## Accessibility

- The dial is fully keyboard operable (arrows, typed value, Home/End), announces the 35 °C line by name and number, and its warning is a live region (`role="alert"`; `action-dialog.tsx:448,1184`).
- Warnings pair text, icon and colour; tables announce units and sort by net price.
- Reduced motion keeps dryer progress as a static bar.
- At 360 px the dryer card and lot ticket stack to one column with no horizontal overflow; every moisture/temperature value carries its unit; dial handles 44 px; axe clean.

## Player mental model and learnability

- **Prerequisites:** used a grain dryer and seen a rotation lesson; can read a moisture band and grade ticket.
- **Likely misconception:** dry beans can be dried like corn with hot air. The card pins the 35 °C ceiling to visible heat damage, not just a cap.
- **First success:** harvest at 16-22%, set air below 35 °C, watch moisture fall to 15% with no quality loss.
- **Teaching order:** gentle harvest band, 35 °C ceiling, low N as intentional, three-year rotation and shared host, splits and foreign matter, contract fallback.
- **Safe practice:** the dryer preview shows cost, time and heat damage before the batch; a rejected lot compares with feed diversion.

## Usability risks

- **Cranking the dryer past 35 °C** - prevention: hard line and warning before confirmation; recovery: quality loss on the receipt with grade effect.
- **Planting after sunflower without noticing** - prevention: rotation meter names the shared host; recovery: field card explains the outbreak with the rotation lesson.
- **Treating 40 lb/ac N as a bug** - prevention: planting dialog explains the crop's nitrogen behaviour; recovery: guide's N note one click away.
- **Assuming a rejected lot still pays** - prevention: ticket shows splits/dockage in dollars (`lot-quality.ts:57-150`); recovery: feed diversion and contract fallback together.
- **35 °C shown as a silent cap** - prevention: dial stops at the line with the reason written under it; recovery: receipt names the loss.
- **Missing moisture read as dry** - prevention: "not published" blocks the batch; recovery: manual sample or check.

## Emotional experience and pacing

- **Before:** care and caution — a crop that asks for gentleness.
- **During:** attentive drying with the 35 °C dial as a steady hand.
- **After:** relief at a well-graded fragile lot, or an honest lesson.
- **Peak and ending:** the dial holding below the line is the peak; the graded ticket is the ending. Remove the set-and-forget feeling.

## Juice and feedback moments

- **Air set below 35 °C** (level 1): dial settles and moisture estimate updates; reduced motion: same values; sound: none.
- **Batch completes** (level 2): moisture bar reaches 15% and quality holds; reduced motion: final values; sound: opt-in fan wind-down.
- **Sunflower-history warning** (level 1): Sclerotinia meter rises with a named cause; reduced motion: same; sound: none. Policy from `juice.ts:4-34`.

## Open questions

- Is a hard cap at 35 °C clearer than a free dial with damage feedback?
- How much split-bean detail before the grade ticket makes sense?
- Does the shared sunflower host actually change a rotation plan, or remain a footnote?

## Acceptance criteria

- [ ] The 35 °C drying ceiling and why it matters are understood.
- [ ] Sunflower history visibly raises Sclerotinia pressure before planting.
- [ ] The low 40 lb/ac N target is explained, not looking like a bug.
- [ ] Splits and foreign matter affect the grade ticket with dollars shown.
- [ ] A rejected lot offers feed diversion or contract fallback without minting money.
- [ ] Every irreversible action has a preview and confirmation.
- [ ] No raw tool name, JSON or bin id appears on a player surface.
- [ ] Air temperature is bounded, unit-labelled (°C), defaulted below the ceiling and explained, not silently capped.
- [ ] The dryer card shows moisture, temperature and days held beside the setting and ends in a receipt.
- [ ] Missing moisture reads "not published"; dial is keyboard complete and fits 360 px with 44 px targets.

## Core dependencies (out of scope)

- Drying, heat-damage and storage-rot models and publishing the 35 °C ceiling.
- Shared Sclerotinia pathogen model across sunflower and dry bean.
- 60 lb/bu grain profile, split-bean grade rules and dry-bean market pricing.
- Publishing split/foreign-matter shares and the low-N target.
