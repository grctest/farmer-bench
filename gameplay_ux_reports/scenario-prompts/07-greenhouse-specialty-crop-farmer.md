# Greenhouse / protected high-value crop - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/07-greenhouse-specialty-crop-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine is protected-cultivation rich (climate loop, sticky-card scouting, beneficial releases, transplant batches, postharvest grading, frost buffers) and the observation already publishes per-field greenhouse state plus protected, transplant and postharvest slices, but no Greenhouse card, Protected desk, climate panel or pack-line view exists: the string "greenhouse" does not appear anywhere in `src/_astro`.

## What the prompt asks for

- Stand up the protected enterprise: a structure with capital, frost buffer, usable acres and the nightly energy bill previewed before commit.
- Raise and place transplants: dated batches with cells and expiry, planted out with the capped establishment bonus visible when it applies.
- Tend the canopy: scout sticky cards, act on a count band without hidden pest pressure, and choose beneficials or a labelled spray.
- Harvest and pack a lot through the wash/pack/cool/grade line within daily capacity, with trim loss and grade outturn explained.
- Sell high-value lots through direct or specialty channels with certification, standing and delivery windows in view, then read the receivable line by line.
- Learn the margin from settled rows - structure and line capital, nightly energy, labour, lot revenue - with an honest "not enough settled data yet".

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Greenhouse card or Protected desk | no | no | no | `office-dialog.tsx:53-189` `TABS` and `:191-215` `DESKS` have no protected entry; `farm-board.tsx:148` counts only fields, herds and buildings |
| Build a structure with a capital and energy preview | no | partial | partial | `build_protected_structure` is registered (`crop-animal-expansion.ts:202`), but `action-catalog.ts` has no verb for it, so it lands in the specialist bucket (`:1249-1264`) with raw schema inputs |
| Climate mode with tonight's effect | no | partial | partial | `manage_greenhouse` (`greenhouse.ts:44`), `setGreenhouseClimate` (`greenhouse-climate.ts:167`), `greenhouseEnergyFactorForDay` (`:292`); the field carries `greenhouse` (`observe-views.ts:3099-3120`) and nothing renders it |
| Energy estimate before enabling, itemized line after | partial | partial | partial | `CLIMATE_ENERGY_CENTS` (`greenhouse-climate.ts:21`); energy posts to utilities/cash (`:313-321`); the ledger is only read generically (`water-desk.tsx:252-254`) with no link back to a climate panel |
| Transplant batches with cells, expiry and bonus | no | partial | partial | `raiseTransplants` (`transplants.ts:223`), `useTransplantBatch` (`:354`), `transplantAlerts` (`:474`); observed at `observe.ts:2864-2866` and `observe-views.ts:5096-5127`; no `action-catalog.ts` verb |
| Sticky count as a band, not truth | partial | partial | partial | `scout_field` (`action-catalog.ts:116`), `scoutGreenhouse` (`greenhouse-climate.ts:527`), `MAX_STICKY_COUNT`/`STICKY_PEST_ALERT_THRESHOLD` (`:29,33`), projected at `observe-views.ts:3109`; `pest-desk.tsx:370-371` shows only a threshold meter |
| Beneficial release distinguishable from spray | partial | partial | partial | `releaseGreenhouseBeneficials` (`greenhouse-climate.ts:571`), `beneficialRelease` (`pest-plan.ts:451`), rendered at `pest-desk.tsx:145`; the form labels both as generic pest actions |
| Harvest, pack and grade with capacity and trim loss | partial | yes | partial | `processHarvestLot` (`postharvest.ts:433`), `POSTHARVEST_LINES` capacity (`:45`), `disposeExpiredGradedLot` (`:745`); `processing-desk.tsx:139-181` is a generic record browser plus wizard |
| Sell with channel gates shown | partial | partial | partial | `sell-direct` (`action-catalog.ts:566`), `SaleableLots` (`market-depth.tsx:52`), PHI marker (`:118-126`), `gradedLotSaleGate` (`value-added-processing.ts:444`) |
| Itemized receivable or ticket | partial | partial | partial | `SettlementTicket` in `grain-sale-wizard.tsx:76-82`; `settlement-preview.ts` builds rows from bounded preview details only |
| Season margin with an honest unavailable state | no | no | no | `finance-desk.tsx` shows NAV and ledger records; there is no protected-enterprise margin card |
| Empty state that teaches the first build | no | n/a | no | Nothing in the dashboard mentions a protected structure; `glossary.ts:18-423` has no greenhouse terms |

Legend: yes = reachable and complete for the requirement; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode does not have that surface.

## Gaps

- `src/_astro/src/components/game/farm-board.tsx` draws fields, herds and buildings only; a protected house is indistinguishable from an open field.
- `src/_astro/src/components/game/office-dialog.tsx` has no Protected desk, so the Climate, Transplants, Scouting, Postharvest, Market and Season tabs do not exist.
- `src/_astro/src/game/crop-plan.ts:71-173` builds stress chips for rain, crust loss, trafficability, GDD, soil temperature, soil water and stage, but never surfaces a field's `greenhouseClimate` - vents, heat, humidity, sticky count, disease factor - even though `observe-views.ts:3099-3120` publishes them.
- `src/_astro/src/game/action-catalog.ts` has no verbs for `build_protected_structure`, `manage_greenhouse`, `raise_transplants`, `plant_transplants` or `process_harvest_lot`; every one is a specialist row labelled by tool name.
- `src/_astro/src/components/game/pest-desk.tsx` shows a threshold meter and beneficial cards but no sticky-count band, trend line or per-house context, and cannot distinguish a biological release from a spray.
- `src/_astro/src/components/game/processing-desk.tsx` has no line card, lot queue, grade-outturn table or trim-loss readout; postharvest capacity is never shown.
- `src/_astro/src/game/suggestions.ts:97-335` is crop-first (mature field, bare field, herd feed, weather alerts); it can never suggest venting, scouting a rising sticky band or planting out a ready batch.
- `src/_astro/src/components/game/farm-summary.tsx:85-87` renders only today's weather line, so a humidity or heat decision has no forecast context.
- `src/_astro/src/game/glossary.ts:18-423` lacks "sticky card", "beneficial", "trim loss" and "establishment bonus", so the specialist form cannot teach its own vocabulary.
- The empty state from the prompt has no component to live in.

## Proposed UX

- **Greenhouse card (farm board):** one bay-shaped tile per protected house with covered acres, climate mode icon, temperature/humidity and drift arrow, sticky band, disease chip, transplant alert count, line capacity and last night's energy. Enter opens the Protected desk; the card is the only always-visible summary.
- **Protected desk:** a tablist - Climate, Transplants, Scouting, Postharvest, Market, Season - with a persistent header keeping covered acres, climate mode, sticky band, disease chip, energy tonight and line capacity visible. One layer down per tab; no tab shows another tab's detail.
- **Climate tab:** three mode cards (vent / heat / closed), each stating "Tonight: closes vents, heats to 18 °C, about $38-46 energy (estimate)". The estimate is labelled before commit; the confirm dialog repeats it and names the houses affected.
- **Transplants tab:** a batch table (crop, cells used/cap, sown date, ready chip, days to expiry, assigned field), a bench capacity bar, and a Plant out action whose preview names batch id, field, work-order resources, establishment bonus and the forecast band.
- **Scouting tab:** house selector; sticky counts as a band with a trend arrow and the words "estimate from sticky cards"; beneficial cards (target pest, rate, cost, houses) beside the labelled spray alternative, each with a distinct icon.
- **Postharvest tab:** a line card (capacity used, labour hours, energy), a lot queue, a grade-outturn table, and a trim-loss readout per packed lot with the source lot id.
- **Market tab:** channel cards that state their gates first (certification, standing, delivery window), then a lot picker and a ticket preview that marks grade-table price versus contracted price.
- **Season tab:** settled rows for structure capital, line capital, nightly energy, labour and lot revenue; a separate projection block that either takes player-entered assumptions or reads "not enough settled data yet".
- **Empty state:** "No greenhouse yet. Build a small structure, enable climate, and raise your first transplant batch." with a Build button that opens the structure preview.
- **Primary flow:** map -> Greenhouse card -> Climate -> choose vent -> review tonight's effect and energy range -> confirm -> advance Night -> energy ledger line appears -> header shows the settled climate state.

## Data and server needs

- Add a typed `ProtectedDeskView` to `DeskViews` (`protocol.ts:931-965`) carrying structures (acres, frost buffer, capital, condition), climate per house (mode, temperature, humidity, disease factor, sticky count), transplant batches, line capacity and season rows.
- Replace `protectedLand?: unknown` (`protocol.ts:956`, populated at `observation.ts:624`) with that typed view; project the greenhouse block (`observe-views.ts:3099-3120`), protected view (`:5033-5042`), transplant view (`:5096-5127`) and postharvest view (`:5043-5092`) into it instead of relying on the 14-field record cap (`records.ts:125`).
- Publish a `greenhouseEnergyTonight` estimate beside the settled `energyCents` line so the preview and the ledger can be compared.
- Extend `PreviewResult.details` for structure builds and transplant plant-outs with capital, frost buffer, cells, expiry and establishment bonus.
- Add guided verbs in `action-catalog.ts` for the already-registered tools, with entity pickers for house, batch and field.
- Carry each structure's `enablingTool` through the typed view so a blocked row always says what unblocks it.
- Keep `redactSeeds`; batch ids, expiry dates and energy cents must survive redaction.

## Accessibility

- Keyboard path: map -> Greenhouse card -> tablist (arrows, Home/End) -> record -> dialog -> confirm; `useFocusTrap` already covers `action-dialog.tsx:64` and `office-dialog.tsx:305`, and focus must return to the invoking card.
- No colour-only state: climate mode, sticky band, disease and batch status each carry an icon and a word, matching the herd-alert word pattern (`farm-board.tsx:100-112`).
- Units with tabular figures everywhere: sq ft, crates, $/crate, kWh, %RH, °C.
- The drift arrow is never the only signal: settled temperature and humidity are always written out.
- Humidity, sticky-trend and grade-outturn charts need a text summary and a data-table toggle.
- Reduced motion snaps the climate arrow and count-ups to settled values; `juiceLevel` already caps Guided at 2 with 3 at milestones (`juice.ts:8-14`).
- 8th-grade copy; glossary entries for "sticky card", "beneficial", "trim loss" and "establishment bonus" open on first use.

## Player mental model and learnability

- **Prerequisites:** plants grow under cover; humidity and heat drive disease; a batch is a finite input; a graded lot is a different product from a raw lot.
- **Likely misconception:** "A greenhouse means no weather." The Climate panel must show overnight humidity drift and the energy bill together, so cover reads as a tool, not immunity.
- **First success:** sow a batch, watch the ready chip appear, plant it out and see the establishment bonus on the field card.
- **Teaching order:** build structure -> enable climate -> raise and plant transplants -> scout -> release a beneficial -> harvest -> pack and grade -> sell direct -> sign a specialty contract.
- **Safe practice:** practice mode with a starter house; climate changes are reversible; direct sales are previewed; contracts can be inspected before signing.

## Usability risks

- **The sticky count is read as exact pest pressure** - prevention: band, trend and "estimate from sticky cards"; recovery: scout again after a day and compare the trend.
- **The first energy bill is a surprise** - prevention: tonight's range appears before enabling or adjusting climate; recovery: the ledger line links back to the Climate tab.
- **A transplant batch silently expires** - prevention: an expiry countdown and an alert naming the plant-out action; recovery: the expired batch stays visible with a discard action.
- **Trust risk: a graded lot's price is mistaken for the raw lot's price** - prevention: the ticket names grade, source lot and grade-table line; recovery: open the lot passport.

## Emotional experience and pacing

- **Before:** curiosity and ambition - a workshop for valuable plants.
- **During:** attentiveness to a living climate, with small satisfactions when a release eases a pest flare or a lot grades clean.
- **After:** pride in a well-graded lot; sober acceptance when a batch expires or a delivery window closes.
- **Peak and ending:** the first specialty settlement is the peak; the season margin view is the ending. Remove the feeling of fiddling with vents that show no consequence.

## Juice and feedback moments

- **Night climate settles** (level 1): the humidity arrow moves to its settled value with a neutral tone; reduced motion: static delta text; sound: none.
- **Beneficial release** (level 2): the pest band eases and a beneficial chip appears on the house; reduced motion: chip and number only; sound: a soft wing flutter, opt-in.
- **Graded lot minted** (level 2): the lot passport flips from source to graded with a grade stamp; reduced motion: static stamp; sound: one soft stamp, opt-in.
- **First specialty settlement** (level 3): the receivable posts and the contract row seals; reduced motion: final numbers; sound: a warm chime, opt-in.

## Open questions

- How much climate granularity - per house or per bay - can a student manage before the nightly ritual becomes a spreadsheet?
- Should beneficials and sprays share one recommendation card, or stay separate so the biological choice feels deliberate?
- Does the grade line teach trim loss better as a number or as a visual outturn pile?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Building a structure previews capital, frost buffer and nightly energy before confirm.
- [ ] Climate changes state what Night will do and post an itemized energy line afterwards.
- [ ] A transplant batch shows cells, expiry and the establishment bonus, and is consumed exactly once.
- [ ] Sticky counts are presented as noisy estimates, never as hidden pest pressure.
- [ ] A beneficial release visibly changes pest or yield factors and is distinguishable from a spray.
- [ ] The line enforces daily capacity and shows trim loss and grade outturn for every graded lot.
- [ ] Every sale channel shows its gates (certification, standing, delivery window) before a lot is chosen.
- [ ] Any margin projection the engine cannot settle shows "not enough settled data yet".

## Core dependencies (out of scope)

- Night climate simulation, humidity drift, energy billing and the disease factor are engine models (`greenhouse-climate.ts`, `protected-cultivation.ts`); the UI displays their results.
- Structure capital/NAV, frost buffer and protected-field bounds are engine rules.
- Transplant batch expiry and the establishment-bonus cap are engine authority (`transplants.ts`).
- Grade-table pricing, trim loss and channel acceptance are engine and catalog truth.
- A fixed-seed protected-cultivation margin is unproven; the UX must not promise a payback number the engine cannot settle.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-14-scenario-personas-enterprises.md`): flower stand/lot detail; unified sale-gate banner across livestock/milk/flower/grain; herd-work slice; field-card primitive; workspace tabs; ~75 code sentences.
- **Still open:**
  - `src/_astro/src/components/game/farm-board.tsx` draws fields, herds and buildings only; a protected house is indistinguishable from an open field.
  - `src/_astro/src/components/game/office-dialog.tsx` has no Protected desk, so the Climate, Transplants, Scouting, Postharvest, Market and Season tabs do not exist.
  - `src/_astro/src/game/crop-plan.ts:71-173` builds stress chips for rain, crust loss, trafficability, GDD, soil temperature, soil water and stage, but never surfaces a field's `greenhouseClimate` - vents, heat, humidity, sticky count, disease factor - even though `observe-views.ts:3099-3120` publishes them.
  - `src/_astro/src/game/action-catalog.ts` has no verbs for `build_protected_structure`, `manage_greenhouse`, `raise_transplants`, `plant_transplants` or `process_harvest_lot`; every one is a specialist row labelled by tool name.
  - `src/_astro/src/components/game/pest-desk.tsx` shows a threshold meter and beneficial cards but no sticky-count band, trend line or per-house context, and cannot distinguish a biological release from a spray.
  - `src/_astro/src/components/game/processing-desk.tsx` has no line card, lot queue, grade-outturn table or trim-loss readout; postharvest capacity is never shown.
  - `src/_astro/src/game/suggestions.ts:97-335` is crop-first (mature field, bare field, herd feed, weather alerts); it can never suggest venting, scouting a rising sticky band or planting out a ready batch.
  - `src/_astro/src/components/game/farm-summary.tsx:85-87` renders only today's weather line, so a humidity or heat decision has no forecast context.
  - `src/_astro/src/game/glossary.ts:18-423` lacks "sticky card", "beneficial", "trim loss" and "establishment bonus", so the specialist form cannot teach its own vocabulary.
  - The empty state from the prompt has no component to live in.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
