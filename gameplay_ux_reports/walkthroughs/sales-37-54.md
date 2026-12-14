# Verification walkthrough - sales reports 37-54

Evidence work only: each report's acceptance checkboxes were checked against the code and tests in this repo.
`met` requires a cited file path or test; `partial` names what is missing; `unmet` means nothing exists.
Frontend paths are under `src/_astro/src` unless written in full. No app was run and no test suite was executed.

## 37-coop-patronage-farmer.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool name | partial | `join_coop`, `deliver_to_coop`, `pay_coop_call` are reachable only as schema forms through the specialist fallback (`game/action-catalog.ts:713`); read tools `get_coop_status` (`src/farmbench/tools/registry/observe.ts:1540`) and `get_coop_equity` (`src/farmbench/tools/registry/finance.ts:1946`) exist. No co-op desk or card (only a tab-kind regex in `components/game/office-dialog.tsx:159`). |
| 2 | Expensive action has preview and confirmation | partial | ActionDialog Details → Review → confirm (`components/game/action-dialog.tsx:102`). `join_coop`/`pay_coop_call` are finance-domain (dry-run), but `deliver_to_coop` is community-domain and not dry-runnable (`src/farmbench/tools/registry/community.ts:411`; `src/farmbench/tools/registry.ts:218`). |
| 3 | Result visible and inspectable | partial | Journal receipt lists action name and code only (`components/game/journal-panel.tsx:137`); read tools land in the inbox with details/raw (`:204`). Mutating co-op results have no ticket, and `COOP_*` notices are not projected into `TurnContext`. |
| 4 | Patronage cash/equity split shown | unmet | Engine splits patronage and tests the haircut (`tests/unit/sales-tails-coop.test.ts:79`); `coopPatronage` is projected as a bounded slice (`src/_elysia/app/src/sessions/observation.ts:427`) but no component renders it, and there is no distribution card. |
| 5 | Equity labelled not cash with haircut value | unmet | `coop.valueCents` (after haircut) is published (`src/farmbench/engine/observe.ts:3407`) and projected to `desks.community.coop` (`observation.ts:604`), but `neighbours-desk.tsx` renders only `community.reputation` (`components/game/neighbours-desk.tsx:280`). Equity is never displayed. |
| 6 | Capital call due date, amount, consequence before paying | partial | Deadline rows show kind, days and amount (`components/game/journal-panel.tsx:267`; `src/farmbench/engine/observe-alerts.ts:448`). No consequence text and no pay button on the notice. |
| 7 | Paying a call removes cash and updates equity | met | `pay_coop_call` debits `coop_equity`, credits `cash` and restores `coop.equityCents` (`src/farmbench/tools/registry/finance.ts:2384`); tested at `tests/unit/entity-readiness/workers-cooperative-representative.test.ts:488`; settlement cash/equity balance is tested at `tests/unit/tools/wave-c-coop.test.ts:236`. |
| 8 | Failure writes down equity and NAV visibly | partial | `writeDownCoopFailure` zeroes equity and posts to `losses`, so NAV falls (`tests/unit/tools/wave-c-coop.test.ts:262`; `src/farmbench/engine/coop-system.ts`). No failure card; the `COOP_FAILURE` notice is not surfaced in the UI. |
| 9 | Co-op health visible before delivering or paying | partial | `get_coop_status`/`get_coop_equity` show equity, standing and band in the inbox, but the deliver/pay forms show no health. |
| 10 | Every posting in passbook and journal | unmet | No passbook exists; `get_coop_equity` text is the only ledger read. |
Notes: engine models membership, patronage split, haircut, capital calls and write-down; the dashboard renders none of it.

## 38-direct-channel-farmer.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool name | partial | Market desk plus the Guided sale wizard expose direct channels (`components/game/grain-sale-wizard.tsx:11`); no channel board, order list or packing flow. |
| 2 | Expensive action has preview and confirmation | met | Details → Review dry-run → confirm (`components/game/action-dialog.tsx:102`); `sell_direct` is markets-domain and the wizard shows an estimate ticket first (`grain-sale-wizard.tsx:71`; `game/sale-estimate.ts`). |
| 3 | Result visible and inspectable | partial | Only the journal receipt (`journal-panel.tsx:137`); the sale's labour, standing and remaining capacity are not persisted to the inbox (`src/_elysia/app/src/sessions/manager.ts:838` captures informational results only). |
| 4 | Each channel shows premium, standing, capacity, gate | partial | `BuyerBoard` shows counterparty standing and fee bands (`components/game/market-depth.tsx:60`); no per-channel premium, remaining capacity or gate card. |
| 5 | Over-capacity sale refused with remaining amount | partial | `CAPACITY_EXCEEDED` data carries `requested` and `remaining` (`src/farmbench/tools/registry/market-channels.ts`, `sell_direct`), visible only in dry-run details; the journal refusal shows the code without the remaining amount. |
| 6 | Packing labour deducted and visible before commitment | partial | `labourCents` is deducted and returned (`market-channels.ts`, `sell_direct`), so it appears in preview details; no receipt line and no packing panel. |
| 7 | Standing changes visible | partial | Engine updates standing from on-time, late and unfulfilled deliveries (`tests/unit/sales-tails-coop.test.ts:54`). Current standing is shown, but no change history or drawer. |
| 8 | Tomorrow's premium estimate reflects standing | unmet | Not surfaced anywhere. |
| 9 | Certification-locked channel explains and links to fix | partial | Engine returns `CERTIFICATION_REQUIRED` with the requirement (`market-channels.ts`, `sell_direct`); the certification desk exists, but no channel card links to it. |
| 10 | Player cannot enter a premium or price | partial | Caller price/premium args are ignored and echoed (`market-channels.ts`, `ignoredArgs`), but the generated form can still render generic price fields (`src/farmbench/tools/input-schema-fallbacks.ts:749`), so a price is typeable though powerless. |
Notes: direct sales are engine-complete (capacity, labour, standing, certification) but have no channel surface.

## 39-specialty-contract-farmer.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool name | partial | Specialty verbs are specialist forms in the tool index (`game/action-catalog.ts:713`); no Market surface for programmes. |
| 2 | Expensive action has preview and confirmation | met | Details → Review dry-run → confirm (`components/game/action-dialog.tsx:102`); `file_specialty_document` and `settle_specialty_contract` are markets-domain. |
| 3 | Result visible and inspectable | partial | Journal name/code only; settlement data (premium, net, gates) is not captured in the inbox. |
| 4 | Programme browsed, read, prepared without opaque id | partial | `get_specialty_terms` lists all programmes when no id is given (`src/farmbench/tools/registry/markets-specialty.ts:765`), but filing documents needs a hand-typed contract id (`game/entity-options.ts` maps only context collections and records). |
| 5 | Each gate shows measured value, requirement, fix | unmet | No lot passport; gates surface only as post-submit rejection fields (`cleanoutMet`, `offTypeMet`, `identityFailures` in `markets-specialty.ts`). |
| 6 | Delivery shows premium, discount, net, commodity alternative | partial | Settlement data carries `ipPremiumCentsPerBu`, `ipSettlementCents` and malting/feed prices (`markets-specialty.ts`, `postSpecialtySettlement`), shown only as generic preview details; no comparison panel and no clamp note. |
| 7 | Downgraded lot explains failed gate, never shows premium | partial | Rejections name the enabling tool and spec band (`tests/unit/engine/specialty-settle-input.test.ts:280`); no gate row or downgrade explanation in the UI. |
| 8 | Ticket reconciles to preview, failed delivery keeps lot | partial | Refused settlements post nothing and keep the lot (`specialty-settle-input.test.ts:306`); there is no settlement ticket to reconcile. |
Notes: the engine gates identity, documents, cleanout and off-type; the UI only offers generic forms.

## 40-malting-barley-settlement-farmer.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool name | partial | `get_quality_schedule`/`get_malting_n_guidance` reads and `process_harvest_lot`/`sample_lot` forms; no barley surface. |
| 2 | Expensive action has preview and confirmation | met | `process_harvest_lot` (field_work) and `settle_specialty_contract` (markets) are dry-runnable through ActionDialog review/confirm (`action-dialog.tsx:102`). |
| 3 | Result visible and inspectable | partial | Journal only; quality and malting data are not captured in the inbox. |
| 4 | Protein, moisture, germination with bands | partial | The lot quality drawer shows protein and moisture (`game/lot-quality.ts:109`); germination is not projected (`SALEABLE_LOT_KEYS`, `src/_elysia/app/src/sessions/observation.ts:155`) and there are no aimable bands. |
| 5 | Malting and feed prices shown together | partial | The settlement preview data carries `maltingPriceCentsPerBu` and `feedPriceCentsPerBu` together (`markets-specialty.ts`), but there is no two-price comparison card and no malting quote in `TurnContext`. |
| 6 | Out-of-spec claim explains spec, feed sale one click | partial | Malting specs decide premium vs feed (`tests/unit/engine/enh-malting-contract.test.ts:164`; `maltingSpecsMet` in the result), and rejections name the spec band; no feed-sale action on the same card. |
| 7 | Ticket reconciles to preview and states spec | unmet | No settlement ticket; preview data is not reconciled anywhere. |
| 8 | Rotation memory as a note | unmet | No quality report; `rotationHint` exists only in the crop desk (`game/crop-plan.ts:178`) and is not tied to barley quality. |
Notes: malting settlement is engine-complete; the UI shows a lot as a row and a settlement as a form.

## 41-value-added-goods-farmer.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool name | partial | ProcessingDesk plus the Guided batch wizard (`components/game/processing-desk.tsx`; `processing-batch-wizard.tsx`); the wizard ends at the processing form, not at a sale. |
| 2 | Expensive action has preview and confirmation | met | The wizard has a Review preview (`processing-batch-wizard.tsx:74`) and the form goes through ActionDialog review/confirm; `process_value_added_batch` is field_work (dry-run). |
| 3 | Result visible and inspectable | partial | Journal only; processing results are not itemized in the inbox, though finished-lot records show fields in the desk. |
| 4 | Batch → finished lot → sale without leaving Guided Farm | partial | Batch and sale are both available in the Farm Office, but there is no single guided flow and no finished-goods shelf. |
| 5 | Recipe card shows yield, cost, price, shelf life first | partial | `processingPlan` shows expected output, value and shelf life when the record reports them (`game/processing-plan.ts:111`); expected price and cost are absent. |
| 6 | Finished lot live freshness and days remaining | unmet | No freshness state; the storage desk only shows grain holding windows, and inventory is aggregated per product. |
| 7 | Expired lot rejected with explanation and disposal | partial | `EXPIRED_PRODUCT` refusal and disposal are tested (`tests/unit/processing-fixes-gates.test.ts:225`); `dispose_expired_finished_good` exists as a specialist tool, but there is no expired-lot card or explanation surface. |
| 8 | Compare sell raw versus process and sell | unmet | No comparison exists. |
| 9 | Sale ticket reconciles to shelf price | unmet | No shelf price and no sale ticket. |
Notes: a batch wizard exists; freshness, spoilage and the raw-vs-processed decision do not.

## 42-processing-custom-slaughter-farmer.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool name | partial | `send_to_processing`/`process_livestock` are specialist forms and the processor queue is a read tool; no processor hub or calendar. |
| 2 | Expensive action has preview and confirmation | met | `send_to_processing` (markets) and `process_livestock` (livestock) are dry-runnable through ActionDialog review/confirm (`action-dialog.tsx:102`). |
| 3 | Result visible and inspectable | partial | Journal only; the preview details are not kept. |
| 4 | Book a slot, send, see the receivable | partial | Booking and sending are form actions; the receivable appears only as a scheduled deadline row (`src/farmbench/engine/observe-alerts.ts:448`), not in Finance. |
| 5 | No-slot delivery refused with next open slot offered | partial | `NO_DELIVERY_SLOT` carries the slot plan and daily capacity (`src/farmbench/tools/registry/markets.ts`, `send_to_processing`); there is no "Book day N" action. |
| 6 | Preview shows yield, welfare, fees, net, payment date | partial | Preview data shows welfare multiplier, payout, grade multiplier and pickup day (`markets.ts`, `send_to_processing` data); dressing yield and fee lines are missing. |
| 7 | Receivable in Finance with due date, converts to cash | unmet | `FinanceView` has cash, debt, operating line and NAV only (`src/_elysia/app/src/protocol.ts:606`); no receivables array or card. Cash conversion happens at night with no visible ticket. |
| 8 | Refused animal returns with reason on a card | partial | Refusals are non-destructive and carry the reason and enabling tool; the herd stays, but no delivery card keeps the reason. |
| 9 | Ticket reconciles to the promised receivable | unmet | No ticket compares the paid amount with the promised receivable. |
Notes: the engine books a processor receivable and publishes the preview numbers; the UI hides the receivable.

## 43-live-animal-auction-farmer.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool name | partial | Auction is an `auction` action of `manage_livestock` reachable only through the raw/manual action path; Guided herd actions expose only `sell-livestock` with a fixed `action: sell` (`game/action-catalog.ts:250`). |
| 2 | Expensive action has preview and confirmation | partial | The manual schema path has no Guided Review for the auction variant, though the tool is dry-runnable when invoked. |
| 3 | Result visible and inspectable | partial | Journal code only; the itemized auction result is not captured in the inbox. |
| 4 | Consign, set reserve, read result without tool name | partial | Consignment is possible via the raw action; the reserve cannot be set because caller reserve is ignored (`src/farmbench/tools/livestock/registry-livestock-depth.ts:384`). |
| 5 | Fees itemized before and after | partial | Dry-run data itemizes commission, shrink and yardage (`appliedFees`, `registry-livestock-depth.ts:450`); transport is only a payout multiplier and nothing is itemized after the sale. |
| 6 | Reserve failure leaves unsold, records loss, keeps card | partial | Unsold leaves the animal and charges nothing (`registry-livestock-depth.ts:412`); no loss is recorded and no card persists. |
| 7 | Reserve guidance range and consequence | unmet | No guidance exists. |
| 8 | Animal leaves only when the sale settles | met | Head removal happens only after a sold result (`registry-livestock-depth.ts:412`, `:440`). |
| 9 | Same seed produces the same bids | met | Seeded draws (`registry-livestock-depth.ts`, `uniform(seed, 'livestock', ...)`) feed a pure ladder (`src/farmbench/engine/livestock-processing.ts:1191`); `tests/unit/v6-livestock-sales.test.ts:536` asserts equal bids for equal inputs. |
Notes: a full auction engine exists, but the Guided Farm hides it behind a raw action.

## 44-negotiated-sale-farmer.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool name | partial | `open_negotiation`/`make_negotiation_offer`/`settle_negotiated_sale` are specialist forms plus a `get_negotiation_status` read; no negotiation room. |
| 2 | Expensive action has preview and confirmation | partial | ActionDialog confirm exists, but the negotiation and supply_shocks domains are not dry-runnable (`src/farmbench/tools/registry.ts:218`), so the Review step has no engine preview. |
| 3 | Result visible and inspectable | partial | The status read lands in the inbox; the settlement result is journal-only. |
| 4 | Negotiate from opening offer to settlement without JSON | partial | Forms can open, offer and settle, but counters need a separate status read and buyer/session ids are typed. |
| 5 | Exact reservation hidden; plausible range shown | partial | The reservation is never published (`src/farmbench/tools/registry/advanced-systems-negotiation.ts:8`; tested at `tests/unit/engine/negotiation-options-marketing.test.ts:187`), but no range band is shown. |
| 6 | Cannot type agreed price; settlement pays engine price | partial | Settlement pays the agreed price and ignores caller `priceCents` (`src/farmbench/tools/registry/advanced-systems.ts:586`), but the form still exposes a `priceCents` field and the button is never disabled. |
| 7 | Out-of-band offer rejected with nearby range, no session loss | partial | A low offer is countered and the session survives, but no nearby range is shown. |
| 8 | Concessions visibly shrink | unmet | Concession schedules are engine-internal (`src/farmbench/engine/negotiation.ts`); no round history or concession display exists. |
| 9 | Payment terms before confirming; walk-away keeps buyer | unmet | No deal summary with terms and no walk-away verb; walk-away exists only as a session status. |
Notes: the engine hides the reservation and enforces the agreed price; the dashboard offers only forms and prose.

## 45-cull-cow-sale-farmer.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool name | partial | `cull_livestock` is a specialist form and the herd page shows linked cull-quote records; there is no cull tab or candidate list. |
| 2 | Expensive action has preview and confirmation | met | `cull_livestock` is livestock-domain (dry-run) with ActionDialog review/confirm (`action-dialog.tsx:102`). |
| 3 | Result visible and inspectable | partial | Journal only. |
| 4 | Cull candidate found and explained | partial | The herd page shows species, head, health, production, withdrawal and linked cull quotes (`components/game/animals-desk.tsx:286`); no ranking or cull reasons. |
| 5 | Quote shows factors and is the settling price | partial | `get_cull_quote` returns the curve factors (`src/farmbench/tools/registry/quotes.ts:427`) as inbox text; no card ties the quote to the settled cash. |
| 6 | Standstill/withdrawal blocks with reason and date | partial | Withdrawal clocks show days but no clearing date (`game/herd-plan.ts:279`); standstill appears only in the post-submit refusal data. |
| 7 | Transport welfare changes quote or refuses | unmet | No transport welfare panel or quote effect on the cull path. |
| 8 | Keep-instead comparison shows daily cost | unmet | No keep cost is shown. |
| 9 | Ticket reconciles; animal leaves only when cash posts | partial | Removal and cash posting are atomic in the engine; there is no settlement ticket reconciling to the preview. |
Notes: cull quotes and withdrawal clocks are visible on the herd page; the cull decision surface is missing.

## 46-calf-piglet-product-farmer.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool name | partial | A herd card exposes up to three herd actions including sell-livestock (`components/game/animals-desk.tsx:632`) plus the `Sell product` form; no young-stock surface. |
| 2 | Expensive action has preview and confirmation | met | `sell_product` is markets-domain (dry-run) through ActionDialog review/confirm (`action-dialog.tsx:102`). |
| 3 | Result visible and inspectable | partial | Journal only. |
| 4 | Beef calf sold from the herd screen without a tool name | partial | The herd card sell action is generic, not species-specific, and there is no calf list. |
| 5 | Each species named in dialog and ticket | partial | The target select shows species detail (`game/action-catalog.ts:431`); there is no ticket. |
| 6 | No-product species shows unavailable state and alternative | unmet | No no-market card; a species without a product only fails inside the tool (and `piglet` now has a catalog product, `src/farmbench/catalog/data/products/livestock.json:131`). |
| 7 | Grade multiplier visible and changes quote | unmet | The grade multiplier is not displayed anywhere. |
| 8 | Failed sale leaves herd unchanged and names species | partial | The engine leaves the herd unchanged and returns the crop/species in error data; the journal shows only the code, not the species. |
Notes: young-stock sales are generic livestock-product sales; no species product card or grade display.

## 47-deadstock-versus-cull-farmer.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool name | partial | `euthanize_livestock` and `collect_waste` are tools in the index; no deadstock screen. |
| 2 | Expensive action has preview and confirmation | met | `euthanize_livestock` (livestock) and `collect_waste` (operations) are dry-runnable through ActionDialog review/confirm (`action-dialog.tsx:102`). |
| 3 | Result visible and inspectable | partial | Journal only. |
| 4 | Deadstock and cull distinguishable without codes | unmet | No deadstock or cull cards; both appear only as generic records and deadlines. |
| 5 | Disposal only action on a dead animal; sale attempt refused | partial | The engine refuses a deadstock sale with `DEADSTOCK_NOT_SALEABLE` and an enabling tool (`src/farmbench/engine/livestock-sale-gate.ts:674`), but there is no dead-animal card offering only disposal and no refusal card. |
| 6 | Countdown and compliance state visible until disposal | partial | `sales.disposal` (deadline hours, days since death) is projected but unrendered (`src/farmbench/engine/observe.ts:1724`); an overdue alert code exists (`observe-alerts.ts:3374`), but no countdown or compliance chip. |
| 7 | Overdue disposal posts a fine and the card explains it | partial | Overdue disposal compounds a nightly fine (`src/farmbench/engine/livestock-husbandry.ts:1590`; `waste-system.ts`), and an overdue alert exists; no card explains the fine. |
| 8 | Healthy cull sold through its own path and settles cash | partial | Culling is a generic herd action that settles cash; there is no separate cull path with gates. |
| 9 | Two outcomes visually distinct in the inbox | unmet | No paired cost/revenue inbox card. |
Notes: the engine separates a dead animal (refused, fined, disposed) from a live cull; the UI shows neither as a card.

## 48-used-equipment-sale-farmer.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool name | partial | EquipmentDesk plus the machine care wizard; the sale itself is still a generic schema form. |
| 2 | Expensive action has preview and confirmation | met | `sell_machine`/`repair_machine` are machinery-domain (dry-run) through ActionDialog review/confirm (`action-dialog.tsx:102`). |
| 3 | Result visible and inspectable | partial | Journal only; no gain/loss receipt. |
| 4 | Machine inspected, valued, sold without a tool name | partial | The dossier shows condition, hours, resale, book, repair quotes and bookings (`components/game/equipment-desk.tsx:639`; `game/machine-dossier.ts`); selling is a workshop button, not a sell sheet. |
| 5 | Condition visibly changes the resale quote | partial | Condition and resale are shown together and the engine quote scales from condition (`src/farmbench/engine/observe-views.ts:1359`), but no before/after linkage is displayed. |
| 6 | Sell sheet shows book, resale, fees, net, gain/loss | partial | Preview details carry proceeds, commission, book value and gain/loss (`src/farmbench/tools/registry/machinery.ts`, `sell_machine`); there is no sell sheet or channel comparison. |
| 7 | Machine in use blocked, or explicit penalty | partial | The booking board lists bound work orders with days left (`machine-dossier.ts:306`; `equipment-desk.tsx:770`), but the sell form is not blocked or warned and `MACHINE_IN_USE` is a post-submit refusal. |
| 8 | Cash and net worth reflect sale; journal shows gain/loss | partial | Cash posts; NAV is only the Finance-desk number (no machinery bucket); the journal shows no gain/loss. |
Notes: the equipment desk is a strong dossier; the sell/repair decision sheet and NAV bucket are still missing.

## 49-machinery-auction-farmer.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool name | partial | Auction tools appear in the Equipment workshop and the tool index; no auction board or lot cards. |
| 2 | Expensive action has preview and confirmation | met | `list_machine_auction` is machinery-domain (dry-run) through ActionDialog review/confirm (`action-dialog.tsx:102`). |
| 3 | Result visible and inspectable | partial | Journal only. |
| 4 | Consign, reserve, settle without a tool name | partial | Machine prefill and auction buttons exist (`equipment-desk.tsx`, workshop groups); settlement needs a listing record and there is no hammer reveal. |
| 5 | Hammer estimate explains factors and uncertainty | partial | `noisePct` and gross are returned (`src/farmbench/engine/machinery.ts:1921`) and `get_auction_quote` is inbox text; factor rows are not returned individually. |
| 6 | Passed lot keeps machine; relist fee only on relist | partial | A passed lot keeps the machine and the listing (`tests/unit/engine/enh-slice-13b.test.ts:162`), and a ghost relist charges nothing (`:178`); no passed-lot card exists. |
| 7 | Same seed and choices produce the same hammer | met | The hammer is a seeded pure function (`machinery.ts:1921`); `enh-slice-13b.test.ts:230` derives the gross from the seed and asserts the settlement matches. |
| 8 | Settlement ticket reconciles to hammer minus commission | unmet | No ticket; commission and proceeds exist only in result data. |
| 9 | Bound machine blocked or warned before consignment | partial | The booking board shows bound work orders; the consignment form has no block or warning. |
Notes: deterministic auction engine and a workshop entry point exist; the auction-day surface and ticket do not.

## 50-machine-age-condition-farmer.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool name | partial | EquipmentDesk plus the machine care wizard. |
| 2 | Expensive action has preview and confirmation | met | `repair_machine` is machinery-domain (dry-run) through ActionDialog review/confirm (`action-dialog.tsx:102`). |
| 3 | Result visible and inspectable | partial | Journal only. |
| 4 | Why a machine is worth what it is (hours, age, condition) | partial | The dossier shows condition and engine hours (`machine-dossier.ts:58`, `:200`; `equipment-desk.tsx` dossier); age is not shown. |
| 5 | Repair options show cost versus value gain | partial | Repair preview data carries `costCents`, `valueGainCents` and `netNavCents` (`src/farmbench/tools/registry/machinery-repair.ts:400`) as generic preview details; no comparison table or recommendation. |
| 6 | Repair changes condition and value in card and net worth | partial | The condition gauge updates after the turn; NAV is a Finance-desk number with no machinery bucket. |
| 7 | Depreciation appears as an explained line | unmet | Not projected or rendered anywhere. |
| 8 | Not-worth repair marked; blocked repair explains | partial | `machinePlan` warns when repairing an already-high-condition machine (`game/machine-plan.ts:91`); net-gain not-worth-it is not marked and a blocked repair is only a refusal code. |
Notes: condition and hours are inspectable; depreciation, the repair trade-off and the NAV bucket are not.

## 51-structure-land-sale-farmer.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool name | partial | LandDesk plus sell actions in quick actions. |
| 2 | Expensive action has preview and confirmation | met | `sell_land` (leases) and `sell_structure` (machinery) are dry-runnable through ActionDialog review/confirm (`action-dialog.tsx:102`). |
| 3 | Result visible and inspectable | partial | Journal only. |
| 4 | Parcel opened and valued before selling | partial | The parcel board, table and detail show tenure, rent, owner, expiry, soil and auction hints (`components/game/land-desk.tsx:366`); the engine's parcel quote/basis/net cash (`observe-views.ts:1350`) is not rendered. |
| 5 | Growing crop blocks with reason and a way forward | partial | The block returns the reason plus `enablingTool`/`alternativeEnablingTool` (`src/farmbench/tools/registry/leases.ts:1108`), visible only in preview details; no Harvest/Abandon/Wait card. |
| 6 | Sale posts cash, removes parcel, updates net worth | met | `tests/unit/engine/enh-land-finance.test.ts:60` asserts cash proceeds, parcel removal and `nav.land` 0; the sell action is in the land desk quick actions. |
| 7 | No impossible button; unsellable structures say why | partial | `sell_structure` is offered for any structure and enterprise structures that must retire are refused by code (`tests/unit/engine/enh-energy-structure-sale.test.ts:52`); no held-asset card explains why. |
| 8 | Ticket reconciles and shows capital gain and closing costs | unmet | No settlement ticket; gain and closing costs exist only in tool data. |
Notes: land sale is engine-solid and reachable; the sale sheet, block card and structure state are missing.

## 52-land-auction-farmer.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool name | partial | LandDesk auction table plus the bid action in quick actions. |
| 2 | Expensive action has preview and confirmation | met | `bid_on_land_auction` is leases-domain (dry-run) through ActionDialog review/confirm (`action-dialog.tsx:102`). |
| 3 | Result visible and inspectable | partial | Journal only. |
| 4 | Auction found, read and bid without a tool name | partial | The auctions table shows lot, parcel, status, opening bid and reserve (`land-desk.tsx:563`); there is no listing sheet with soil, income or neighbour interest. |
| 5 | Reserve guidance without revealing the exact reserve | partial | `get_land_auctions` publishes the engine reserve and top neighbour bid (`src/farmbench/tools/registry/land-auctions.ts:236`), but the table also displays the exact reserve; no guidance-range UI. |
| 6 | Win posts cash and records parcel; outbid changes nothing | met | Win adds the parcel/lease and posts cash (`tests/unit/engine/land-auctions-rent-renegotiation.test.ts:110`, `:158`); a loss returns the unchanged state (`land-auctions.ts:463`). |
| 7 | Sealed bid confirmed final before submission | unmet | No sealed-bid summary or finality notice. |
| 8 | Insufficient cash caught before submission | partial | The engine refuses with `INSUFFICIENT_FUNDS` (`land-auctions.ts:585`) and the dry-run preview catches it; no field cap or live budget check. |
| 9 | Result card explains the outcome | unmet | No result card; the outcome is a journal code. |
Notes: auction mechanics and determinism are engine-tested; the board, sealed-bid confirmation and result card are missing.

## 53-solar-wind-electricity-farmer.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool name | partial | Convert/settle are specialist forms; the water desk shows energy records but no Energy hub. |
| 2 | Expensive action has preview and confirmation | met | `convert_field_to_energy`/`settle_energy_contracts` are markets-domain (dry-run) through ActionDialog review/confirm (`action-dialog.tsx:102`). |
| 3 | Result visible and inspectable | partial | Journal only. |
| 4 | Crop income and energy income compared before converting | unmet | No comparison exists anywhere. |
| 5 | Conversion shows capital, annual, payback, decommission | partial | Convert data carries `capitalCents`, `annualRevenueCents`, `paybackYears` and `decommissionLiabilityCents` (`src/farmbench/engine/diversified-enterprises.ts:788`), shown as generic preview details; no dedicated comparison or confirmation card. |
| 6 | Annual payments land in cash on stated dates with a ticket | partial | `settle_energy_contracts` posts `revenueCents` to cash when invoked (`tests/energy-settlement.test.ts`); payments are player-triggered, not dated, and there is no ticket. |
| 7 | UI does not imply weather changes revenue when flat | partial | The engine actually prices solar/wind from the weather regime (`tests/unit/energy-fixes-weather.test.ts:83`); the UI says nothing about energy revenue, so it neither implies a flat payment nor explains the weather link. |
| 8 | Project card tracks cumulative revenue against capital | unmet | No project card exists. |
Notes: conversion and settlement are engine-complete with payback and decommission data; no energy surface renders them.

## 54-net-metering-farmer.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool name | partial | Power tools are specialist actions; the water/equipment desks show energy records but there is no Utilities surface. |
| 2 | Expensive action has preview and confirmation | met | `report_grid_outage`/`refuel_generator` (operations) and `sell_power_export` (markets) are dry-runnable through ActionDialog review/confirm (`action-dialog.tsx:102`). |
| 3 | Result visible and inspectable | partial | Journal only; the power-status read lands in the inbox. |
| 4 | Power state, cost, offline list in one place | partial | `get_power_status` returns grid, generator, fuel, switch, automation power, surplus, tariff and settlement day (`src/farmbench/tools/registry/operations.ts:863`) as inbox text; no Utilities card or single offline list. |
| 5 | Reporting outage and starting generator show consequences and costs | partial | Forms exist; consequences appear only as engine preview details (generator fuel posts on carried nights, `tests/unit/w3-power.test.ts:67`). |
| 6 | Electricity presented as a cost with a real bill | unmet | No electricity bill surface; the market desk lists input prices but no usage, rate, fixed fee or total. |
| 7 | Power-sale panel states the true export situation | partial | `get_power_status` publishes export quote/surplus and `sell_power_export` exists; there is no power-sale panel or no-surplus explainer. |
| 8 | No UI element implies a capability that does not exist | partial | No UI claims net metering, but there is also no honest export panel; export is only a tool button. |
| 9 | Outage leaves a trail of what was offline and how long | unmet | No outage history card; the engine exposes only last-night executions and the current power state. |
Notes: metered export and outage mechanics exist in the engine; the Utilities card, bill and outage trail do not.

## Progress (2026-12-13)

- **Ledger:** no `LEDGER.json` entry for this path (walkthroughs are not in the ledger).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-13-sales-and-markets.md`): market board v2; typed engine-slice cards; contract book (contracts/receivables/negotiation); settlement receipts; buyer cards; sale-flow shell.
- **Still open:**
  - all 18 sub-reports remain open (18 in-progress); the walkthrough's own tables count 21 met, 106 partial and 30 unmet criteria.
  - direct sales are engine-complete (capacity, labour, standing, certification) but have no channel surface.
  - cull quotes and withdrawal clocks are visible on the herd page; the cull decision surface is missing.
  - young-stock sales are generic livestock-product sales; no species product card or grade display.
  - the equipment desk is a strong dossier; the sell/repair decision sheet and NAV bucket are still missing.
  - land sale is engine-solid and reachable; the sale sheet, block card and structure state are missing.
  - auction mechanics and determinism are engine-tested; the board, sealed-bid confirmation and result card are missing.
  - ...and 12 more per-report Notes lines in the walkthrough above.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
