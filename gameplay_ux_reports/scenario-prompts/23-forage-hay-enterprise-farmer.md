# Forage-and-hay enterprise farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/23-forage-hay-enterprise-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - baled forage lots with moisture, quality and combustion risk render in the Equipment desk, selling forage is a guided verb and the Storage desk has forage-specific curing advice, but there is no Forage card or desk, no windrow curing card, no pending-lab result, no head-day budget and no season reconciliation.

## What the prompt asks for

- Read the forage status: eligible crops, storage bands, windrows and lots, cure advice and capacity before anything is cut.
- Establish the stand: order seed and plant a forage crop from the supported set.
- Cut and cure: mow and rake, then watch moisture and weather - rain on a curing windrow is a real loss.
- Bale and store: bale at the right maturity, pay for storage, and receive both a provenance lot and an ordinary hay lot.
- Test and budget: send a sample, read the delayed RFV result, and set a head-day budget for the small home herd.
- Feed or sell: feed a lot to the herd, or sell hay or silage with the tested RFV adjustment, the lien gate and the settled price.
- Repeat and reconcile: a second cutting, and a season view of seed, work, storage, tests, spoilage, feed and sale proceeds.
- Screens: Forage card on the map; Forage desk with Field, Windrows, Lots, Labs, Budget and Sell tabs; weather strip; suggestion cards.
- Preview before commitment: mow and bale cost, the moisture and weather window, storage cost, test turnaround and expected sale net.
- Never hide: whether RFV is pending or settled, that a price is RFV-adjusted, or where a spoilage loss came from.
- Failure states: too wet to bale, rain before curing, storage full, lab pending, lien, rejected price, unsupported crop - each with a next action.
- Accessibility: full keyboard path, no color-only state, units, chart text summaries, reduced motion, explained jargon.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Forage card on the farmstead map | no | no | no | `farm-board.tsx:167-234` renders field tiles only; `:238-313` herds and buildings |
| Forage desk with Field, Windrows, Lots, Labs, Budget, Sell tabs | no | no | no | `office-dialog.tsx:53-189` has no Forage desk; `:191-215` maps only the existing desks |
| Header: standing crop, windrows, lots, storage, cover days, weather risk | partial | partial | partial | `equipment-desk.tsx:1488-1520` lists forage lots; `farm-summary.tsx:83-88` shows today's weather only; `storage-desk.tsx:306-311` shows storage badges |
| Plant a supported forage crop | partial | yes | partial | Generic `plant` action (`action-catalog.ts:44-52`); `FORAGE_CROPS` (`forage.ts:80-108`) is not shown in the crop picker |
| Mow / rake / bale guided | partial | yes | partial | `manage_forage` (`registry-work-order-forage.ts:38`) is a specialist action; no mow/rake/bale verbs in `action-catalog.ts` |
| Windrow card: moisture, curing, rain exposure, bale-ready | no | partial | partial | `ForageFieldRecord` (`forage.ts:207-218`) has moisture, quality, rain hits and status; no windrow projection or bale-ready chip |
| Bale mints provenance plus hay lots | partial | partial | partial | `baleForage` (`forage.ts:908-1115`) mints one inventory lot plus a `ForageLotRecord` keyed to it; `ForageLotView` (`protocol.ts:1137-1150`) shows one `inventoryLotId` |
| Labs: pending with expected day, then RFV | no | partial | partial | `ForageTestRecord` (`forage.ts:244-251`) and `testForageLot` (`:1329`); no UI projection |
| Head-day budget | no | partial | partial | `ForageBudgetRecord` (`forage.ts:254-259`), `setForageBudget` (`:1385`), `forageCoverDays` (`:1462`); no budget component |
| Feed the herd from a lot | partial | yes | partial | Generic herd feed action; no link from a forage lot or budget |
| Sell with RFV adjustment, lien and settled price | partial | yes | partial | `action-catalog.ts:880-886` `sell-forage` -> `sell_forage` (`markets.ts:688`); `SettlementTicketBoard` can itemize a preview; no RFV chip or lien view |
| Spoilage as a visible loss with a cause | partial | partial | partial | `ForageLotView.heatingRisk`, `combustionRiskPct`, `unsaleable` badges (`equipment-desk.tsx:1505-1512`); storage alerts (`infrastructure-assets.ts:2984`) and journal lines; no loss line with date |
| Season reconciliation | partial | partial | no | `season-recap.ts:139-163` is generic money plus score; no forage attribution |

Legend: yes = the requirement is directly supported; partial = the data or a fragment exists but the player-facing surface is incomplete; no = absent.

## Gaps

- `src/_astro/src/components/game/farm-board.tsx` has no Forage card and no windrow or lot representation.
- `office-dialog.tsx` has no Forage desk, so there is no home for Field, Windrows, Lots, Labs, Budget or Sell tabs.
- `action-catalog.ts` guides only `sell_forage`; mow, rake, bale, test and budget are schema fields of the specialist `manage_forage` tool.
- `equipment-desk.tsx:1488-1520` lists lots but shows no windrow moisture or curing state, no bale-ready chip, no rain exposure and no RFV (tested or pending).
- No lab panel: a test's ordered day, expected result day and arriving RFV are never rendered, and a lot cannot show pending versus tested.
- No head-day budget panel showing head count, daily allowance and cover days, even though `forageCoverDays` exists.
- `storage-desk.tsx` shows lot moisture and risk but no forage storage bands or stack capacity against the forage capacity table.
- No season view reconciling seed, work, storage, tests, feed and sales, and no spoilage reconciliation with causes.
- `suggestions.ts` cannot raise "Rain in 2 days - bale the curing windrow".

## Proposed UX

- **Forage card (farm board):** standing crop acres, windrows by moisture, lots by RFV state, storage used, cover days and a weather-risk chip; clicking opens the Forage desk.
- **Forage desk:** tabs Field, Windrows, Lots, Labs, Budget, Sell, with a header that keeps standing crop, windrows, lots, storage, cover days and the weather-risk chip visible.
- **Windrows:** each windrow card shows moisture with a band, curing state, rain exposure and a chip that says "bale now" or "too wet (34%)"; Mow, Rake and Bale are one button each with a preview of cost, moisture and storage.
- **Lots:** a lot passport with provenance, quantity, RFV tested or pending, storage quality and lien chip.
- **Labs:** sent day, expected result day, a pending chip, then the RFV value and the revaluation journal line.
- **Budget:** head count, daily allowance, cover days and the lots that could feed the herd, with a Feed action.
- **Sell:** lot picker, quantity, outlet, and a ticket preview with base price, RFV adjustment, fees and net - each line sourced.
- **Season:** cuttings, spoilage, feed used and sale proceeds side by side.
- **Primary flow:** Forage card -> Windrows -> bale-ready windrow -> Bale -> preview moisture, storage and net -> confirm -> lot minted -> Lab test -> pending -> RFV arrives -> Sell with the adjusted net.

## Data and server needs

- Add a typed `ForageDeskView` under `DeskViews` (`protocol.ts:931-962`) with standing crop, windrows (moisture, cure state, rain exposure), lots (provenance, RFV state, lien), pending tests with expected day, the head-day budget and season rows.
- `EquipmentDeskView` already carries `forageLots: ForageLotView[]` (`protocol.ts:994-997`); promote windrow and lab data next to it rather than reading records by regex.
- Project `forage.ts` and `forage-constants.ts` state; expose the supported `FORAGE_CROPS` list to the crop picker.
- Extend `PreviewResult.details` (`protocol.ts:1240-1248`) for mow/bale/test/sell with moisture, storage cost, turnaround and the RFV-adjusted net.
- Add guided verbs in `action-catalog.ts` for the `manage_forage` schedule, test, budget and status actions plus `sell_forage`.
- Keep `redactSeeds`; lot ids, RFV and lien fields must survive redaction.

## Accessibility

- Keyboard path: map -> Forage card -> tablist -> windrow or lot -> dialog -> confirm; `useFocusTrap` covers the office and action dialogs (`office-dialog.tsx:305`).
- No color-only state: curing, bale-ready, pending, spoilage and lien each carry an icon and a word.
- Units everywhere: tons, %, moisture, RFV, $/ton, head-days, with tabular figures.
- Moisture, RFV and cover-day charts need text summaries and table toggles.
- Reduced motion removes bale and count-up animations; final values remain.
- 8th-grade copy; "windrow", "curing", "RFV" and "head-day" explained on first use via `glossary.ts`.

## Player mental model and learnability

- **Prerequisites:** hay must cure before baling; moisture and rain change quality; RFV measures feed value; a head-day budget plans winter feed.
- **Likely misconception:** "Bale as soon as it is cut." Moisture and curing decide - the windrow card must show the bale-ready band, not just a number.
- **First success:** baling the first lot and seeing the stack appear in storage.
- **Teaching order:** plant -> mow -> rake -> bale -> test -> budget -> sell or feed.
- **Safe practice:** practice mode; baling is previewed with its moisture warning; a sale is previewed with the RFV-adjusted net.

## Usability risks

- **Wet hay is baled and spoils** - prevention: the moisture band and bale-ready chip plus a warning in the confirm; recovery: the spoilage report names the cause and the lot history shows it.
- **A pending RFV is read as final** - prevention: a pending chip with the expected day; recovery: the revaluation journal line when it lands.
- **The lot's crop is mistyped at sale** - prevention: no crop-id field; the lot picker carries its own identity and certification; recovery: the certification check reads the lot, not the player.
- **Trust risk: spoilage silently eats quantity** - prevention: storage losses appear as a line with a cause and a date; recovery: the lot history.

## Emotional experience and pacing

- **Before:** weather-watching alertness - the sky is part of the plan.
- **During:** the rhythm of cut, rake, bale, with a real decision at each moisture reading.
- **After:** satisfaction at a good-smelling lot; acceptance when rain wins.
- **Peak and ending:** the first tested bale is the peak; the winter feed budget is the ending. A lot must never lose value for no visible reason.

## Juice and feedback moments

- **Bale minted** (level 2): the windrow becomes a lot and the stack grows in storage; reduced motion: the final stack; sound: a bale thump, opt-in.
- **Lab result** (level 2): the RFV chip flips from pending to a value and the lot revalues; reduced motion: static chip; sound: none.
- **Rain on a windrow** (level 1): a calm amber card with the windrow and the action; reduced motion: static card; sound: one low note, opt-in.
- **Season reconciliation** (level 3): cuttings settle side by side with feed and sales; reduced motion: final table; sound: a warm chime, opt-in.

## Open questions

- Should the player see RFV before selling, or is the test an optional cost some players will skip?
- How many head-days of cover should a first-year player be expected to carry?
- Is the bale-ready band best shown as a gauge or as a plain "bale now" chip?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Forage crops are limited to the supported set, and an unsupported id is refused with the supported list.
- [ ] A windrow shows moisture and a bale-ready state, and baling too wet warns before confirm.
- [ ] Baling creates both the provenance lot and the ordinary hay lot with unique ids.
- [ ] A test shows pending with the expected day, then the RFV and the revaluation.
- [ ] The budget shows head count, daily allowance and cover days.
- [ ] Sale uses the lot's identity, applies the RFV adjustment, enforces the lien and rejects a caller price.
- [ ] Spoilage appears as a visible loss with a cause.
- [ ] The season view reconciles seed, work, storage, tests, feed and sales.

## Core dependencies (out of scope)

- Curing, rain damage and spoilage are engine models advanced at Night (`forage.ts`).
- `FORAGE_CROPS`, storage bands and the forage-test turnaround are catalog and engine truth (`forage-constants.ts`).
- RFV revaluation and the daily forage allowance are engine authority.
- Hay pricing and the lien gate are engine and catalog truth.
- Two distinct inventory lots for provenance and hay are engine lot-minting work; the UI can only display what is minted.
- Certification coverage must read the lot's persisted crop identity; the UI must not offer a crop-id field.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-14-scenario-personas-enterprises.md`): flower stand/lot detail; unified sale-gate banner across livestock/milk/flower/grain; herd-work slice; workspace tabs; ~75 code sentences.
- **Still open:**
  - `src/_astro/src/components/game/farm-board.tsx` has no Forage card and no windrow or lot representation.
  - `office-dialog.tsx` has no Forage desk, so there is no home for Field, Windrows, Lots, Labs, Budget or Sell tabs.
  - `action-catalog.ts` guides only `sell_forage`; mow, rake, bale, test and budget are schema fields of the specialist `manage_forage` tool.
  - `equipment-desk.tsx:1488-1520` lists lots but shows no windrow moisture or curing state, no bale-ready chip, no rain exposure and no RFV (tested or pending).
  - No lab panel: a test's ordered day, expected result day and arriving RFV are never rendered, and a lot cannot show pending versus tested.
  - No head-day budget panel showing head count, daily allowance and cover days, even though `forageCoverDays` exists.
  - `storage-desk.tsx` shows lot moisture and risk but no forage storage bands or stack capacity against the forage capacity table.
  - No season view reconciling seed, work, storage, tests, feed and sales, and no spoilage reconciliation with causes.
  - `suggestions.ts` cannot raise "Rain in 2 days - bale the curing windrow".
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
