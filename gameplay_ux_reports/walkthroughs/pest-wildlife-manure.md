# Pest, wildlife, beneficial and manure reports - verification walkthrough

> Verification of the 27 `gameplay_ux_reports/plan-prompt/{pest,weed,wildlife,beneficial,manure}-*.md` acceptance criteria against the current Guided Farm UI, server projection and engine tests. Evidence is cited by file and, where possible, symbol. `met` needs concrete evidence; `partial` names what exists and what is missing; `unmet` means nothing exists. A report is `supported` only when every criterion is `met`.

Shared surfaces referenced below: `src/_astro/src/components/game/pest-desk.tsx` (PestDesk, ThresholdMeter, ResistanceSegments, StageWindowStrip), `src/_astro/src/components/game/pest-triage-wizard.tsx` (PestTriageWizard), `src/_astro/src/components/game/manure-desk.tsx` (ManureDesk, gaugeFor), `src/_astro/src/components/game/manure-spread-wizard.tsx` (ManureSpreadWizard), `src/_astro/src/game/pest-plan.ts` (thresholdStatus, resistanceRisk, beneficialRelease, wildlifeControls, plantBackWindow), `src/_astro/src/game/manure-plan.ts` (storageGauges, mmpStatus, compostStatus, nutrientPreview, setbackChecks, spreadWindow, manurePlan), `src/_astro/src/game/action-catalog.ts`, `src/_astro/src/components/game/action-dialog.tsx` (ActionDialog Details -> Review -> "Do it"), `src/_astro/src/components/play/preview-results.tsx` (PreviewResults), `src/_astro/src/components/game/journal-panel.tsx` (JournalPanel), `src/_astro/src/components/play/inbox-card.tsx` (InboxCard), `src/_astro/src/components/play/evidence-lists.tsx` (DeadlineList), `src/_astro/src/components/play/weather-card.tsx` (WeatherCard), `src/_astro/src/components/game/market-depth.tsx` (InspectionPanel, BuyerBoard), `src/_astro/src/game/lot-quality.ts` (lotQuality), `src/_elysia/app/src/protocol.ts` (TurnContext, DeskViews), `src/farmbench/tools/registry/field-work.ts` (PLANT_BACK_RESIDUE refusal), `src/farmbench/tools/registry/field-work-resistance.ts` (sprayResistanceDecision), `src/farmbench/engine/wildlife.ts`, `src/farmbench/engine/pests.ts`, `src/farmbench/engine/agronomy.ts`, frontend tests under `src/_astro/tests/`, engine tests under `tests/`.

## pest-01-corn-rootworm.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or a tool name | met | `pest-desk.tsx#PestDesk` quick actions carry human labels (`spray`, `scout` from `action-catalog.ts`); `#ThresholdMeter`; `pest-triage-wizard.tsx#PestTriageWizard` ends in "Open treatment form" |
| 2 | Expensive/irreversible action has preview and confirmation | met | `action-dialog.tsx#ActionDialog` Details -> Review -> "Do it"; dry-run preview rendered by `preview-results.tsx#PreviewResults` |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel` turn receipt; `inbox-card.tsx#InboxCard`; scouting records in `pest-desk.tsx#PestDesk` |
| 4 | Scout corn, read pressure vs threshold, choose treatment without raw payload | partial | `pest-desk.tsx#ThresholdMeter` + `pest-plan.ts#thresholdStatus` (tested in `src/_astro/tests/pest-plan.test.ts`); the triage auto-picks the first available action (`bestAction`) instead of letting the student choose among treatments; the new crop-pest-profile card now lists rootworm with its action threshold and max yield loss (`pest-desk.tsx#Crop pest profiles`) |
| 5 | Preview shows $26 x acres, window, PHI and resistance risk | partial | `pest-desk.tsx#StageWindowStrip` shows window/PHI facts and `#ResistanceSegments` shows modes; no cost x acres or pest-specific efficacy in the `ActionDialog` preview (generic scalar `details` only) |
| 6 | Degree-day forecast visibly advisory, never money | met | `pest-desk.tsx:329-346` degree-day panel tagged "Advisory forecast - not a loss estimate", no currency |
| 7 | Beneficial release visibly suppresses same pressure, no resistance | partial | Release cards in `pest-desk.tsx:355-404` from `pest-plan.ts#beneficialRelease`; suppression is engine-side (`tests/unit/biofixes-beneficials.test.ts:212`) but no before/after suppression or resistance-safe statement is shown |
| 8 | Repeated same-mode sprays raise a visible resistance penalty | partial | `pest-desk.tsx#ResistanceSegments` + `pest-plan.ts#resistanceRisk` warn from two distinct modes; same-mode repetition is not counted and no resistance level/penalty is displayed |
| 9 | Untreated outbreak lowers grade/bushels and sale price at every outlet | partial | Engine: `pests.ts` pressure quality factor, `tests/unit/final-pest-economy.test.ts:104` (harvested lot carries pest economics); UI: `market-depth.tsx#InspectionPanel`/`lot-quality.ts#lotQuality` show grade discount and net quote, but no pest attribution and no per-outlet proof |
| 10 | Rejection specific, non-destructive, suggests next action | partial | Engine refusals return no mutated state and carry `enablingTool` in several gates; UI `ErrorState` shows code/message only, with no next-action suggestion |
| 11 | AI cockpit explains why treatment paid | unmet | `AIScreen.tsx`/`RunDetail.tsx` are job logs and generic replay; no pest decision trace |
Notes: Desk and triage are real; pest-specific economics, same-mode resistance, attribution and AI explanation are missing.

## pest-02-soybean-aphid.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or a tool name | met | `pest-desk.tsx#PestDesk` labelled quick actions + `#ThresholdMeter`; `pest-triage-wizard.tsx#PestTriageWizard` treatment form hand-off |
| 2 | Expensive/irreversible action has preview and confirmation | met | `action-dialog.tsx#ActionDialog` Review + confirm with dry-run `preview-results.tsx#PreviewResults` |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`; `inbox-card.tsx#InboxCard`; `pest-desk.tsx#PestDesk` records |
| 4 | Diagnose aphid outbreak, choose spray vs beneficials without raw payload | partial | `pest-triage-wizard.tsx:278-282` renders Spray/Beneficial/Wait rows, but Beneficial only echoes existing releases and the confirm opens the first available action (`bestAction`), not the chosen row |
| 5 | Threshold decision shows $22/acre, 80% efficacy, 20% max loss, trade-off | partial | `pest-triage-wizard.tsx:139-156` shows cost/acre, efficacy and max loss only when the selected record carries those fields; no aphid profile values and no trade-off explanation |
| 6 | Beneficials suppress pressure and spray preview shows beneficial harm | partial | Engine suppression tested (`tests/unit/biofixes-beneficials.test.ts:212`); release cards exist; no beneficial-harm line in the spray preview - `pest-triage-wizard.tsx:185-201` only warns about bloom pollinators |
| 7 | Degree-day band labelled advisory, never cash | met | `pest-desk.tsx:329-346` advisory-tagged degree-day panel, no currency |
| 8 | Resistance rises after same-mode sprays, visible before next spray | partial | `pest-desk.tsx#ResistanceSegments` shows distinct-mode count; no same-mode level, streak or post-spray rise |
| 9 | Loss reaches lot grade/yield and every sale outlet | partial | Engine settlement (`tests/unit/final-pest-economy.test.ts:104`); sale inspection shows grade discount/net quote (`market-depth.tsx#InspectionPanel`); no pest attribution or outlet-wide evidence |
| 10 | Each rejection specific and recoverable | partial | Engine carries specific codes/`enablingTool`; UI shows the raw code/message with no recovery action |
| 11 | AI cockpit explains beneficial vs spray | unmet | No pest decision trace in `AIScreen.tsx`/`RunDetail.tsx` |
Notes: Threshold and treatment form exist; the central beneficial-vs-spray trade-off and harm warning are not surfaced.

## pest-03-gray-leaf-spot.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or a tool name | partial | Scout/spray are labelled actions and records render in `pest-desk.tsx#PestDesk`, but the weather-driven risk decision has no surface |
| 2 | Expensive/irreversible action has preview and confirmation | met | `action-dialog.tsx#ActionDialog` Review + confirm; dry-run preview |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`; `inbox-card.tsx#InboxCard`; pest records |
| 4 | See why weather raises risk, decide without raw payload | partial | `weather-card.tsx#WeatherCard` shows humidity and the 7-day outlook; `pest-desk.tsx#ThresholdMeter` reads pressure if reported; no wetness-hours or canopy-risk sentence |
| 5 | Preview shows $30/acre, window, PHI, resistance | partial | `#StageWindowStrip`/`#ResistanceSegments` cover window, PHI and modes when records report them; no cost or efficacy in the spray preview |
| 6 | Spray outside the window has an honest visible outcome | partial | Engine window/PHI refusals surface as tool messages in the journal; no post-spray missed-window badge or partial-protection card |
| 7 | Advisory band never shown as money | met | `pest-desk.tsx:329-346` advisory-tagged degree-day panel, no currency |
| 8 | Infection reaches lot grade/yield and every sale outlet | partial | Engine grade path (`pests.ts`), sale inspection (`market-depth.tsx#InspectionPanel`); no disease attribution or outlet-wide proof |
| 9 | Resistance visible before next same-mode spray | partial | `#ResistanceSegments` warns from two distinct modes; no same-mode level shown pre-spray |
| 10 | Rejections specific and recoverable | partial | Engine codes/messages in journal; no recovery action in the UI |
| 11 | AI cockpit shows wetness, pressure and decision | unmet | No disease decision trace in `AIScreen.tsx`/`RunDetail.tsx` |
Notes: Weather and pressure data are shown separately; no wetness-driven risk card, window honesty or attribution.

## pest-04-white-mould.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or a tool name | partial | Scout/spray and `pest-desk.tsx#PestDesk` records exist; the 55%-efficacy expectation has no surface |
| 2 | Expensive/irreversible action has preview and confirmation | met | `action-dialog.tsx#ActionDialog` Review + confirm |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`; `inbox-card.tsx#InboxCard`; pest records |
| 4 | Student understands a $28/acre spray is only 55% effective | partial | `pest-triage-wizard.tsx:146-156` echoes an efficacy field when a record carries one; no efficacy honesty panel or 55% copy anywhere |
| 5 | Cool wet canopy visibly raises risk | partial | `weather-card.tsx#WeatherCard` humidity/outlook only; no canopy density or risk sentence |
| 6 | Preview shows cost, window, PHI, resistance | partial | Window/PHI/resistance facts can render in `#StageWindowStrip`/`#ResistanceSegments`; no cost in the preview |
| 7 | Harvest-time disease visible, reaches grade and sale | partial | Engine harvest-time sclerotinia path settles grade; `market-depth.tsx` shows grade at sale; no harvest inspection card (`inspectionRecommended` is only a badge) |
| 8 | Advisory band never money | met | `pest-desk.tsx:329-346` advisory panel, no currency |
| 9 | Resistance visible | partial | `#ResistanceSegments` shows distinct modes only |
| 10 | Rejections specific and recoverable | partial | Engine codes in journal; no recovery action |
| 11 | AI cockpit attributes loss to white mould at harvest | unmet | No harvest-time attribution in `AIScreen.tsx`/`RunDetail.tsx` |
Notes: Generic scout/spray records exist; efficacy honesty, canopy risk and harvest inspection do not.

## pest-05-fusarium-head-blight.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or a tool name | partial | Scout/spray actions and records exist; flowering timing has no surface |
| 2 | Expensive/irreversible action has preview and confirmation | met | `action-dialog.tsx#ActionDialog` Review + confirm |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`; `inbox-card.tsx#InboxCard`; pest records |
| 4 | Time a spray to flowering and understand why timing matters | partial | Stage appears on the tile/summary and in `#StageWindowStrip`; `weather-card.tsx` shows the forecast; no flowering-window strip or forecast overlay |
| 5 | Preview shows $24/acre, PHI, window, resistance | partial | PHI/window/resistance can render from record fields; no cost or efficacy in the preview |
| 6 | Late or missed spray has an honest visible consequence | partial | Engine refusal text lands in the journal; no late-spray badge or protection estimate |
| 7 | Head blight changes grain grade and mycotoxin risk, not just a note | partial | Engine grade settlement exists (`pests.ts`); `market-depth.tsx` shows grade; no mycotoxin index or risk card |
| 8 | Buyer rules consistent at every outlet and explained plainly | partial | `market-depth.tsx#BuyerBoard` compares buyer standing and quotes; no acceptance rules explained; `tests/sale-lineage.test.ts` covers provenance at outlets, not head-blight rules |
| 9 | Advisory band never money | met | `pest-desk.tsx:329-346` advisory panel, no currency |
| 10 | Resistance visible | partial | `#ResistanceSegments` distinct-mode count only |
| 11 | AI cockpit replays the flowering decision | unmet | No flowering decision trace in `AIScreen.tsx`/`RunDetail.tsx` |
Notes: Timing, mycotoxin and buyer-rule surfaces are absent; the spray/records loop is generic.

## pest-06-potato-late-blight.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or a tool name | partial | Scout/spray/records exist in `pest-desk.tsx`; no active-problem card or precedence explanation |
| 2 | Expensive/irreversible action has preview and confirmation | met | `action-dialog.tsx#ActionDialog` Review + confirm |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`; `inbox-card.tsx#InboxCard`; pest records |
| 4 | One clear active potato problem, no double-count confusion | partial | Records are listed by kind in `pest-desk.tsx`; engine first-match exists (`pestProfileForCrop`) but no active-problem card or plain-language resolution is shown |
| 5 | Late blight never hidden behind a provisional disease | partial | `tests/unit/final-pest-economy.test.ts:61` keeps provisional potato diseases out of settlement; the UI lists every record with no active/provisional hierarchy |
| 6 | Preview shows $42/acre, window, PHI, buffer, resistance | partial | Window/PHI/resistance facts can render; no cost, buffer gate or pass/fail list in the preview |
| 7 | Mistimed spray has an honest outcome | partial | Engine window/PHI refusals appear as journal text; no missed-window badge or response card |
| 8 | 50% maximum loss visible as a stake, not a guarantee | partial | `pest-triage-wizard.tsx:150-156` echoes a max-loss field when reported; no stake framing or guarantee distinction |
| 9 | Loss reaches grade/yield and every outlet | partial | Engine settlement and `market-depth.tsx` grade display; no attribution or per-outlet proof |
| 10 | Advisory band never money | met | `pest-desk.tsx:329-346` advisory panel, no currency |
| 11 | AI cockpit explains first-match resolution | unmet | No first-match trace in `AIScreen.tsx`/`RunDetail.tsx` |
Notes: Late blight is reachable as a generic pest record; the single-problem and provisional-precedence story is not built.

## pest-07-potato-provisional-diseases.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or a tool name | partial | Scouting is a labelled action with inbox results; there is no provisional-disease entry to complete the task on |
| 2 | Expensive/irreversible action has preview and confirmation (nothing chargeable, UI says so) | partial | `action-dialog.tsx#ActionDialog` preview/confirm exists; no UI states that provisional diseases are non-chargeable |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`; `inbox-card.tsx#InboxCard`; scout records in `pest-desk.tsx#PestDesk` |
| 4 | PVY and blackleg as two distinct entries with distinct profiles | partial | The crop-pest-profile card renders each profile as its own entry with threshold and loss figures from `desks.pest` (`protocol.ts#FieldPestView`); records are still grouped by kind with no per-profile detail page |
| 5 | Each clearly marked provisional wherever it appears | partial | `FieldPestView.provisional` is projected from the engine profile and the card labels it "provisional" (`pest-desk.tsx`); provisional is not yet shown on the record lists or settlement surfaces |
| 6 | Late blight is the active potato problem, never shadowed | partial | Engine first-match is real; the UI shows all records without hierarchy, so late blight is not presented as active |
| 7 | No phantom loss, charge or resistance for provisional disease | met | `tests/unit/final-pest-economy.test.ts:61` - provisional potato diseases stay out of settlement but remain scoutable |
| 8 | UI explains documented vs simulated risk | unmet | No copy or component explains the difference |
| 9 | Future promotion announced and explained | unmet | No promotion/changelog surface |
| 10 | Rejections and no-ops specific and non-destructive | partial | Engine refusals are specific and non-mutating; no provisional no-op or feedback surface in the UI |
Notes: The engine is honest (provisional stays out of settlement); the player-facing provisional story is entirely absent.

## pest-08-waterhemp.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or a tool name | partial | Scout/spray and mechanical work-order actions are labelled; the weed ladder and seedbank have no surface |
| 2 | Expensive/irreversible action has preview and confirmation | met | `action-dialog.tsx#ActionDialog` Review + confirm |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`; `inbox-card.tsx#InboxCard`; records |
| 4 | Scout waterhemp, pick a tool, understand cost without raw payload | partial | `pest-desk.tsx#PestDesk` scout quick action; cost is only in the tool result text (`inbox-card.tsx`), no ladder table |
| 5 | Ladder shows 85% efficacy, resistance effect, plant-back restriction | partial | `pest-plan.ts#plantBackWindow` -> `#StageWindowStrip` shows one plant-back day; `#ResistanceSegments` shows modes; no efficacy/cost ladder (`weedLadder` payload is not projected) |
| 6 | Resistance visibly rises with repeated same-mode use and reduces control | partial | `#ResistanceSegments` counts distinct modes; engine increments resistance for under-dose/tank mixes (`tests/unit/biofixes-weeds.test.ts:84`); no control-reduction display |
| 7 | Seedbank trend responds to control choices | unmet | Seedbank is stripped by `redactSeeds` (`observation.ts`), no projection or chart exists |
| 8 | Plant-back refused with a specific, recoverable message | partial | `field-work.ts:350` returns `PLANT_BACK_RESIDUE` with `requiredDays`, `elapsedDays`, `enablingTool`; journal text only, no crop table or alternative list |
| 9 | Yield loss up to 30% reaches the harvested lot and sale | partial | Engine weed competition and grade settlement; `market-depth.tsx` shows lot quality; no weed attribution |
| 10 | Advisory band never money | met | `pest-desk.tsx:329-346` advisory degree-day panel; no currency for the weed band |
| 11 | AI cockpit explains tool choice and resistance bet | unmet | No weed decision trace in `AIScreen.tsx`/`RunDetail.tsx` |
Notes: Generic weed scouting/control works; ladder, seedbank, resistance history and plant-back dialog are missing.

## pest-09-dry-bean-sclerotinia.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or a tool name | partial | Scout/spray and records exist; efficacy expectation has no surface |
| 2 | Expensive/irreversible action has preview and confirmation | met | `action-dialog.tsx#ActionDialog` Review + confirm |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`; `inbox-card.tsx#InboxCard`; pest records |
| 4 | Understands 60% efficacy and 25% maximum loss | partial | `pest-triage-wizard.tsx:146-156` echoes efficacy/max-loss fields when reported; no honesty panel or 60/25 framing |
| 5 | Damp canopy visibly raises risk on both host crops | partial | `weather-card.tsx#WeatherCard` humidity/outlook; no canopy density or host-specific risk card |
| 6 | Preview shows cost, window, PHI, resistance | partial | Window/PHI/resistance facts can render; no cost in the preview |
| 7 | Harvest-time disease reaches grade and sale | partial | Engine completion-time sclerotinia path settles grade; `market-depth.tsx` shows grade; no inspection card |
| 8 | Advisory band never money | met | `pest-desk.tsx:329-346` advisory panel, no currency |
| 9 | Resistance visible | partial | `#ResistanceSegments` distinct-mode count only |
| 10 | Rejections specific and recoverable | partial | Engine codes/messages; no recovery action in UI |
| 11 | AI cockpit attributes completion-time loss correctly | unmet | No completion-time attribution in `AIScreen.tsx`/`RunDetail.tsx` |
Notes: Same generic pest desk as white mould; efficacy honesty and harvest inspection are absent.

## weed-01-weed-seedbank.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or a tool name | partial | Scout and mechanical/spray actions are labelled, but the seedbank half of the task has no surface |
| 2 | Expensive/irreversible action has preview and confirmation | met | `action-dialog.tsx#ActionDialog` Review + confirm |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`; `inbox-card.tsx#InboxCard`; records |
| 4 | Scout and reduce the seedbank without raw payload | partial | `pest-desk.tsx#PestDesk` scout quick action and control actions; no seedbank meter, ladder or pass preview |
| 5 | Seedbank, escapes and cover state visible on the field card | unmet | No seedbank projection (redacted by `redactSeeds`); `selected-entity.tsx` summary is crop/stage/acres; no cover chip |
| 6 | Each ladder tool shows cost, hours and fit | unmet | No ladder table; costs only in tool result text |
| 7 | Forecast clearly advice, never settled | unmet | No multi-season forecast exists |
| 8 | Pass shows cost and expected change before confirmation | partial | `action-dialog.tsx` dry-run preview is generic (`preview-results.tsx`), no seedbank before -> after |
| 9 | Escapes raising the seedbank are reported, not hidden | unmet | No Night seedbank report or field chip; only generic alerts |
| 10 | Cross-season carryover visible at the start of the next season | unmet | Seedbank persists in state but is never shown |
| 11 | Rejected tool explains why and offers a valid alternative | partial | Engine refusal message + `enablingTool` in journal; no alternative tool list in the UI |
Notes: The seedbank is deliberately hidden and the ladder/forecast are entirely missing.

## weed-02-herbicide-carryover.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or a tool name | partial | Planting is a Guided action and one plant-back day can appear, but residue has no real surface |
| 2 | Expensive/irreversible action has preview and confirmation | met | `action-dialog.tsx#ActionDialog` Review + confirm |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`; `inbox-card.tsx#InboxCard`; records |
| 4 | See residue and earliest safe planting date without raw payload | partial | `pest-plan.ts#plantBackWindow` -> `pest-desk.tsx#StageWindowStrip` shows "Plant-back {field} day {safeDay}"; no residue chip, meter or band |
| 5 | Planting dialog shows the plant-back check and crop status before confirm | partial | `action-dialog.tsx` Review dry-run shows server details; no plant-back row or crop-status table in the planting dialog |
| 6 | Restricted planting refused with required days and an alternative | partial | `field-work.ts:350` refuses with `requiredDays`/`elapsedDays`/`enablingTool`; no alternative crop list and only journal text |
| 7 | Safe planting succeeds and is receipted | partial | `field-work.ts` planting path works and the turn is receipted in `journal-panel.tsx`; no plant-back receipt showing the residue value |
| 8 | Residue decays visibly over days and clears the chip | unmet | No residue chip or countdown in the UI |
| 9 | Spray that caused the residue is traceable in history | partial | Work orders are in `context.workOrders` and Records; no residue-linked spray history |
| 10 | Refusal appears in the journal and changes nothing | met | `field-work.ts:350` refusal is recorded as a tool envelope in the journal and returns without mutating state |
Notes: The engine gate and one plant-back token exist; the residue meter, crop table and countdown do not.

## weed-03-weed-resistance.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or a tool name | partial | Weed control actions are labelled and `pest-desk.tsx#ResistanceSegments` shows modes; no resistance change loop |
| 2 | Expensive/irreversible action has preview and confirmation | met | `action-dialog.tsx#ActionDialog` Review + confirm |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`; `inbox-card.tsx#InboxCard`; records |
| 4 | Control weeds and see resistance change without raw payload | partial | Resistance modes render in the desk; no level, band or post-spray delta |
| 5 | Each ladder tool shows cost, hours and resistance effect before use | unmet | No ladder table in the UI |
| 6 | Same-mode streak warned before the spray | partial | Engine gate at 0.9 (`field-work-resistance.ts:33`); `#ResistanceSegments` warns from two distinct modes; no pre-spray streak warning |
| 7 | Under-dosing and tank-mix conflicts warned with a fix | unmet | Engine increments resistance (`tests/unit/biofixes-weeds.test.ts:84`); no UI warning or fix |
| 8 | Mode at the limit locked out with an alternative shown | partial | Engine returns `RESISTANCE_LIMIT` with `enablingTools` (`field-work-resistance.ts:260-273`); no lock banner or alternative mode in the UI |
| 9 | Resistance persists visibly into the next season | partial | Engine seeds resistance from prior-season sprays (`tests/unit/biofixes-weeds.test.ts:112`); no season view in the UI |
| 10 | Projection labelled as advisory | unmet | No resistance projection exists |
| 11 | Rejected spray changes nothing | met | `field-work-resistance.ts#sprayResistanceDecision` refuses before booking; the refusal returns no mutated state |
Notes: Resistance is engine-real and barely visible; warnings, ladder, lock banner and history are missing.

## wildlife-01-deer.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or a tool name | partial | Wildlife records render in `pest-desk.tsx#PestDesk`; `scout_wildlife`/`install_wildlife_control` appear as specialist quick actions; no species card or season |
| 2 | Expensive/irreversible action has preview and confirmation | met | `action-dialog.tsx#ActionDialog` Review + confirm |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`; `inbox-card.tsx#InboxCard`; wildlife records in the pest desk |
| 4 | Scout, read threshold, install control without raw payload | partial | `pest-desk.tsx#ThresholdMeter` + wildlife quick actions; threshold only renders when the record reports pressure/threshold; no deer card |
| 5 | Deer pressure and season visible | partial | Pressure can render through the generic record fields/ThresholdMeter; season (`peakDay`/`spreadDays`) is never rendered |
| 6 | Damage shown as a crop effect, not only a note | partial | `pest-plan.ts#wildlifeControls` reads `damageCents`/`damageShare` and `pest-desk.tsx:436-445` renders them; no field or harvest card |
| 7 | Controls show cost, efficacy, duration and habituation before purchase | partial | `pest-desk.tsx` wildlife rows show efficacy, days left and a "habituated" badge; cost is not shown |
| 8 | Below-threshold purchases discouraged and require explicit override | unmet | Engine rejects `BELOW_ECONOMIC_THRESHOLD` (`tests/unit/biofixes-wildlife.test.ts:169`); no UI verdict or override checkbox |
| 9 | Four-control cap enforced with a clear reason | partial | Cap "3 of 4" badge from `wildlifeControls`; engine refuses `RECORD_CAP_EXCEEDED` (`wildlife.ts#installWildlifeControl:662-664`); no explanation or next step in the UI |
| 10 | Stale observations labelled and cannot be silently used | partial | Engine marks stale after 30 days (`wildlife.ts:142-148`); status text only, no age chip or form enforcement |
Notes: Wildlife tooling is reachable and the control list shows lifecycle basics; season, threshold verdict, damage card and stale handling are missing.

## wildlife-02-goose.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or a tool name | partial | Wildlife records and quick actions in `pest-desk.tsx#PestDesk`; no goose card or season summary |
| 2 | Expensive/irreversible action has preview and confirmation | met | `action-dialog.tsx#ActionDialog` Review + confirm |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`; `inbox-card.tsx#InboxCard`; records |
| 4 | Scout and decide on a control without raw payload | partial | Scout/install quick actions + `#ThresholdMeter`; no flock badge or season context |
| 5 | Goose season and pressure visible before the window | partial | Pressure may render from record fields; the season window/peak is not rendered anywhere |
| 6 | Damage is a crop effect, not only a note | partial | Damage cents/share rows in the wildlife card; no field/harvest effect card |
| 7 | Controls show cost, efficacy, duration and habituation | partial | Efficacy, days left and habituated badge; cost absent |
| 8 | Below-threshold purchases discouraged | unmet | Engine refusal only; no UI verdict |
| 9 | Cap and stale-observation rules enforced with reasons | partial | Cap badge + engine refusals; no reason surface or stale label |
Notes: Same shared wildlife card as deer; flock-season and threshold teaching are absent.

## wildlife-03-crow.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or a tool name | partial | Wildlife records/quick actions in `pest-desk.tsx#PestDesk`; no crow card or stand-protection flow |
| 2 | Expensive/irreversible action has preview and confirmation | met | `action-dialog.tsx#ActionDialog` Review + confirm |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`; `inbox-card.tsx#InboxCard`; records |
| 4 | Scout and protect a stand without raw payload | partial | Scout/install quick actions; the sunflower bird-exposure alert exists (`observe-alerts.ts`), but no stand count or banner |
| 5 | Vulnerable crop stage and crow season visible | partial | Field stage appears on tiles/summary; crow season window/peak is not rendered |
| 6 | Peak/active-window mismatch shown, not hidden | unmet | Profile fields exist (`wildlife.ts`) but no season wheel or mismatch note |
| 7 | Damage is a stand or lot effect, not only a note | partial | Wildlife damage cents/share can render; no stand count or lot link |
| 8 | Controls show cost, efficacy, duration and habituation | partial | Efficacy, days left, habituated badge; cost absent |
| 9 | Cap and stale observations enforced with reasons | partial | Cap badge + engine refusals; no reason or stale enforcement in the form |
Notes: The engine models a crow window mismatch; the UI never shows season, stand loss or reasons.

## wildlife-04-vole.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or a tool name | partial | Wildlife records/quick actions in `pest-desk.tsx#PestDesk`; no vole card or storage surface |
| 2 | Expensive/irreversible action has preview and confirmation | met | `action-dialog.tsx#ActionDialog` Review + confirm |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`; `inbox-card.tsx#InboxCard`; records |
| 4 | Scout and act on voles without raw payload | partial | Scout/install quick actions; no habitat note or storage scouting |
| 5 | Year-round season and early peak visible | partial | Pressure may render from record fields; the year-round band and day-30 peak are not rendered |
| 6 | Damage applies to the crop or storage, not just a note | partial | Wildlife damage cents/share rows; no storage-line or field effect card |
| 7 | Controls show cost, efficacy, duration and habituation | partial | Efficacy, days left, habituated badge; cost absent |
| 8 | Cap and stale observations enforced | partial | Cap badge + engine refusals; stale only as status text |
| 9 | A refusal changes nothing | met | `wildlife.ts#installWildlifeControl` returns `{ ok: false, code }` without a state, so no charge or mutation |
Notes: Shared wildlife card only; the year-round/storage story is absent.

## wildlife-05-rabbit.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or a tool name | partial | Wildlife records/quick actions; no rabbit card or browse note |
| 2 | Expensive/irreversible action has preview and confirmation | met | `action-dialog.tsx#ActionDialog` Review + confirm |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`; `inbox-card.tsx#InboxCard`; records |
| 4 | Scout and control rabbits without raw payload | partial | Scout/install quick actions; no browse/edge framing |
| 5 | Spring season and peak visible | partial | Pressure may render; the spring window and day-60 peak are not rendered |
| 6 | Damage is a crop or lot effect, not only a note | partial | Damage cents/share rows; no lot or harvest effect card |
| 7 | Controls show cost, efficacy, duration and habituation | partial | Efficacy, days left, habituated badge; cost absent |
| 8 | Cap and stale observations enforced | partial | Cap badge + engine refusals; stale only as status text |
| 9 | A refusal changes nothing | met | `wildlife.ts#installWildlifeControl` refusals return no state |
Notes: Same shared wildlife card; the spring window, edge habitat and damage framing are missing.

## beneficial-01-lady-beetle.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or a tool name | partial | `release_beneficials` is a specialist quick action with a labelled form (`action-dialog.tsx`); the species control is a raw `beneficialId` select and no picker explains it |
| 2 | Expensive/irreversible action has preview and confirmation | met | `action-dialog.tsx#ActionDialog` Review + confirm |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`; `inbox-card.tsx#InboxCard`; release cards in `pest-desk.tsx:355-404` |
| 4 | Release preview states per-acre price, acres and total before confirmation | partial | `pest-plan.ts#beneficialRelease` + `pest-desk.tsx:388-398` compute/display per-acre x acres = total for existing releases and `pest-triage-wizard.tsx:161-174` repeats it; the new-release form has no computed total |
| 5 | Active releases show target pest, days remaining and suppression band | partial | Release card shows targets, duration/expiry, status and a provisional band when reported; suppression band is not a guaranteed field and days remaining is only a duration echo |
| 6 | Six-release cap and same-day duplicate explained, non-destructive, recoverable | partial | Engine cap/duplicate tested with no charge (`tests/unit/biofixes-beneficials.test.ts:81,360-366`); no cap meter or explanation in the UI, refusal is a code |
| 7 | Expired releases remain inspectable in history | partial | Release records remain in the pest desk list if the server keeps them; no history table or expiry grouping |
| 8 | Harvest result traceable back to the release in the journal | unmet | Journal stores flat turn entries; no release-to-harvest link |
Notes: Release records and totals are visible; the planner, cap meter, suppression lifecycle and harvest link are missing.

## beneficial-02-lacewing.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or a tool name | partial | Specialist release form via `action-dialog.tsx`; raw `beneficialId` select, no two-target picker |
| 2 | Expensive/irreversible action has preview and confirmation | met | `action-dialog.tsx#ActionDialog` Review + confirm |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`; `inbox-card.tsx#InboxCard`; release cards |
| 4 | Identify which two pests lacewing covers and whether both are present | partial | `pest-plan.ts#beneficialRelease` lists targets from a release record; no coverage matrix or field-presence check |
| 5 | Total cost shown before confirmation with the per-acre basis | partial | Existing release cards show per-acre x acres = total; the release form preview does not compute it |
| 6 | Active releases list both targets, days remaining and suppression | partial | Targets + duration/expiry render; suppression only if the record reports a band |
| 7 | Cap and duplicate rules explained and non-destructive | partial | Engine tests prove no charge (`biofixes-beneficials.test.ts:81,360-366`); UI has no cap meter or explanation |
| 8 | Spray comparison covers cost, duration and target breadth | partial | `pest-triage-wizard.tsx:278-282` lists Spray/Beneficial/Wait values, but there is no duration or target-breadth comparison |
| 9 | Post-release scouting linked to the release in the journal | unmet | Flat journal turns, no link |
Notes: One-target release plumbing exists; multi-target coverage and comparison do not.

## beneficial-03-parasitic-wasp.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or a tool name | partial | Specialist release form; raw species select, no eligibility guidance |
| 2 | Expensive/irreversible action has preview and confirmation | met | `action-dialog.tsx#ActionDialog` Review + confirm |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`; `inbox-card.tsx#InboxCard`; release cards |
| 4 | Tell the wasp targets only corn rootworm, lasts 25 days, costs 2,600/acre | partial | Targets/duration/price render only if a release record carries them (`pest-plan.ts#beneficialRelease`); no species catalog in the UI |
| 5 | Fields without rootworm refused with a clear reason and next action | partial | Engine gate tested (`biofixes-beneficials.test.ts:156-189` `INCOMPATIBLE_BENEFICIAL`); UI shows the code/message only, no field eligibility list |
| 6 | Total cost and expiry date shown before confirmation | partial | Existing release card shows expiry and total; the form preview is generic |
| 7 | Comparison with lacewing teaches the specialist trade-off | unmet | No comparison strip exists |
| 8 | Cap, duplicate and expiry paths non-destructive and recoverable | partial | Engine tests prove no charge; UI has no cap meter, expiry reminder or recovery action |
| 9 | Post-release scouting linked to the release | unmet | No link in the journal |
Notes: The wasp is a generic specialist release; the corn-only rule is learned by failing, not by reading.

## beneficial-04-predatory-mite.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or a tool name | partial | Specialist release form; no Health tab or disease pressure card |
| 2 | Expensive/irreversible action has preview and confirmation | met | `action-dialog.tsx#ActionDialog` Review + confirm |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`; `inbox-card.tsx#InboxCard`; release cards |
| 4 | Tell that mites target gray leaf spot, a disease, not insects | unmet | No disease-vs-pest UI; `tests/unit/biofixes-beneficials.test.ts:161` shows predatory mite targets corn rootworm and never suppresses gray leaf spot |
| 5 | Efficacy band shown provisional and lower than the chemical alternative | partial | Provisional band badge when the release record reports it (`pest-desk.tsx:373-375`); `biofixes-beneficials.test.ts:372` asserts provisional provenance; no chemical comparison |
| 6 | Total cost and 28-day expiry visible before confirmation | partial | Existing release card shows expiry/total; the release form preview does not compute them |
| 7 | Active releases and expired history both inspectable | partial | Current release records in the pest desk; no history table |
| 8 | Follow-up result distinguishes stable from improved | unmet | No severity-outcome component or copy |
| 9 | Release linked to the harvest outcome in the journal | unmet | Flat journal turns, no link |
Notes: The engine contradicts the report's gray-leaf-spot premise; the UI shows no disease distinction at all.

## manure-01-manure-pit.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or a tool name | partial | `manure-desk.tsx#ManureDesk` lists structures with gauges, `manure-spread-wizard.tsx#ManureSpreadWizard` guides spreading and MMP badges show; no pit hub card, mass balance or field nutrient card |
| 2 | Expensive/irreversible action has preview and confirmation | met | `action-dialog.tsx#ActionDialog` Review + confirm |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`; `inbox-card.tsx#InboxCard`; `manure-desk.tsx#ManureDesk` records |
| 4 | Fill level, days to full and overflow fine visible before a spill | partial | `manure-desk.tsx#gaugeFor` fill gauge + header days-to-full badge (265-267); overflow fine only appears as a raw record field in `FieldList` if reported, not on the card |
| 5 | Every spread shows all setback gates and the winter gate before confirmation | partial | `ManureSpreadWizard` feeds `setbackChecks`/`spreadWindow` into `manurePlan`; only failing setbacks and present winter data become warnings (`manure-plan.ts:286-303`), there is no pass/fail list and confirm is not disabled |
| 6 | Hauling reconciles mass leaving the pit to field or compost | unmet | No reconciliation view; `manure-plan.ts` has no mass-balance helper |
| 7 | Missed deadline specific penalty + next action; rejected action never mints | partial | `manure-desk.tsx:418-443` deadline/alert list with enabling tool; `mmpStatus` reads `latePenaltyPct` but it is never displayed; refusals leave state unchanged |
Notes: Structures, gauges and the guided spread are real; spill fine, gate pass/fail, mass balance and penalty guidance are missing.

## manure-02-manure-lagoon.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or a tool name | partial | `manure-desk.tsx#ManureDesk` structures/gauge, guided spread and MMP badges; no lagoon card, spill forecast or construction notice |
| 2 | Expensive/irreversible action has preview and confirmation | met | `action-dialog.tsx#ActionDialog` Review + confirm |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`; `inbox-card.tsx#InboxCard`; manure records |
| 4 | Level, days to full and overflow fine visible before a spill | partial | Fill gauge + days-to-full badge; overflow fine is only a raw field if reported; no spill forecast strip |
| 5 | Construction-review threshold produces a notice with a filing action | unmet | No construction-review surface in `src/_astro/src`; only an AU badge |
| 6 | Setbacks and winter gate shown before every spread | partial | Warnings only for failing setbacks/present winter data; no pass/fail list or disabled confirm |
| 7 | Spill posts one fine, stays in journal, refused action changes nothing | partial | `tests/unit/engine/manure-storage.test.ts:102` overflow posts a fine and caps level; journal records turns; no spill card or forecast, refusals leave state unchanged |
Notes: Gauge and guided spread exist; spill forecast, construction review and gate list do not.

## manure-03-manure-stockpile.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or a tool name | partial | Structures/gauge, spread wizard and MMP badges exist; no stockpile card, exposure chip or upgrade comparison |
| 2 | Expensive/irreversible action has preview and confirmation | met | `action-dialog.tsx#ActionDialog` Review + confirm |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`; `inbox-card.tsx#InboxCard`; manure records |
| 4 | Pile shows capacity, fill and overflow fine before a spill | partial | `#gaugeFor` fill gauge; capacity appears in the record detail fields; overflow fine is not on the card |
| 5 | Stockpile vs pit vs lagoon comparison understandable | unmet | No storage comparison surface |
| 6 | Setbacks and winter gate shown before spreading | partial | `ManureSpreadWizard` warnings only; no gate list or disabled confirm |
| 7 | Mass leaving the pile arrives at field/compost, refused spread changes nothing | partial | Refusals leave state unchanged; no mass reconciliation view |
Notes: Fill gauge works; the storage comparison, exposure chip and mass reconciliation are absent.

## manure-04-compost-windrow.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or a tool name | partial | `manure-desk.tsx#ManureDesk` compost status line and quick actions; no yard or windrow cards |
| 2 | Expensive/irreversible action has preview and confirmation | met | `action-dialog.tsx#ActionDialog` Review + confirm |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`; `inbox-card.tsx#InboxCard`; manure records |
| 4 | Three turns and cure days visible and must complete before applying | partial | `manure-desk.tsx:279-285` shows "turn X of Y · curing N d"; `tests/unit/engine/manure-storage.test.ts:175` proves the engine requires three turns and cure; no per-windrow stage cards or UI gating |
| 5 | Finished mass and nutrient credit previewed and then posted | partial | `manure-spread-wizard.tsx` previews nutrients for applications and `ActionDialog` previews apply results; no finished-mass estimate |
| 6 | Yard bounded and a full yard says so | unmet | No yard surface; cap only in `manure-plan.ts#compostStatus` if the server reports it |
| 7 | Stopped/interrupted windrow explained without losing the player's place | unmet | No stopped/interrupted state or explanation in the UI |
Notes: Compost status line and engine turn/cure rules exist; the yard, windrow stages and ready flow do not.

## manure-05-manure-management-plan.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or a tool name | partial | MMP AU/fee badges in `manure-desk.tsx:269-277`, deadline list and a filing quick action; no status card, AU meter or records vault |
| 2 | Expensive/irreversible action has preview and confirmation | met | `action-dialog.tsx#ActionDialog` Review + confirm |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`; `inbox-card.tsx#InboxCard`; manure records |
| 4 | See whether an MMP is required and why | partial | AU/fee badges from `manure-plan.ts#mmpStatus`; no required/exempt status or reason |
| 5 | AU meter shows progress toward the threshold before it is crossed | partial | Numeric "MMP 420 / 500 AU" badge; no meter or threshold marker |
| 6 | Initial fee, annual fee range and late penalty explained plainly | partial | Annual fee badge only; `mmpStatus.latePenaltyPct` is read but not rendered, and the initial fee/range are absent |
| 7 | Filing and paying each post once and leave a receipt in the vault | partial | Filing/payment tools post once with a journal receipt; no records vault |
| 8 | Missed deadline specific penalty + next action; construction-review notice has a filing action | partial | Deadline list shows days and an enabling tool; no penalty amount/next-action card and no construction-review notice |
Notes: MMP AU/fee badges and deadline rows exist; required/exempt reason, AU meter, fee range, penalty and vault are missing.

## manure-06-waste-duty.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or a tool name | partial | Waste count badge, related deadlines list and `collect_waste` quick action; no duty board or dead-stock surface |
| 2 | Expensive/irreversible action has preview and confirmation | met | `action-dialog.tsx#ActionDialog` Review + confirm |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`; `inbox-card.tsx#InboxCard`; manure records |
| 4 | All duties, due dates and consequences visible in one board | partial | `manure-desk.tsx:209-211` counts waste duties and `:418-443` lists related deadlines/alerts; no consequences/penalties and not all eleven duties as a board |
| 5 | Weekly collection scheduled and its receipt appears in the ledger | partial | `collect_waste` action + `ActionDialog`; journal receipt exists, but no duty row reset or weekly board |
| 6 | Dead-stock window urgent, visible and recoverable | unmet | No dead-stock entity, countdown or banner in `src/_astro/src` |
| 7 | Notice to comply shows countdown and response action | partial | Deadline entries show days and enabling tool; no notice card or Respond action |
| 8 | Pollution rider quoted, activated and understood | partial | `activate_pollution_rider` is a specialist tool when available in `context.tools`; no quote, coverage or status card |
Notes: Waste duties appear only as a count and deadline rows; the dead-stock window, notice response and rider quote are absent.

## Progress (2026-12-13)

- **Ledger:** no `LEDGER.json` entry for this path (walkthroughs are not in the ledger).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-06-crops-pests-and-perennials.md`, `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-05-livestock-and-wildlife.md`, `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-12-processing-manure-and-logistics.md`): crop-protection drawer; handling profile; planting preview; weed screen; species module registry; pond/wildlife/beneficial cards; stable record kinds; typed manure/value-added/postharvest slices; Manure hub.
- **Still open:**
  - all 27 sub-reports remain open (27 in-progress); the walkthrough's own tables count 68 met, 151 partial and 36 unmet criteria.
  - Desk and triage are real; pest-specific economics, same-mode resistance, attribution and AI explanation are missing.
  - Threshold and treatment form exist; the central beneficial-vs-spray trade-off and harm warning are not surfaced.
  - Weather and pressure data are shown separately; no wetness-driven risk card, window honesty or attribution.
  - Timing, mycotoxin and buyer-rule surfaces are absent; the spray/records loop is generic.
  - Late blight is reachable as a generic pest record; the single-problem and provisional-precedence story is not built.
  - The engine is honest (provisional stays out of settlement); the player-facing provisional story is entirely absent.
  - ...and 21 more per-report Notes lines in the walkthrough above.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
