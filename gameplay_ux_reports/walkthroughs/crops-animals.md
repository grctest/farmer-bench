# Crop and animal reports - verification walkthrough

> Verification of the 18 `crops-*.md` and 10 `animals-*.md` acceptance criteria against the current Guided Farm UI, server projection and engine tests. Evidence is cited by file and, where possible, symbol. `met` needs concrete evidence; `partial` names what exists and what is missing; `unmet` means nothing exists.

Shared surfaces referenced below: `src/_astro/src/components/game/crop-desk.tsx` (CropDesk), `crop-season-wizard.tsx` (CropSeasonWizard), `animals-desk.tsx` (AnimalsDesk, HerdPage), `animal-care-wizard.tsx` (AnimalCareWizard), `action-dialog.tsx` (ActionDialog), `src/_astro/src/common/game-flows.tsx` (ActionWizard, PreviewPanel, SettlementTicket), `src/_astro/src/game/crop-plan.ts`, `season-plan.ts`, `herd-plan.ts`, `entity-choices.ts`, `action-catalog.ts`, `market-depth.tsx` (SaleableLots), `storage-desk.tsx` (StorageDesk), `src/_elysia/app/src/protocol.ts` (TurnContext, SaleableLotView, StorageLotView), `src/_astro/tests/`, `tests/unit/engine/`.

## crops-01-corn.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON/tool name | met | `crop-desk.tsx:565-1120` CropDesk + `crop-season-wizard.tsx:43-151` + labeled form; JSON only in the optional Expert panel (`action-dialog.tsx:168-178`) |
| 2 | Expensive/irreversible action has preview + confirmation | met | `action-dialog.tsx:102-118` Details -> Review runs the engine dry-run before "Do it" |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx:134-260` turn receipt/details; `journal-panel.tsx:265-318` inbox entries |
| 4 | Empty field to sold corn; planting dialog shows window, soil-temp gate, insurance deadline | partial | Soil-temp gate and warning exist (`season-plan.ts:85-93`, `crop-plan.ts:69-79`); no planting-window position or insurance deadline in `crop-season-wizard.tsx:43-151` |
| 5 | Yield loss has named cause, magnitude, response | partial | `crop-plan.ts:327-351` lossExplanations prints matching alert text only; no magnitude or suggested response |
| 6 | Harvest panel previews moisture, shrink, drying cost, storage risk | partial | `crop-plan.ts:254-313` harvestReadiness compares moisture with 15%; no shrink, drying cost or storage risk before booking the combine |
| 7 | Badly stored lot visibly loses value; bin card explains why | met | `storage-desk.tsx#LotPassportPanel` now renders every lot's moisture, grade, storability, storage loss, holding temp/RH, ventilation, wet holding, mycotoxin and heating flags from `lot-quality.ts#storageLotPassport` (tested in `tests/lot-quality.test.ts`); `storage-desk.tsx:104-131` keeps the plain-language hints |
| 8 | Flowering spray beside hives shows hazard before confirmation | met | `pest-triage-wizard.tsx:185-201` bloom detection + hive/apiary presence note before the action opens; engine pollinator gate at `application-constraints.ts:447-448` |
Notes: The desk, wizard and journal are real; the corn-specific planting, harvest and storage decision panels are not.

## crops-02-corn-early.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON/tool name | met | `crop-desk.tsx:565-1120` + `crop-season-wizard.tsx:43-151`; JSON only optional (`action-dialog.tsx:168-178`) |
| 2 | Expensive/irreversible action has preview + confirmation | met | `action-dialog.tsx:102-118` Review + confirm |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx:134-318` |
| 4 | Explain the early-hybrid premium after one season | unmet | No premium explainer; `corn_early` appears only as a catalog crop (`corn_early.json:2-3`) and engine alias (`crop-completion.ts:420`) |
| 5 | Planting dialog shows earlier window, seed premium, non-RMA caveat | unmet | `crop-season-wizard.tsx` shows field/operation only; no window, premium or RMA caveat |
| 6 | Frost-escape benefit as dated risk comparison | unmet | No dated frost-risk surface |
| 7 | Season review reconciles frost loss avoided, yield difference, seed cost | unmet | Only `day-recap-dialog.tsx` exists; no season review screen |
Notes: Nothing beyond the generic crop loop is surfaced for the early hybrid.

## crops-03-soybean.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON/tool name | met | `crop-desk.tsx:565-1120` + `crop-season-wizard.tsx:43-151` |
| 2 | Expensive/irreversible action has preview + confirmation | met | `action-dialog.tsx:102-118` |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx:134-318` |
| 4 | Explain the legume credit and where it went | partial | `crop-plan.ts:202-208` rotationHint says "legume N credit possible"; engine banks it at harvest (`crop-completion-harvest.ts:616-639,1434-1436`); no "where it went" view |
| 5 | Planting dialog shows low starter N, credit, pollination flag | unmet | No such fields in `crop-season-wizard.tsx` or `action-dialog.tsx` |
| 6 | Shatter and moisture losses as bushels and dollars on harvest and sale | partial | Sale lots show moisture discount in dollars and dockage (`market-depth.tsx:92-150`, `lot-quality.ts:107-145`); shatter loss and a harvest summary are missing |
| 7 | Consecutive soybean raises pathogen pressure; next season shows carried credit | partial | Rotation hint warns a repeated crop (`crop-plan.ts:200-208`) and host groups exist (`crop-quality.ts:1606-1623`); no next-season field plan |
Notes: Credit is computed in the engine but only hinted at in the UI.

## crops-04-winter-wheat.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON/tool name | met | `crop-desk.tsx:565-1120` + `crop-season-wizard.tsx:43-151` |
| 2 | Expensive/irreversible action has preview + confirmation | met | `action-dialog.tsx:102-118` |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx:134-318` |
| 4 | Understand before planting that harvest is next year | unmet | No year-boundary explanation in the crop desk or wizard |
| 5 | Year-boundary recap shows growing field, cost so far, expected harvest | unmet | Only `day-recap-dialog.tsx`; no year recap |
| 6 | Field card survives the boundary with stand, stage, history | partial | `crop-desk.tsx:74-94` reads stand/stage from the current context; no history survives because history is not shown (`crop-plan.ts:143-209` only reads one previous crop) |
| 7 | Vernalization meter with plain-language failure explanation | unmet | Engine tracks vernalization (`agronomy.ts:292-294`, `chill-photoperiod.ts`); no meter in the UI |
| 8 | Straw and grain as separate lots and ledger lines | met | Harvest mints `straw-bedding` and posts it separately (`crop-completion-harvest.ts:343-354,1551-1557`); storage desk lists inventory lots (`storage-desk.tsx:139-...`) |
Notes: Engine year-boundary behavior exists, but the UI has no year recap or vernalization meter.

## crops-05-oats.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON/tool name | met | `crop-desk.tsx:565-1120` + `crop-season-wizard.tsx:43-151` |
| 2 | Expensive/irreversible action has preview + confirmation | met | `action-dialog.tsx:102-118` |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx:134-318` |
| 4 | Explain bushel seeding and the 32 lb/bu effect | partial | Catalog seeds in `bu` (`oats.json:66`) and `crop-desk.tsx:225-243` shows the seed rate/unit; no 32 lb/bu explanation |
| 5 | Planting dialog shows bu/ac, seeds/ac, frost exposure, cost | partial | Generic seed-rate form fields from the tool schema (`action-dialog.tsx`); no seeds/ac, frost exposure or cost breakdown |
| 6 | Damp bin shows mould risk and a concrete airflow or sale recommendation | partial | `storage-desk.tsx:104-131` flags wet/hot/heating with "dry or aerate"; mycotoxin risk is only shown at sale (`lot-quality.ts:149-154`), no sale recommendation |
| 7 | Feed and food grade distinguished with the reason | partial | Grade and grade discount appear on the sale lot (`market-depth.tsx:114,238-241`); the reason is only the grade name (`lot-quality.ts:57-59`) |
Notes: Sale-side quality detail is stronger than the storage-side explanation.

## crops-06-sorghum.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON/tool name | met | `crop-desk.tsx:565-1120` + `crop-season-wizard.tsx:43-151` |
| 2 | Expensive/irreversible action has preview + confirmation | met | `action-dialog.tsx:102-118` |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx:134-318` |
| 4 | Explain the drought hedge and when it beats corn | unmet | No sorghum comparison or guide copy |
| 5 | Comparison uses this field's soil and weather | unmet | No comparison surface |
| 6 | Non-crop-specific drought response labelled estimate | unmet | Preview lines are tagged estimate (`crop-season-wizard.tsx:61`), but no drought response exists |
| 7 | Corn header accepted; sorghum settles at its own reference price | met | `equipment.json` `corn_header_8row` crop_scope includes sorghum (line 828); `markets.ts:371-375` prices sorghum at its own base |
Notes: Harvest/price behavior is correct; the drought-hedge teaching surface is absent.

## crops-07-sunflower.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON/tool name | met | `crop-desk.tsx:565-1120` + `crop-season-wizard.tsx:43-151` |
| 2 | Expensive/irreversible action has preview + confirmation | met | `action-dialog.tsx:102-118` |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx:134-318` |
| 4 | Explain why sunflower is priced by weight, not bushel | partial | Catalog seeds/quotes in `lb` (`sunflower.json:66`, `markets.ts:380-385`); the UI shows the lot unit but no explanation |
| 5 | Hive cost and pollination boost together before commitment and in season review | unmet | No hive cost in the planting flow and no season review |
| 6 | Bloom-time spray beside hives produces warning and consequence | partial | Warning exists (`pest-triage-wizard.tsx:185-201`) and the engine pollinator gate can refuse (`application-constraints.ts:447-448,618`); no visible consequence or outcome explanation |
| 7 | Damp sunflower lot self-heats and loses value; oil premium only when gates met | partial | Storage heating flags (`storage-desk.tsx:104-131`), bin-heating reason at sale (`lot-quality.ts:214-217`); no oil-premium gate display |
Notes: Weight-based pricing is in the data; pollination economics are not surfaced.

## crops-08-canola.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON/tool name | met | `crop-desk.tsx:565-1120` + `crop-season-wizard.tsx:43-151` |
| 2 | Expensive/irreversible action has preview + confirmation | met | `action-dialog.tsx:102-118` |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx:134-318` |
| 4 | Explain why canola gets no legume credit | partial | Canola is outside the legume set (`crop-plan.ts:152`), so no credit note appears; no explanation of why |
| 5 | Planting dialog shows the low expected stand as normal | unmet | No stand expectation in the planting flow |
| 6 | Hive decision shows cost and benefit before commitment | unmet | No hive decision surface |
| 7 | Damp canola bin self-heats and loses value; oil premium only when gates met | partial | Same storage heating flags (`storage-desk.tsx:104-131`); no oil-premium gate display |
Notes: Absence of the legume credit is correct behavior, but it is not explained.

## crops-09-pumpkin.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON/tool name | met | `crop-desk.tsx:565-1120` + `crop-season-wizard.tsx:43-151` |
| 2 | Expensive/irreversible action has preview + confirmation | met | `action-dialog.tsx:102-118` |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx:134-318` |
| 4 | Understand before planting that pumpkins need a buyer and hand labour | unmet | No pre-plant buyer/labour explanation; pumpkin programme exists only in `specialty-contracts.ts:890-912` |
| 5 | Pollination status and fruit set visible through flowering | unmet | `fieldStress` has no pollination/fruit-set chip (`crop-plan.ts:64-136`) |
| 6 | Hand-harvest dialog previews crew cost and expected pounds | unmet | No pumpkin harvest dialog |
| 7 | Holding past window or below 10 °C produces a clear, explained loss | partial | Holding window and heating are shown (`storage-desk.tsx:264-310`); no 10 °C pumpkin-specific explanation |
| 8 | Contract rejection offers a direct-market fallback | unmet | No rejection/fallback surface |
Notes: Only generic field and storage surfaces apply to pumpkins.

## crops-10-dry-bean.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON/tool name | met | `crop-desk.tsx:565-1120` + `crop-season-wizard.tsx:43-151` |
| 2 | Expensive/irreversible action has preview + confirmation | met | `action-dialog.tsx:102-118` |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx:134-318` |
| 4 | Understand the 35 °C drying ceiling and why it matters | partial | Engine owns and enforces `DRY_BEAN_MAX_DRYING_AIR_TEMP_C = 35` (`drying.ts:1547-1567`); the dry-grain action does not display it (`action-catalog.ts:447-453`) |
| 5 | Sunflower history visibly raises Sclerotinia before planting | partial | Host groups share Sclerotinia (`crop-quality.ts:1606-1623`); no pre-plant display |
| 6 | Low 40 lb/ac N target explained | partial | Nutrient gauges show a target band (`crop-desk.tsx:336-380`); no 40 lb/ac explanation |
| 7 | Splits/foreign matter affect grade with dollars; rejected lot offers feed/contract fallback | partial | Dockage and cracked grain are priced and shown (`lot-quality.ts:126-145`); no splits/foreign-matter dollars and no rejection fallback UI |
Notes: The drying ceiling is enforced but invisible to the player.

## crops-11-barley.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON/tool name | met | `crop-desk.tsx:565-1120` + `crop-season-wizard.tsx:43-151` |
| 2 | Expensive/irreversible action has preview + confirmation | met | `action-dialog.tsx:102-118` |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx:134-318` |
| 4 | List the four malting gates after one season | partial | Engine gates protein/moisture/germination/DON (`crop-quality.ts:1860-1938`); no UI teaching or gate list |
| 5 | Protein gauge responds to N before commitment | unmet | No protein gauge in the crop or planting surface |
| 6 | DON event explained and changes grade | partial | DON risk rejects malting in the engine (`crop-quality.ts:1867-1892`, `crop-completion-harvest.ts:975-977`); no UI explanation |
| 7 | Storage time threatens the premium; channels show grade reason and net price | partial | Sale lot shows grade, net quote and days-held reason (`market-depth.tsx:114,144`, `lot-quality.ts:222-224`); the malting refusal reason is not surfaced |
Notes: Malting economics are in the engine; the protein/DON teaching surface is missing.

## crops-12-potato.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON/tool name | met | `crop-desk.tsx:565-1120` + `crop-season-wizard.tsx:43-151` |
| 2 | Expensive/irreversible action has preview + confirmation | met | `action-dialog.tsx:102-118` |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx:134-318` |
| 4 | State why potatoes must be cured before storage | partial | Engine models curing days (`crop-quality.ts:130-148,565`); no UI explanation |
| 5 | Generic planter/harvester refused with the correct machine named | met | `machine-capability.ts:803-815` scoped planter fails closed; `machine-capability.ts:970-985` requires a scoped root-crop lifter; test `machinery-configuration-uptime.test.ts:127` |
| 6 | Blight pressure visible; timely spray changes the outcome | partial | Pest desk/triage exist and late blight is modeled (`phenology.ts:788`); no blight chip on the field card |
| 7 | Cellar dashboard projects 30-day loss and recommends an action | partial | Storage risk hints (`storage-desk.tsx:104-131`) and `storageLossPct` exist (`protocol.ts:828`); no 30-day projection or recommendation |
| 8 | Grade US No.1/No.2/sample explained; next-season plow a real obligation | partial | Grade and discount shown (`market-depth.tsx:238-241`); no grade explanation and no plow obligation surface |
Notes: Machine gating is solid; curing, blight and cellar guidance are not surfaced.

## crops-13-sugar-beet.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON/tool name | met | `crop-desk.tsx:565-1120` + `crop-season-wizard.tsx:43-151` |
| 2 | Expensive/irreversible action has preview + confirmation | met | `action-dialog.tsx:102-118` |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx:134-318` |
| 4 | Understand before planting that beets sell only through the cooperative | partial | Sugar beet is contract-gated (`timing-curves.ts:1066`, test `soil-planting-rewards.test.ts:680`) and the coop channel lists it (`markets.json:39-50`); no UI explanation and other channels also list it |
| 5 | Sugar and tare visible and explained before delivery | partial | Tare/breakage is priced in the engine (`crop-completion-harvest.ts:1105-1150`); no pre-delivery sugar/tare display |
| 6 | Clamp shows holding days, frost protection, quality decline | partial | Holding days/window shown (`storage-desk.tsx:264-310`); frost protection and quality decline are engine-only (`crop-quality.ts:466-513`) |
| 7 | Value factor explained on the delivery ticket | partial | Net quote and grade discount show on the sale ticket (`grain-sale-wizard.tsx:79-118`); the value factor itself is not explained |
| 8 | Crop-scoped lifter enforced with reason and hire option; next-season plow obligation | partial | Scoped lifter enforced (`crop-completion-harvest.ts:1146-1150`); contractor hire exists (`contractor-booking-wizard.tsx`); no clear reason or plow obligation |
Notes: Contract gating and tare pricing exist; the cooperative/clamp teaching surface does not.

## crops-14-alfalfa.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Cut, bale, store, sell hay without JSON/tool name | partial | Labeled Harvest, Store grain and Sell forage actions (`action-catalog.ts:102,368,678`); no cut/bale planner or manage_forage action |
| 2 | Cut planner shows cure forecast and cut-now-vs-wait | unmet | No cut planner |
| 3 | Wet baling shows combustion risk and requires explicit confirmation | unmet | No wet-baling surface |
| 4 | Every cut produces a windrow/lot plus inspectable journal/inbox entry | partial | Engine creates windrow/forage lots and recovery messages (`forage.ts:733,793,1051`); no cut UI, though actions route through the journal (`journal-panel.tsx`) |
| 5 | Stand age and its effect on next season's cuts visible on field card | partial | `cropGuide` exposes stand life (`crop-plan.ts:232-245`) in the catalog, not the field card |
| 6 | Grade discounts appear on the sale ticket | met | Grade discount and net quote in `market-depth.tsx:238-241` and `grain-sale-wizard.tsx:115-118` |
| 7 | Rotation bonus previewed when planning the following crop | partial | `crop-plan.ts:202-208` notes "legume N credit possible" after alfalfa; no bonus amount |
| 8 | Full loop completable with keyboard only | partial | Buttons/inputs are native controls and a11y tests cover focus/live regions (`game-a11y.test.ts:20-66`); no end-to-end keyboard test |
Notes: Forage engine behavior exists; cutting, baling and curing are not surfaced.

## crops-15-cover-mix.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Explain what a cover earns without ever seeing a sale | partial | `crop-plan.ts:202-208` notes the legume credit and termination returns biomass N (`crop-operations.ts:1436-1450`); no cover-specific explanation |
| 2 | Service receipt lists each effect and where it lands | unmet | No service receipt |
| 3 | No Sell action for a cover lot without the "no elevator sale" explanation | partial | No cover-specific sale guard or explanation; the market desk sells generic lots (`market-desk.tsx:242-...`) |
| 4 | Early-versus-late termination tradeoffs previewed before confirmation | partial | Terminate goes through the preview dialog (`action-dialog.tsx:102-118`); no early/late comparison |
| 5 | Grazing discoverable when a herd exists and disabled with a reason when not | unmet | No grazing surface |
| 6 | Next crop visibly shows inherited effects | partial | Rotation hint names the predecessor (`crop-plan.ts:178-209`); no inherited-effect display |
| 7 | Flow completable with keyboard only | partial | Native controls + a11y tests (`game-a11y.test.ts`); no end-to-end test |
Notes: Cover benefits live in the engine; the UI only hints at the rotation note.

## crops-16-cut-flowers.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Cut, grade, cool, sell bunches without JSON/tool name | partial | Florist settlement action (`action-catalog.ts:685`) and market sale exist; no cut or cool surface |
| 2 | Cooler capacity checked before a cut is confirmed | partial | Engine requires a serviceable flower cooler at harvest (`crop-completion.ts:1473`); no UI capacity check |
| 3 | Every bunch lot shows grade, cooler history and price before sale | partial | Grade/price on sale lots (`market-depth.tsx:114-144`); cooler history missing |
| 4 | Four-cut counter and regrowth visible after each cut | unmet | No counter or regrowth surface |
| 5 | Cull handling clear and never pays cash | unmet | No flower cull surface |
| 6 | Warm-cooler losses attributed and recoverable | unmet | Engine cooler failure exists (`crop-quality.ts:1263-1264`); no attribution/recovery UI |
| 7 | Keyboard-only flow with reduced motion | partial | Reduced motion CSS (`global.css:206`) and native controls; no end-to-end test |
Notes: Only the sale side of the flower loop is surfaced.

## crops-17-ornamental-sunflower.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Labelled as cut flowers, distinct from oilseed sunflower, everywhere | partial | Catalog distinguishes "Ornamental sunflowers (cut stems)" vs "Sunflowers" (`sunflower_flowers.json:2-4`, `sunflower.json:2-3`) and `CropCard` shows it (`crop-desk.tsx:190-213`); sale lots use product ids only |
| 2 | Pollination has a visible, explained effect on stem/bloom quality | unmet | No stem/bloom quality surface |
| 3 | Quantities in stems or bunches, never bushels or pounds | partial | Catalog yield/seed units are bunch/seeds (`sunflower_flowers.json:40-45`); generic market display uses the lot unit |
| 4 | Cutting gated on bloom stage with the block reason shown | unmet | No cutting flow |
| 5 | Cooler capacity and freshness visible before and after a cut | unmet | No cooler surface |
| 6 | Grades and prices inspectable before sale | met | `market-depth.tsx:47-210` SaleableLots + quality detail; `grain-sale-wizard.tsx:115-118` grade/net |
| 7 | Keyboard-only play completes the loop | partial | Native controls + a11y tests (`game-a11y.test.ts`); no loop test |
Notes: Catalog identity is right; the ornamental cutting/cooling loop is absent.

## crops-18-corn-soybean-rotation-seam.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | See the last four crops on a field without a report | met | `desks.crop.fieldHistory` projects the last four seasons per field (`observation.ts#fieldHistoryView`) and `crop-desk.tsx` renders the strip via `crop-plan.ts#fieldHistoryRow` (tested in `tests/crop-plan.test.ts`) |
| 2 | Continuous-corn penalty and soybean release explained before planting | partial | The crop desk now shows the engine rotation verdict: accepted/rejected, penalty factor and reasons (`rotationAcceptance` projected into `desks.crop.fieldHistory[].rotation`); soybean N release is still only the "legume N credit possible" hint |
| 3 | Legume N credit in the harvest summary and ledger | partial | Engine banks it (`crop-completion-harvest.ts:616-639,1434-1436`); no harvest summary UI |
| 4 | Missing history year gives a gentle warning, not a crash or silent skip | partial | `rotationHint` returns undefined safely (test `crop-plan.test.ts:60-63`); no warning |
| 5 | Same rotation run twice shows a consistent story | partial | Deterministic engine state, but no comparison surface |
| 6 | Keyboard navigation reaches history and planner | met | The history strip is static text and the planner buttons (`field-pass-planner.tsx`) are native buttons reachable by keyboard alongside the existing wizard |
Notes: Rotation logic is one-step only; the multi-year history seam is missing.

## animals-01-layer-hen.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON/tool name | met | `animals-desk.tsx:513-788` AnimalsDesk + `animal-care-wizard.tsx:49-158`; labeled form (`action-dialog.tsx`) |
| 2 | Expensive/irreversible action has preview + confirmation | met | `action-dialog.tsx:102-118` |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx:134-318` |
| 4 | Range premium and confinement alternative before housing is chosen | unmet | Housing card shows capacity only (`animals-desk.tsx:655-690`) |
| 5 | Stale bedding visible with days elapsed and an enabling action | unmet | No bedding row in `herd-plan.ts:126-233` |
| 6 | Treatment withdrawal blocks Sell and states days remaining | partial | Withdrawal clocks shown (`herd-plan.ts:279-327`, `animals-desk.tsx:389-393`) and sell warning (`season-plan.ts:175-185`); no explicit blocked-Sell state |
| 7 | Heat warning before mortality rises, with an action | partial | `heatDanger` flag (`entity-choices.ts:106-107`) and warning (`season-plan.ts:193-195`); no action beyond the warning |
| 8 | Lifecycle timeline shows current stage, next stage, days remaining | partial | `reproTimeline` shows breeding/calving/lactation (`herd-plan.ts:239-271`); not a full lifecycle |
| 9 | Manure visible in holdings and applied or sold | partial | Manure desk and spread wizard (`manure-desk.tsx:187-...`, `manure-spread-wizard.tsx`); no manure sale surface |
Notes: The herd page is a generic record view; poultry-specific housing, bedding and lifecycle guidance are missing.

## animals-02-broiler.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON/tool name | met | `animals-desk.tsx:513-788` + `animal-care-wizard.tsx:49-158` |
| 2 | Expensive/irreversible action has preview + confirmation | met | `action-dialog.tsx:102-118` |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx:134-318` |
| 4 | Never shows unrealized daily value for a growing batch as cash/NAV | partial | `finance-desk.tsx` shows cash/NAV; no broiler-batch valuation guard or test is surfaced |
| 5 | Active phase and boundaries visible, with a wrong-phase warning | unmet | No broiler phase surface |
| 6 | Mid-cycle ration switch shows the transition penalty before applying | unmet | No ration-switch preview |
| 7 | Withdrawal blocks Sell with days remaining | partial | Clocks shown (`herd-plan.ts:279-327`); no explicit blocked-Sell state |
| 8 | Sale quote shows grade, live weight, price/lb and cannot be overridden | partial | Grade and net price on sale lots (`market-depth.tsx:114-144`); no live weight and no lock indicator |
| 9 | After sale, a new batch starts from the empty state in two clicks | unmet | No batch-start flow |
Notes: Generic herd care works; broiler phase, ration and batch lifecycle surfaces do not.

## animals-03-beef-cow-calf.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON/tool name | met | `animals-desk.tsx:513-788` + `animal-care-wizard.tsx:49-158` |
| 2 | Expensive/irreversible action has preview + confirmation | met | `action-dialog.tsx:102-118` |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx:134-318` |
| 4 | Blocked breeding shows the age/BCS reason | partial | Engine gates age/condition (`livestock-breeding.ts:46`); the UI shows only a generic action reason tooltip (`animals-desk.tsx:632-645`) |
| 5 | Sire choice shows EPD differences and a conception-risk band | unmet | No sire selection surface |
| 6 | Colostrum window is an urgent timer with one action | unmet | No colostrum surface |
| 7 | Heat stress visible before it silently reduces conception | partial | `heatDanger` warning (`season-plan.ts:193-195`); no conception link |
| 8 | Open or low-condition cows get a cull recommendation with a quote | partial | `cullQuote` lists linked sale records (`herd-plan.ts:382-387`, `animals-desk.tsx:416-420`); no recommendation logic |
| 9 | Pasture rotation and hay reserve visible and actionable | partial | Feed reserve shown (`herd-plan.ts:161-177`); no pasture rotation |
Notes: Breeding depth exists in the engine; the cow-calf decision surface is largely absent.

## animals-04-feedlot-cattle.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON/tool name | met | `animals-desk.tsx:513-788` + `animal-care-wizard.tsx:49-158` |
| 2 | Expensive/irreversible action has preview + confirmation | met | `action-dialog.tsx:102-118` |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx:134-318` |
| 4 | Three-phase sequence and gap penalty are visible player concepts | unmet | No feedlot phase surface |
| 5 | Facility capacity and compliance character shown before purchase | partial | Housing capacity gauges (`animals-desk.tsx:544-554,655-690`); no compliance character |
| 6 | Grass-only ration warns about the grade cap before commitment | unmet | No ration warning |
| 7 | Withdrawal blocks slaughter and states the remaining days | partial | Clocks shown (`herd-plan.ts:279-327`); no slaughter block |
| 8 | Two pens can be compared and a second finishing cycle is possible | partial | Multiple housing gauges are listed (`animals-desk.tsx:655-690`); no comparison or second-cycle flow |
Notes: Capacity is visible; feedlot phases, rations and pen comparison are not.

## animals-05-sheep.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON/tool name | met | `animals-desk.tsx:513-788` + `animal-care-wizard.tsx:49-158` |
| 2 | Expensive/irreversible action has preview + confirmation | met | `action-dialog.tsx:102-118` |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx:134-318` |
| 4 | Toxic mineral choice has a hard warning before confirmation | unmet | No mineral choice or copper warning in the UI |
| 5 | Second shear in the same year refused with a clear reason | partial | Engine refuses/no-ops (`enh-sheep-shear.test.ts:105`); reason only via action tooltip (`animals-desk.tsx:638`) |
| 6 | Copper toxicity shows mortality, vet cost and withdrawal as multi-day consequences | partial | Engine copper rules tested (`tests/unit/engine/chunk-t6-copper.test.ts`); withdrawal clocks shown (`herd-plan.ts:279-327`); mortality/vet cost not surfaced |
| 7 | Flystrike risk rises with heat and full fleece, falls after shearing | unmet | No flystrike surface |
| 8 | Lamb, wool and cull-ewe sales show distinct grades and prices | partial | Generic sale lot grade/price (`market-depth.tsx`) and `cullQuote` (`herd-plan.ts:382-387`); no species-specific grades |
| 9 | Paddock rest visible and continuous grazing has a cost | unmet | No paddock rest surface |
Notes: Shearing is engine-correct; the copper/flystrike/paddock teaching surface is absent.

## animals-06-swine.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON/tool name | met | `animals-desk.tsx:513-788` + `animal-care-wizard.tsx:49-158` |
| 2 | Expensive/irreversible action has preview + confirmation | met | `action-dialog.tsx:102-118` |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx:134-318` |
| 4 | Four ration components shown as required; missing one unmissable | partial | Ration records are listed generically (`herd-plan.ts:374-379`, `animals-desk.tsx:411-414`); no required-component checklist |
| 5 | Sow age/BCS gate and 114-day gestation visible on sow rows | partial | Engine gate/gestation (`livestock-breeding.ts:46`); `reproTimeline` shows calving due (`herd-plan.ts:258-265`); no BCS or 114-day label |
| 6 | Standstill/trace-back lock shows radius and countdown and blocks sales | unmet | No standstill surface |
| 7 | Withdrawal blocks sales with days remaining | partial | Clocks shown (`herd-plan.ts:279-327`); no explicit blocked-Sale state |
| 8 | Pork and piglet sales show distinct grades and prices | partial | Generic sale lot grade/price (`market-depth.tsx`); no species-specific grades |
| 9 | A second farrow-to-finish cycle is possible | unmet | No cycle flow |
Notes: Ration and reproduction depth are engine-side; the swine-specific gates are not surfaced.

## animals-07-dairy-cow.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON/tool name | met | `animals-desk.tsx:513-788` + `animal-care-wizard.tsx:49-158` |
| 2 | Expensive/irreversible action has preview + confirmation | met | `action-dialog.tsx:102-118` |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx:134-318` |
| 4 | Tank gauge shows 3/4/9 °C thresholds and the dump consequence | partial | Engine constants `TANK_TEMP_TARGET_C/SAFE_MAX/FULL_DUMP_C` (`dairy-operations.ts:187-191`); no tank gauge in the UI |
| 5 | TMR shows all four components as required | unmet | No TMR surface |
| 6 | Mastitis and SCC visible and drive price before shipping | partial | `milk-test` action exists (`action-catalog.ts:511-516`) and mastitis is a care keyword (`animals-desk.tsx:36`); no SCC display or price link |
| 7 | All three withdrawal clocks shown separately | met | `withdrawalClocks` walks every withdrawal field (`herd-plan.ts:279-327`) and HerdPage renders each (`animals-desk.tsx:319-323,389-393`); test `herd-plan.test.ts:101-126` |
| 8 | Blocked shipment names WITHDRAWAL / TEMPERATURE / SCC in plain language | unmet | No shipment block surface |
| 9 | Dry-off at the right day is prompted with its consequence | unmet | No dry-off surface |
Notes: Withdrawal clocks are the one strong dairy surface; tank, TMR, SCC and dry-off are missing.

## animals-08-guardian-dog.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON/tool name | met | `animals-desk.tsx:513-788` + `animal-care-wizard.tsx:49-158` |
| 2 | Expensive/irreversible action has preview + confirmation | met | `action-dialog.tsx:102-118` |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx:134-318` |
| 4 | No UI path offers to sell a guardian dog or lists it as a product | unmet | Generic herd sales (`action-catalog.ts:250-258,595-603`) target any herd id; no guardian-dog species exclusion in `animals-desk.tsx` |
| 5 | Predation panel shows measured losses with dogs versus a labelled baseline | unmet | Engine tracks guardian walks (`livestock-tick.ts:1790`); no panel |
| 6 | An unwalked, sick or dead dog visibly weakens protection | partial | Engine walk logic (`livestock-tick.ts:1790`); no dog-specific display |
| 7 | The 4-dog limit is enforced with a clear message | partial | `WORKING_DOG_CAP = 4` (`livestock-constants.ts:16,64`); no clear UI message |
| 8 | Yard exposure in heat/cold is surfaced with an action | partial | `heatDanger`/`coldDanger` warnings (`season-plan.ts:193-198`); no mitigating action |
Notes: The dog is treated as a generic herd; no guardian-specific UI exists.

## animals-09-honey-bees.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON/tool name | met | `animals-desk.tsx:513-788` + `animal-care-wizard.tsx:49-158` |
| 2 | Expensive/irreversible action has preview + confirmation | met | `action-dialog.tsx:102-118` |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx:134-318` |
| 4 | Buying bees through the livestock shop is impossible and shows the apiary redirect | partial | Redirect text exists (`language.ts:29` USE_APIARY_TOOL); no verified shop guard |
| 5 | Mite treatment due date and withdrawal window visible and enforced | partial | Engine mite state (`bees.ts:281`); no mite surface |
| 6 | Winter stores versus the 15 kg target visible in autumn | partial | Engine winter-risk inputs (`bees.ts:356-365`); no stores display |
| 7 | Queenless colony shows population decline and the requeen action | partial | Engine `queenStatus`/`requeenUntilTick` (`bees.ts:273-274`); no UI |
| 8 | Hive moves show daylight versus planned-night stress before committing | unmet | No hive-move surface |
| 9 | Honey grade and multiplier shown with moisture/purity reason | partial | Sale lot grade/net (`market-depth.tsx:114-144`); no honey-specific multiplier or reason |
| 10 | Pollination contracts show crop yield effect and breach risk | partial | Apiary contracts listed with hives (`neighbours-desk.tsx:284-290,636-655`); no yield effect or breach risk |
Notes: Apiary depth lives in the engine and only contracts leak into the neighbours desk.

## animals-10-fish-pond.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON/tool name | met | `animals-desk.tsx:513-788` + `animal-care-wizard.tsx:49-158` |
| 2 | Expensive/irreversible action has preview + confirmation | met | `action-dialog.tsx:102-118` |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx:134-318` |
| 4 | Season window gates stocking, harvest and sale with a plain reason | partial | Aquaculture lifecycle tested (`crop-animal-expansion.test.ts:519-...`); `desks.ponds` is projected (`protocol.ts:932`) but no desk renders it |
| 5 | Water requirement visible daily and a shortfall affects the pond | partial | Pond oxygen/water logic (`animal-enterprises.ts:502-590`) and `water-desk.tsx` exist; no pond-specific daily requirement |
| 6 | Harvest requires an active work order and the UI explains how to book one | partial | Work orders exist in `TurnContext` (`protocol.ts:972-999`); no pond UI |
| 7 | Grade and multiplier come from pond health at harvest, not player choice | partial | Engine derives pond health (`animal-enterprises.ts:502-590`); no harvest UI |
| 8 | Low-grade or unsellable fish have an explained path and no cash mint | partial | Engine handles pond output; no explained path in the UI |
| 9 | Mortality visible before harvest and a second pond cycle is possible | partial | Engine grows/stresses ponds (`crop-animal-expansion.test.ts:519-555`); no pond display |
Notes: The pond is engine-only; `desks.ponds` is projected but unrendered.

## Summary

- 28 reports verified; 0 supported, 28 in-progress.
- Criteria totals: 76 met, 94 partial, 50 unmet.
- Most common missing surfaces: crop-specific decision panels (planting window/insurance, harvest moisture-shrink-drying, nitrogen/protein), animal-specific health/lifecycle panels (tank/TMR/SCC, mite/queen, bedding/standstill/flystrike), and season/year review plus multi-year field history.

## Progress (2026-12-13)

- **Ledger:** no `LEDGER.json` entry for this path (walkthroughs are not in the ledger).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-06-crops-pests-and-perennials.md`, `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-05-livestock-and-wildlife.md`): crop-protection drawer; handling profile; planting preview; rotation timeline; complete herd projection; species module registry; pond/wildlife/beneficial cards; shop species cards; herd standstill/withdrawal.
- **Still open:**
  - all 28 sub-reports remain open (28 in-progress); the walkthrough's own tables count 79 met, 92 partial and 49 unmet criteria.
  - 28 reports verified; 0 supported, 28 in-progress.
  - Criteria totals: 76 met, 94 partial, 50 unmet.
  - Most common missing surfaces: crop-specific decision panels (planting window/insurance, harvest moisture-shrink-drying, nitrogen/protein), animal-specific health/lifecycle panels (tank/TMR/SCC, mite/queen, bedding/standstill/flystrike), and season/year review plus multi-year field history.
  - Engine year-boundary behavior exists, but the UI has no year recap or vernalization meter.
  - Harvest/price behavior is correct; the drought-hedge teaching surface is absent.
  - Weight-based pricing is in the data; pollination economics are not surfaced.
  - Absence of the legume credit is correct behavior, but it is not explained.
  - Malting economics are in the engine; the protein/DON teaching surface is missing.
  - Machine gating is solid; curing, blight and cellar guidance are not surfaced.
  - ...and 22 more per-report Notes lines in the walkthrough above.
- **Verification:** spot-checked in source: `field-stand-card.tsx` exists and `crop-plan.ts:64-68` carries the field-card chip logic; `PondCard` is in `animals-desk.tsx`.
