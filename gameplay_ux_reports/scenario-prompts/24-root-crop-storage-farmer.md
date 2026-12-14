# Root-crop storage specialist (potatoes and sugar beets) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/24-root-crop-storage-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Storage desk renders structures, capacity, lots, a lot passport and holding risk, and root-specific curing advice appears for a selected root lot, but root build/store/configure actions are specialist tools only and there is no Root card, harvest quality card, grade trend or root sale ticket.

## What the prompt asks for

- Plan around the windows: planting and harvest windows, root price units, rotation pressure and the storage space needed.
- Plant clean: seed potatoes or sugar beets with rotation spacing and seedbed preparation.
- Tend the crop: scout, spray within label and re-entry gates, watch blight pressure, irrigate.
- Harvest into graded lots: blight, cure outcome, harvest damage, tare, root units, grade and storage quality attached to the lot.
- Cure and store: build root storage, cure properly, and store by weight while Night shrink and grade change are visible.
- Sell well: spot or a supported direct channel with the grade and storage adjustment, freight, lien and withdrawal gates in view.
- Learn the pile: sell before or after curing, watch a long-stored lot downgrade, compare a second cycle.
- Screens: Root Crop card on the map; Root desk with Field, Harvest, Storage, Lots and Sell tabs; suggestion cards.
- Preview before commitment: storage cost and capacity, the curing requirement, a shrink range labelled estimate, and the sale net with its grade adjustment.
- Never hide: shrink, a grade downgrade, that a price is storage-adjusted, or whether a value is an estimate or settled.
- Failure states: curing incomplete, storage full, re-entry interval, lien, rejected price, structure-owned frost protection, grain-bin explainer - each with a next action.
- Accessibility: full keyboard path, no color-only state, units (cwt, t, %, °C, $/cwt), chart summaries, reduced motion, explained jargon.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Root Crop card on the farmstead map | no | no | no | `farm-board.tsx:167-313` has field, herd and building tiles only |
| Root desk with Field, Harvest, Storage, Lots, Sell tabs | no | no | no | `office-dialog.tsx:53-189` has Storage and Crops desks; no Root desk |
| Header: lots, occupancy, days stored, grade trend, price | partial | partial | partial | `storage-desk.tsx:306-311` storage badges; `:319-362` per-structure capacity gauge; no average days stored, grade trend or price |
| Plan the season: windows, rotation pressure, storage needed | partial | partial | partial | `crop-desk.tsx:916-970` rotation and calendar; `fieldHistoryRow` (`crop-plan.ts:427-470`); no storage-space planner |
| Build root storage (cwt capacity, NAV) | partial | yes | partial | `build_root_storage` (`operations.ts:527`); no `action-catalog.ts` verb; capacity units cwt/t/short_ton via `storage-logistics.ts:140-166` |
| Cure and store a lot | partial | yes | partial | `store_root_crop` (`storage.ts:2793`), `configure_root_store` (`:3201`), `hold_produce` (`:3099`); no guided verb |
| Harvest card: blight, cure, damage, tare, units, grade | partial | partial | partial | `harvest` action; `storageLotPassport` (`lot-quality.ts:354-460`) shows what the lot reports; `sugarBeetQuality` (`crop-quality.ts:320`) computes tare and grade, not projected as a card |
| Storage card: bins, condition, shrink, grade trend, needs attention | partial | partial | partial | `storage-desk.tsx:319-362` condition and capacity; `:376-447` risk table with `storageLossPct` and holding flags; no grade trend |
| Lot passport with grade at harvest vs now and cwt/tonne | partial | partial | partial | `storageLotPassport` shows storability, moisture, loss, holding temp; no grade-at-harvest comparison or unit conversion |
| Sell with grade/storage adjustment, freight, lien, withdrawal | partial | partial | partial | `market-depth.tsx:52-250` `SaleableLots` quotes; `settlement-preview.ts:148-204` itemizes a ticket; no root-specific adjustment view or withdrawal chip |
| Night shrink and grade change with a cause | partial | partial | partial | `StorageLotView.storageLossPct` and `holdingWindowExceeded` (`protocol.ts:838-858`); `rootHoldingAlerts` (`crop-quality.ts:416`); no shrink line with rate and cause in the desk |
| Season view with storage capital, shrink, freight and sales | partial | partial | no | `season-recap.ts:139-163` is generic money plus score |

Legend: yes = the requirement is directly supported; partial = the data or a fragment exists but the player-facing surface is incomplete; no = absent.

## Gaps

- `farm-board.tsx` has no Root Crop card and the map shows no storage tile, so a root enterprise has no home on the farmstead.
- `office-dialog.tsx` has no Root desk; Storage is a generic record browser and Crop is a crop-enterprise browser.
- `action-catalog.ts` has no root verbs: `build_root_storage`, `store_root_crop`, `configure_root_store` and `hold_produce` are specialist tools by name.
- `storage-desk.tsx` shows grain-shaped lot fields only. `StorageLotView` (`protocol.ts:838-858`) omits `tarePct`, `sugarContentPct`, `clampCondition`, `clampHoldDays`, storage days and grade-at-harvest, so the sugar-beet quality the engine persists (`storage-state.ts:204-267`) is invisible.
- The root curing advice exists (`lot-quality.ts:708-755`) but only appears after selecting a lot in the record list (`storage-desk.tsx:521`); there is no always-visible root card and no bin-prep explainer.
- No storage condition card stating clamp condition and frost protection are properties of the structure, not typed settings; `configure_root_store` reads cellar readings from the agent.
- No grade trend and no shrink-to-date line with a rate and cause; the Night pass posts losses but the desk shows only a cumulative `storageLossPct`.
- No sale ticket view that puts grade at harvest and grade now before the price, and no lien or withdrawal chip beside the root quote.
- `suggestions.ts:97-341` cannot nudge "Lot P-3 has lost 4% and a grade - sell or move it".
- No season reconciliation of storage capital, shrink, freight and sale proceeds.

## Proposed UX

- **Root Crop card (farm board):** fields with root crops, lots, storage occupancy against capacity, average days stored, a grade trend arrow and the current price.
- **Root desk:** tabs Field, Harvest, Storage, Lots, Sell, with a header that keeps lots, occupancy, days stored, grade trend and price visible.
- **Harvest card:** blight score, cure outcome, harvest damage, tare, root units, grade and storage quality - each with its source and an estimate/settled label.
- **Storage card:** one card per bin with condition, a cwt capacity bar, shrink to date, grade trend and a "needs attention" state; the cure countdown ("6 of 10 days") sits on the lot, and a note says clamp condition and frost protection are structure properties, never editable fields.
- **Lot passport:** source field, grade at harvest, grade now, quantity now against quantity at harvest, and the cwt-to-tonnes conversion.
- **Sell ticket:** base price, grade adjustment, storage adjustment, freight and net, each line sourced, with the lien and withdrawal chips.
- **Season:** storage capital, shrink, freight and sale proceeds against NAV.
- **Primary flow:** Root card -> Harvest -> graded lot -> Storage -> cure -> store -> Night shrink line -> grade slips -> Sell -> ticket preview -> confirm.

## Data and server needs

- Add a typed `RootDeskView` under `DeskViews` (`protocol.ts:931-962`) with lots (grade at harvest/now, quantities, units, cure state, storage days), bins (condition, capacity cwt, shrink), price and season rows.
- `StorageDeskView` (`protocol.ts:867-873`) already carries `StorageLotView.storability` and `storageLossPct`; extend `StorageLotView` with `tarePct`, `sugarContentPct`, `clampCondition`, `clampHoldDays`, `storedDay` and `gradeAtHarvest` rather than adding a parallel grain-only view.
- Extend `STORAGE_LOT_KEYS` (`observation.ts:292-312`) so those persisted fields cross the wire.
- Project `postharvest.ts`, `storage-logistics.ts` and `crop-quality.ts` root state (holding window, frost exposure, sugar beet grade/value factor).
- Extend `PreviewResult.details` (`protocol.ts:1240-1248`) for cure/store/sell with capacity, expected shrink range, grade adjustment and freight.
- Add guided verbs in `action-catalog.ts` for `build_root_storage`, `store_root_crop` and `configure_root_store`.
- Keep `redactSeeds`; lot ids, grades and quantities must survive redaction.

## Accessibility

- Keyboard path: map -> Root card -> tablist -> lot or bin -> dialog -> confirm; `useFocusTrap` covers the office and action dialogs (`office-dialog.tsx:305`).
- No color-only state: stored, curing, shrinking, downgraded and lien each carry an icon and a word.
- Units always: cwt, t, %, °C, $/cwt, with tabular figures.
- Storage and grade charts need text summaries and table toggles.
- Reduced motion removes fill and count-down animations; settled values remain.
- 8th-grade copy; "cure", "tare", "cwt" and "storability" explained on first use via `glossary.ts`.

## Player mental model and learnability

- **Prerequisites:** roots are alive in storage; curing heals them; temperature and condition affect rot; grade can fall over time; root lots are weighed in cwt or tonnes.
- **Likely misconception:** "Storage is a shelf, and grain drying rules apply." Root curing is not grain drying - the storage card must say so and never ask for bin preparation.
- **First success:** storing the first lot and seeing its shrink line the next morning.
- **Teaching order:** plan -> plant -> tend -> harvest -> cure and store -> sell -> compare.
- **Safe practice:** practice mode; a sale is previewed with the grade adjustment; storage cost is previewed before building.

## Usability risks

- **Grain drying rules are applied to roots** - prevention: root-specific language and no bin-prep requirement; recovery: a one-line explainer with the root curing path.
- **The player is asked to type storage conditions** - prevention: clamp condition and frost protection shown as structure properties, never editable fields; recovery: build or upgrade storage.
- **Shrink is mistaken for a bug** - prevention: a nightly shrink line with its cause and rate; recovery: the lot history.
- **Trust risk: a storage-adjusted price is shown without the grade** - prevention: the ticket shows grade at harvest and grade now before the price; recovery: the receipt repeats both.

## Emotional experience and pacing

- **Before:** custodial pride - the harvest is only half the job.
- **During:** watchful calm over a living pile, with a decision when the grade slips.
- **After:** satisfaction when a lot holds; resolve when it has to be sold.
- **Peak and ending:** the first post-storage sale is the peak; the season reconciliation is the ending. Remove the mystery around shrink.

## Juice and feedback moments

- **Lot stored** (level 2): the bin fills and the lot passport gets its grade seal; reduced motion: the final bin; sound: a soft pour, opt-in.
- **Night shrink** (level 1): the quantity ticks down with the cause beside it; reduced motion: static delta; sound: none.
- **Grade downgrade** (level 2): a calm amber card with the lot and the cause; reduced motion: static card; sound: one low note, opt-in.
- **Winter sale** (level 3): the ticket settles line by line; reduced motion: final numbers; sound: a coin settle, opt-in.

## Open questions

- Should shrink be visible daily, or only at sale, to keep storage from feeling like a spreadsheet?
- How many days should a student store before the grade lesson lands?
- Is cwt or tonnes the better default unit for students?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Harvest shows blight, cure outcome, damage, tare, units, grade and storage quality with their sources.
- [ ] Root storage capacity is in cwt, and a lot's occupancy converts correctly.
- [ ] Grain bin preparation and drying are never required for root curing.
- [ ] Storage conditions come from the structure, never from typed fields.
- [ ] Night shrink and grade change appear with a cause.
- [ ] Sale applies the grade and storage adjustment, freight, lien and withdrawal gates, and rejects a caller price.
- [ ] The season view reconciles storage capital, shrink, freight and sales.

## Core dependencies (out of scope)

- Blight, cure outcome, sugar-beet quality, shrink and grade decay are engine models (`postharvest.ts`, `storage-logistics.ts`, `crop-quality.ts`).
- Root unit conversion and storage capacity are engine authority (`storage-logistics.ts:140-166`).
- Storage profiles and structure costs are catalog truth.
- Market pricing, grade discounts and freight are engine and catalog truth.
- Root lots must not be routed through grain drying or bin preparation.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-14-scenario-personas-enterprises.md`): unified sale-gate banner across livestock/milk/flower/grain; herd-work slice; workspace tabs; ~75 code sentences.
- **Still open:**
  - `farm-board.tsx` has no Root Crop card and the map shows no storage tile, so a root enterprise has no home on the farmstead.
  - `office-dialog.tsx` has no Root desk; Storage is a generic record browser and Crop is a crop-enterprise browser.
  - `action-catalog.ts` has no root verbs: `build_root_storage`, `store_root_crop`, `configure_root_store` and `hold_produce` are specialist tools by name.
  - `storage-desk.tsx` shows grain-shaped lot fields only. `StorageLotView` (`protocol.ts:838-858`) omits `tarePct`, `sugarContentPct`, `clampCondition`, `clampHoldDays`, storage days and grade-at-harvest, so the sugar-beet quality the engine persists (`storage-state.ts:204-267`) is invisible.
  - The root curing advice exists (`lot-quality.ts:708-755`) but only appears after selecting a lot in the record list (`storage-desk.tsx:521`); there is no always-visible root card and no bin-prep explainer.
  - No storage condition card stating clamp condition and frost protection are properties of the structure, not typed settings; `configure_root_store` reads cellar readings from the agent.
  - No grade trend and no shrink-to-date line with a rate and cause; the Night pass posts losses but the desk shows only a cumulative `storageLossPct`.
  - No sale ticket view that puts grade at harvest and grade now before the price, and no lien or withdrawal chip beside the root quote.
  - `suggestions.ts:97-341` cannot nudge "Lot P-3 has lost 4% and a grade - sell or move it".
  - No season reconciliation of storage capital, shrink, freight and sale proceeds.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
