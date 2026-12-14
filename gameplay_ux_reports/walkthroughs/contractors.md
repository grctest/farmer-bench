# Contractor reports - verification walkthrough

> Verification of the 26 `gameplay_ux_reports/plan-prompt/contractors-*.md` acceptance criteria against the current Guided Farm UI, server projection and engine tests. Evidence is cited by file and, where possible, symbol. `met` needs concrete evidence; `partial` names what exists and what is missing; `unmet` means nothing exists.

Shared surfaces referenced below: `src/_astro/src/components/game/contractor-desk.tsx` (ContractorDesk), `src/_astro/src/components/game/contractor-booking-wizard.tsx` (ContractorBookingWizard), `src/_astro/src/components/game/action-dialog.tsx` (ActionDialog), `src/_astro/src/components/common/game-flows.tsx` (ActionWizard, SettlementTicket), `src/_astro/src/game/contractor-plan.ts`, `src/_astro/src/game/crew-plan.ts`, `src/_astro/src/components/game/journal-panel.tsx`, `src/_elysia/app/src/protocol.ts` (ContractorDeskView), `src/_elysia/app/src/sessions/manager.ts#preview`, `src/farmbench/tools/registry/machinery/hire-contractor.ts`, `src/farmbench/engine/contractor-capacity.ts`.

## contractors-01-custom-combine-harvest.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Book a combine crew without JSON/tool name | met | `contractor-desk.tsx` Combine service Book button; `contractor-booking-wizard.tsx` combine_harvest path prefills field/service/week; JSON only in the optional Expert panel of `action-dialog.tsx` |
| 2 | Expensive/irreversible action has preview + confirmation | met | `action-dialog.tsx` Details -> Review -> "Do it"; preview runs `manager.ts#preview` over the dry-runnable hire (machinery domain); `SettlementTicket` estimate in the wizard |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx` TurnsTab/InboxTab; `contractor-desk.tsx` SelectedRecord (Quote vs settled) |
| 4 | Quote curve, peak week, remaining capacity before choosing a week | partial | 8-week quote table with rate/capacity/crew-days and cheapest week in `contractor-desk.tsx`; `crew-plan.ts#contractorQuoteTable` computes cheapestWeek only - no quote curve and no peak-week marker |
| 5 | Total cost and cancellation penalty previewed | met | Wizard settlement ticket + 25% penalty note (`contractor-booking-wizard.tsx`); hire response carries `lockedCostCents`/`cancellationPenaltyCents` (`hire-contractor.ts`) and cancel preview carries `penaltyCents` (`machinery.ts` cancel_contractor_booking) |
| 6 | Harvest settles only on mature stand; player sees grain delivered | partial | `tests/unit/entity-readiness/contractors-custom-combine-harvest.test.ts` CCH-01 (mature cut, immature defers with notice, no charge); player only sees an inbox notice - no grain-delivery/settlement card |
| 7 | Ledger posts once and settlement reconciles cost with grain value | partial | CCH-01 asserts one posting and cash delta; no cost-vs-grain reconciliation view (`SelectedRecord` only shows quote vs settled) |
| 8 | Standing changes (+2/-3) and capacity multiplier explained | partial | CCH-06 and CCH-07/CCH-08 test standing and capacity adjustment; wizard shows only the standing band/score - no +2/-3 or multiplier explanation anywhere |
| 9 | Every refusal names cause and next valid action | partial | `hire-contractor.ts` refusals carry `nextAvailableWeek`, `validServices`, `enablingTool`; `language.ts#explainCode` gives generic code text ("Contactor unavailable.") and only inbox text carries the next tool |
| 10 | Peak-week scarcity is a lesson, not a dead end | partial | Next-week-with-capacity hint in `contractor-desk.tsx` and `hire-contractor.ts`; no peak-week marker or scarcity lesson |
Notes: Desk, wizard and preview/confirm loop are real; the quote curve, maturity display, settlement reconciliation and standing math are missing.

## contractors-02-custom-spraying.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON/tool name | met | `contractor-booking-wizard.tsx` includes spraying; structured form in `action-dialog.tsx` |
| 2 | Expensive/irreversible action has preview + confirmation | met | `action-dialog.tsx` Review + confirm; `manager.ts#preview` dry run |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx`; records via office/records dialogs |
| 4 | Understand that hiring a crew does not spray the field | partial | No UI copy saying a booking does not spray; `hire-contractor.ts` description documents capacity-only booked spraying and returns `enablingTool: spray_field`; wizard only says the engine quotes at booking and settles on completion |
| 5 | "Apply spray" task always visible and linked after booking | partial | `action-catalog.ts` Spray a field (`spray_field`) exists in crop actions, but no post-booking task or link from the booking |
| 6 | Label, PHI/REI, weather and pollinator gates explained before submission | partial | `crop-desk.tsx` shows PHI/REI/buffer label checks; `pest-triage-wizard.tsx` warns during bloom; no weather/wind/humidity pre-check in the spray dialog |
| 7 | Cost posts once; settlement shows the application | partial | `tests/unit/entity-readiness/contractors-custom-spraying.test.ts` CS-01 settles once; no settlement card showing the application - journal/inbox text only |
| 8 | Quote, total and cancellation penalty previewed | met | Wizard week quote/capacity, settlement estimate and 25% note; Review details carry locked cost and penalty |
| 9 | Every block names exact gate and next action | partial | Engine refusals carry `enablingTool`; UI code text is generic (`language.ts`) |
| 10 | Standing changes shown; capacity multiplier explained | partial | Contractors-custom-spraying.test.ts CS-04/CS-05 test standing and adjusted capacity; UI shows band only, no +2/-3 or multiplier |
Notes: Spraying is one of the four wizard services; the booking/application distinction and gate previews are not surfaced.

## contractors-03-custom-hauling.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON/tool name | partial | Hauling service card exists, but no wizard entry and `service` is a free-text field in `action-dialog.tsx` |
| 2 | Expensive/irreversible action has preview + confirmation | met | `action-dialog.tsx` Review + confirm; dry-run preview details |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx`; `contractor-desk.tsx` Bookings/SelectedRecord |
| 4 | Explain hiring a haul crew vs delivering grain | partial | `hire-contractor.ts` returns `recordedOnly`/`nextEnablingTool`; no UI explanation and the desk blurb says "Field grain moved to storage" |
| 5 | Recorded-only warning on service card and at confirmation | unmet | `contractor-desk.tsx` blurb "Field grain moved to storage"; no recorded-only warning in the wizard or dialog |
| 6 | Haul booking posts cost/crew-days, changes no bin stock/inventory/receivable | met | `tests/contractor-hire-recorded-only.test.ts` "haul and trucking hires move no grain and charge once"; contractors-custom-hauling.test.ts CH-04/CH-13 |
| 7 | Delivery is a separate, complete flow that moves grain and posts freight | met | `action-catalog.ts` schedule_delivery/haul_load/settle_elevator; `haul-settle-wizard.tsx` + `settlement-desk.tsx` |
| 8 | Reconciliation shows crew cost beside real delivery revenue | unmet | `settlement-desk.tsx` reconciles the elevator ticket only (`ticket-reconcile.ts`); no crew-cost-vs-revenue view |
| 9 | Quote, total and cancellation penalty previewed | met | Wizard/quote table for supported services; Review details carry locked cost and penalty; cancel preview penalty |
| 10 | No UI copy or badge implies a haul booking delivered grain | unmet | `contractor-desk.tsx` Hauling blurb "Field grain moved to storage." implies delivery |
| 11 | Cancelled booking leaves no phantom delivery | met | contractors-custom-hauling.test.ts CH-03/CH-07 (cancellation forfeits standing, no honour later); recorded-only booking moves no grain |
Notes: The recorded-only engine contract is solid; the UI actively implies grain movement and has no reconciliation.

## contractors-04-tile-drainage-installer.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON/tool name | partial | Tile drainage service card exists, but no wizard entry and `service` is free text ("tiling") |
| 2 | Expensive/irreversible action has preview + confirmation | met | `action-dialog.tsx` Review + confirm; dry-run preview |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx`; `contractor-desk.tsx` bookings; water desk records |
| 4 | Waterlogged field to booked tile crew in two clicks plus wizard | unmet | No standing-water field alert or "Fix drainage" verb; no drainage overlay on `farm-board.tsx`; no tile crew card |
| 5 | 8-week quote strip and remaining crew-days visible | unmet | Tiling is absent from `ContractorDeskView` quotes (`protocol.ts`; `observation.ts#contractorView` maps only spraying/combineHarvest/till/drill), the quote table and the wizard |
| 6 | Confirmation shows field, acres, week, crew-days, total, 25% penalty | met | Hire preview details expose `fieldId`, `acres`, `weekIndex`, `crewDays`, `lockedCostCents`, `cancellationPenaltyCents` (`hire-contractor.ts` booking data; `manager.ts#preview`) |
| 7 | Field drainage state visibly changes; expense in journal/inbox | partial | `contractors-tile-drainage-installer.test.ts` TDI-C1 installs tile and drains soil water; expense appears in journal/inbox, but there is no field drainage state display beyond generic water-desk records |
| 8 | Storm blowout/blocked outlet is an actionable alert | met | `observe-alerts.ts` tile blowout alert with `enablingTool: repair_tile`; `water-desk.tsx` shows outlet blocked; alerts tab renders it |
| 9 | Paying more never adds crew-days; standing changes capacity only | met | TDI-H3, CT-09, CCH-06 (standing capped by physical pool); `contractor-quote.test.ts` above-quote offer ignored |
| 10 | Full week explains itself and offers next week with capacity | partial | `contractor-desk.tsx` next-week-with-capacity line and refusal `nextAvailableWeek`; no direct rebook action |
| 11 | Cancelling previews penalty and standing, then reflects both | partial | Cancel dry run exposes `penaltyCents` only; standing change is not previewed or displayed after cancel |
Notes: Tiling has strong engine coverage but no quote/wizard surface; the waterlogging entry point and post-cancel standing are missing.

## contractors-05-custom-baling.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON/tool name | partial | Baling service card exists, no wizard entry, free-text `service` |
| 2 | Expensive/irreversible action has preview + confirmation | met | `action-dialog.tsx` Review + confirm; dry-run preview |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx`; `contractor-desk.tsx` |
| 4 | Bale a cut field and find stored bales without a tool name | partial | `manage_forage` is a generic specialist action; bales surface in storage/inventory desks, but no baling hand-off |
| 5 | Booking preview states curing/hay quality is the farmer's risk | partial | The risk text is in the post-booking alert (`observe-alerts.ts`; contractors-custom-baling.test.ts CB-04 asserts "curing/moisture risk"), not in the booking preview |
| 6 | Wet-swath booking produces an explained quality outcome | partial | `tests/unit/engine/forage.test.ts` "curing is deterministic and rain leaves a visible quality mark"; no explained outcome in the booking UI |
| 7 | Result in journal, bale report and Holdings, inspectable | partial | CB-04 exposes the recorded-only cost; no bale-quality report or stored-forage link |
| 8 | Full week offers next available week | partial | `contractor-desk.tsx` next-week line; no direct action |
| 9 | Cancelling previews penalty/standing, no phantom bales or charge | partial | CB-06/CB-02 test expiry/cancel penalty once; cancel preview shows penalty only, no standing |
| 10 | Crew quote cannot be raised to manufacture crew-days | met | CB-07: a high offer changes neither rate, crew-days nor penalty; `hire-contractor.ts` ignores over-market offers |
Notes: Engine seams (recorded-only, penalty, capacity) are tested; the baling-specific quality and hand-off surfaces are not built.

## contractors-06-custom-trucking.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON/tool name | partial | Trucking service card exists, no wizard entry, free-text `service` |
| 2 | Expensive/irreversible action has preview + confirmation | met | `action-dialog.tsx` Review + confirm; dry-run preview |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx`; `contractor-desk.tsx` |
| 4 | Book trucking crew, then complete delivery without confusing the two | partial | `haul-settle-wizard.tsx` delivery flow exists, but no shared context with the crew booking |
| 5 | UI states crew does not move grain or waive driver rules | unmet | `contractor-desk.tsx` blurb "Long-distance delivery trucks."; no such statement in the dialog |
| 6 | Delivery changes bin stock and posts freight/receivable once | met | Delivery flow (`haul-settle-wizard.tsx`, `settlement-desk.tsx`, `action-catalog.ts` haul_load/settle_elevator) with engine haul tests; recorded-only crew test `tests/contractor-hire-recorded-only.test.ts` |
| 7 | Blocked delivery explains driver/axle rule and offers next action | partial | `contractors-custom-trucking.test.ts` CT-17 axle gate; UI shows the error code without a driver/axle explanation |
| 8 | Journal links crew cost to later freight | unmet | No link or reconciliation; journal entries are separate |
| 9 | Cancelling shows penalty/standing, no phantom delivery | met | CT-04/CT-10 cancellation standing; recorded-only booking moves no grain (`contractor-hire-recorded-only.test.ts`) |
| 10 | Trucking crew visibly distinct from elevator delivery and hauling | partial | Separate service rows for Hauling/Trucking and a settlement desk exist, but no explanation of the distinction |
Notes: Delivery is complete; the crew-vs-delivery distinction and cost linkage are not surfaced.

## contractors-07-custom-tillage.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON/tool name | met | `contractor-booking-wizard.tsx` includes tillage |
| 2 | Expensive/irreversible action has preview + confirmation | met | `action-dialog.tsx` Review + confirm; dry-run preview |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx`; `contractor-desk.tsx` |
| 4 | Unready field to tilled, plantable field without a tool name | partial | Till wizard books the crew, but there is no seedbed-readiness card or tillage board entry |
| 5 | No-till field refuses before cost with a path to change the plan | partial | `contractors-custom-tillage.test.ts` CT-01 refuses no-till without posting cash; UI shows a generic refusal with no plan-change path |
| 6 | Quote strip, crew-days and total visible before confirming | met | Till appears in `crew-plan.ts#contractorQuoteTable` and the wizard week list (rate, capacity, crew-days) with a settlement estimate |
| 7 | Till changes residue/seedbed state and is reported | partial | CT-01 completes a real till pass; no residue/seedbed report in the UI |
| 8 | Wet or frozen ground blocked with a clear next step | partial | CT-03 frozen field refuses and due booking defers; UI surfaces only the code |
| 9 | Cancelling previews penalty/standing, no charge or field effect | partial | CT-02 charges 25% and -3; preview shows penalty only, no standing; no field effect |
| 10 | Expense appears once and reconciles with cash | met | CT-14 locked cost charged once; ledger balance assertions |
Notes: Tillage is the best-covered contractor service; recovery paths and field-state reporting remain UI gaps.

## contractors-08-custom-planting.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON/tool name | partial | Planting service card exists, no wizard entry (`plant`), free-text `service`; plant_field is a separate action |
| 2 | Expensive/irreversible action has preview + confirmation | met | `action-dialog.tsx` Review + confirm; dry-run preview |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx`; `contractor-desk.tsx` |
| 4 | Book planting crew then plant without guessing it is two steps | partial | No hand-off card; `plant_field` exists in the crop catalog but is not linked to the booking |
| 5 | UI rejects immediate use and names the planting action | partial | `hire-contractor.ts` rejects immediate plant and names `plant_field`; the UI shows only the generic code |
| 6 | Seed and soil temperature visible before planting | partial | `entity-choices.ts#fieldChoices` reads `soilTemperatureC`, but the wizard renders only crop and acres; no seed readout |
| 7 | Stand report and two cost lines in the journal after planting | partial | Crop desk shows stands; crew and seed costs are separate journal entries without reconciliation |
| 8 | Booking with no seed or cold soil remains recoverable | partial | CP-07/CP-12 keep refusals non-destructive; the UI has no guided recovery |
| 9 | Cancelling previews penalty/standing, seed untouched | partial | CP-05 forfeits 25% and -3; preview shows penalty only; seed untouched is engine-tested |
| 10 | Paying more cannot add crew-days | met | CP-03/CP-10: over-market offers cannot mint cash or capacity |
Notes: The two-step book-then-plant contract is engine-tested but not taught or linked in the UI.

## contractors-09-custom-drilling.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON/tool name | met | `contractor-booking-wizard.tsx` includes drilling |
| 2 | Expensive/irreversible action has preview + confirmation | met | `action-dialog.tsx` Review + confirm; dry-run preview |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx`; `contractor-desk.tsx` |
| 4 | Tell drilling from planting and justify the cheaper service | partial | Service blurbs differ ("Seed drilled in tight rows." vs contractor planter), but there is no comparison surface |
| 5 | Booking then drilling is two clear steps, hand-off never lost | partial | CD-01 binds and completes the plant; the UI has no hand-off card |
| 6 | Smaller crew pool visible as remaining crew-days before booking | met | Drill appears in `contractorQuoteTable` (crew days column) and the wizard week list (`availableCrewDays`) |
| 7 | Seed and soil temperature gate drilling with plain-language messages | partial | Engine gates exist; UI shows generic codes and does not render `soilTemperatureC` |
| 8 | Stand report and both cost lines inspectable | partial | CP/CD tests separate crew and seed; no reconciled view |
| 9 | Full week offers next available week across the scan | met | `hire-contractor.ts#nextAvailableWeekForService` scans 8 weeks; `contractor-desk.tsx` shows next week with capacity |
| 10 | Cancelling previews penalty/standing, seed intact | partial | CD-02/CD-06 tests; preview shows penalty only, no standing |
Notes: Drilling has the wizard and the crew-day/next-week surfaces; the planting distinction and hand-off are missing.

## contractors-10-veterinarian.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON/tool name | partial | Consult/procedure are generic specialist actions in `action-dialog.tsx`; no health card or clinic panel |
| 2 | Expensive/irreversible action has preview + confirmation | partial | `action-dialog.tsx` Review + confirm exists; consultation tools are domain `observe` (`consultation.ts`) so they are not dry-runnable and Review shows `DRY_RUN_UNSUPPORTED` |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx`; herd records in animals desk |
| 4 | Get a vet reply, then run a procedure without confusing the two | partial | Separate consult and procedure tools exist, but no UI separates advice from effect |
| 5 | Reply changes no health; procedure does | partial | `contractors-veterinarian.test.ts` VET-03/VET-04 persist procedure outcomes and scripts; no explicit reply-vs-procedure health display |
| 6 | Healthy herd refused with a helpful next step | unmet | No test or UI evidence of a healthy-herd refusal with a next step |
| 7 | Every procedure shows price, requirements, effect before confirmation | partial | VET-03 procedure-specific script requirement; generic form plus dry-run details, no procedure sheet |
| 8 | Fees post once; journal and professional-fee ledger line | partial | VET-01/VET-04 fee once; journal details show the fee, no professional-fee ledger view |
| 9 | Pending consult, reply day, CONSULT REPLY READY notice inspectable | partial | VET-02 alert publishes reply day, budget and next tool; rendered as alert text only, no consult card |
| 10 | Budget/script rejections charge nothing and explain the fix | met | VET-02 (insufficient cash), VET-03 (script), VET-05 (no livestock) engine tests |
| 11 | Euthanasia cannot be a single casual tap | partial | `euthanize_livestock` is reachable through the generic form; Review is a second step but there is no named heavy confirmation |
| 12 | Vet standing visible and survives the season | partial | VET-01 persists and prices standing; no standing panel in the UI |
Notes: Vet engine seams are tested; the clinic UI, procedure sheet and consult card do not exist.

## contractors-11-crop-consultant-agronomist.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON/tool name | partial | Consult is a generic specialist action; no crop health card or "Ask an agronomist" verb |
| 2 | Expensive/irreversible action has preview + confirmation | partial | `action-dialog.tsx` Review + confirm exists; consultation tools are domain `observe` (`consultation.ts`) so Review shows `DRY_RUN_UNSUPPORTED` |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx`; crop records |
| 4 | Scout, consult, then treat or decline with the reason recorded | partial | `scout_field` and consult exist; no recorded reason for treating/declining in the UI |
| 5 | Reply changes no crop state; conflict visible before acting | partial | AGRO-004 names the real gated tool; AGRO-005 alerts disclose conflict, but only as text with no pre-action conflict badge |
| 6 | Low-confidence/conflicted reply steers to a second opinion | partial | AGRO-001 second opinion clears the hold; UI does not steer |
| 7 | Spray/fertilise shows label, PHI/REI, cost and confirmation | partial | `crop-desk.tsx` label checks and `pest-triage-wizard.tsx` bloom warning; no PHI dates, pollinator or total cost in the spray dialog |
| 8 | Fee posts once; treatment cost posts separately | partial | AGRO-002 fee/standing; treatment is a separate tool call, no ledger view |
| 9 | Specialist and info-source surfaces show consistent price and bias | partial | AGRO-008 staleness vs reply latency; info desk is generic, no comparison |
| 10 | Out-of-scope and budget rejections charge nothing, name specialist | partial | AGRO-006 redirect and no-charge tests; UI shows generic codes |
| 11 | Pending consult and due day inspectable | partial | AGRO-005 alert carries reply day/budget/quality/conflict; alert text only |
Notes: Advice engine is well tested; conflict, confidence and gated-treatment surfaces are missing from the UI.

## contractors-12-nutritionist.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON/tool name | partial | Consult is a generic specialist action; no nutrition card |
| 2 | Expensive/irreversible action has preview + confirmation | partial | `action-dialog.tsx` Review + confirm exists; consultation tools are domain `observe` (`consultation.ts`) so Review shows `DRY_RUN_UNSUPPORTED` |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx`; herd records |
| 4 | Consult, preview ration change, apply or reject with recorded reason | partial | Engine supports apply/reject (NUT-001); no ration preview or recorded-reason UI |
| 5 | Advice alone never changes FCR, feed or herd state | met | NUT-001: only a resolved reply applied changes the ration; unresolved/repeat applications do not mutate |
| 6 | Conflict visible before accepting a product recommendation | partial | NUT-002 flags the conflict in the reply; inbox text only |
| 7 | Unsafe copper ration blocked with numbers regardless of advice | met | NUT-001 copper-unsafe mineral rejected before mutation; `tests/ration-copper-safety.test.ts` |
| 8 | Feed cost and inventory update exactly once after applying | met | NUT-001 feed value changes once, fee not recharged |
| 9 | Pending consult, due day and reply notice inspectable | partial | NUT-005 alerts name enabling tool and reply context; no consult card |
| 10 | Budget and out-of-scope rejections charge nothing | met | NUT-003/NUT-004 engine tests |
| 11 | Cancellation shows standing and fee consequences first | partial | Consult cancellation exists; no standing/fee consequence preview |
Notes: Ration safety is enforced and tested; the nutrition UI is a generic form plus inbox text.

## contractors-13-accountant.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON/tool name | partial | Finance quick actions (`finance-desk.tsx`) include tax/consult; no tax desk or package checklist |
| 2 | Expensive/irreversible action has preview + confirmation | partial | `action-dialog.tsx` Review + confirm exists; accountant consults run through domain `observe` (`consultation.ts`) so they are not dry-runnable (tax/payable tools in finance are) |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx`; finance records |
| 4 | Engage, wait five days, apply election, attach projection | partial | F-01 persists a projection deliverable and F-02 publishes lag; no attach/package UI |
| 5 | Fee posts once; duplicate request does not double-bill | met | F-05 request-key dedupe and cancellation refund tests |
| 6 | Reply day and lender deadline visible before committing | partial | F-02 status publishes lag; lender deadline appears in finance obligations, not beside the engagement |
| 7 | Late engagement warned; stale projection marked | partial | F-03 rejects foreign/stale projection markers; no late warning or stale badge in the UI |
| 8 | Election cards explain trade-offs with dollar impacts | partial | `set_tax_election` is a generic form; no election cards |
| 9 | Projection inspectable as document and table | partial | F-01 deliverable exists; no document/table viewer |
| 10 | Failed/cancelled engagements leave cash and NAV intact | met | F-05 cancel refunds; F-08 rejection leaves state unchanged |
| 11 | No hidden machine, worker, field or herd dependency implied | met | F-01/F-08 run on finance-only state with no such dependency |
Notes: The projection artifact and dedupe are engine-tested; the tax/package UI is absent.

## contractors-14-lawyer.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON/tool name | partial | Lawyer consult is a generic specialist action; no contracts inbox |
| 2 | Expensive/irreversible action has preview + confirmation | partial | `action-dialog.tsx` Review + confirm exists; consultation tools are domain `observe` (`consultation.ts`) so Review shows `DRY_RUN_UNSUPPORTED` |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx`; records |
| 4 | Send a contract for review and understand the verdict | partial | Review tool exists; verdict is plain inbox text with no headline or clause flags |
| 5 | Six-day lag and contract deadline compared before paying | partial | LAW-02 status publishes economics and lag; no side-by-side deadline view |
| 6 | Do-not-sign verdict changes what the player can do next | partial | LAW-01 adverse review holds a real sale gate; the UI only shows the error code |
| 7 | Lien blocks a sale until released, with a clear path | partial | `contractors-farm-lender.test.ts` FL-06 lien gate; no lien banner or release path in the UI |
| 8 | $300 fee posts once and appears in the journal | met | LAW-02/LAW-03 fee once; journal details show the amount |
| 9 | Duplicate request does not double-charge | met | LAW-05 replay rejected |
| 10 | Lawyer standing effect stated honestly, not faked | partial | LAW-07: no standing move and no conflict; the UI does not state it |
| 11 | Cancelled or failed reviews leave cash and NAV intact | met | LAW-03/LAW-04 tests |
Notes: The sale-gate and fee contract is tested; contract-review comprehension is not built.

## contractors-15-union-representative.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON/tool name | partial | `consult_union_rep` is a generic specialist action; `people-desk.tsx` has no representation section |
| 2 | Expensive/irreversible action has preview + confirmation | partial | `action-dialog.tsx` Review + confirm exists; `consult_union_rep` is domain `observe` (`consultation.ts`) so Review shows `DRY_RUN_UNSUPPORTED` |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx`; workforce records |
| 4 | Consult, read advice, then make or decline a wage change | partial | Consult and payroll tools exist; no labour plan |
| 5 | Advice alone changes no wage or condition | met | H-2: low-confidence advice blocks payroll, high-confidence permits it; advice itself changes nothing |
| 6 | $50 fee posts once; one-night lag visible | partial | H-1 fee once and H-3 status economics; no lag display |
| 7 | Applying a change shows cost before confirmation and updates payroll once | partial | Payroll tool is generic; no before/after cost preview |
| 8 | Rep standing effect stated honestly | partial | H-3 status economics; no standing display |
| 9 | Out-of-scope, duplicate, no-cash paths specific and charge nothing wrongly | met | H-1/M-1 engine tests |
| 10 | Pending consult and reply night inspectable | partial | L-2 arrivalDay follows the record id; no pending card |
Notes: The advice-gate engine is tested; the labour plan and representation UI are missing.

## contractors-16-beekeeper-pollination-contract.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON/tool name | partial | `manage_bees` is a generic specialist action; no pollination panel |
| 2 | Expensive/irreversible action has preview + confirmation | met | `action-dialog.tsx` Review + confirm; apiary tools dry-runnable |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx`; apiary records |
| 4 | Rent hives for a blooming field without reading an offer ID format | partial | Offers arrive as raw inbox text with ids; no offer cards |
| 5 | Per-hive fee, hive count and total shown before accepting | partial | BP-06 sizes offers per acre in the engine; no per-hive preview UI |
| 6 | Capacity reflects living colonies and cannot be exceeded | met | BP-02 rented colonies credit only the contracted field; farm pool excludes them |
| 7 | One contract per field per year, helpful message | met | BP-01/BP-07 enforce season/window and return the fresh offer id (BP-09) |
| 8 | Bloom-confidence label visible before acceptance and recorded at settlement | partial | BP-04 offer risk survives accept/settlement/inspection; no label in the UI |
| 9 | On-farm hive contribution visibly drops while colonies are rented | partial | BP-02 engine behavior; no contribution display |
| 10 | Spraying a blooming field with hives nearby warns before confirmation | partial | `pest-triage-wizard.tsx` warns on bloom + hives, but it is not tied to rented colonies or the spray confirmation |
| 11 | Fee posts once, inspectable in contract and journal, counts in NAV | partial | BP-03 settlement posts buyer cost/expense; journal shows it, no contract inspector |
| 12 | Cancelled contract returns colonies and leaves no phantom charge | met | BP-05 cancel before window releases colonies with no fee |
Notes: Colony accounting is tested; offer cards, bloom confidence and contract inspection are missing.

## contractors-17-farm-lender.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON/tool name | partial | Lender actions appear as finance quick actions; no package wizard |
| 2 | Expensive/irreversible action has preview + confirmation | met | `action-dialog.tsx` Review + confirm; finance tools dry-runnable |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx`; `finance-desk.tsx` Loans/Collateral/Covenants/Policies |
| 4 | File a package in the window and see terms change | partial | FL-03 persists filed terms; finance desk shows loan terms, but no filing flow or before/after view |
| 5 | Six documents and sources visible, missing items marked | unmet | No package checklist anywhere; documents are a tool argument only |
| 6 | Incomplete package shows 80% limit and +1 spread before/after | partial | FL-03/FL-04 persist terms from the engine; only raw details are shown |
| 7 | Day-306 check lists each covenant result and waiver fee | partial | `finance-desk.tsx` Covenants table shows threshold/actual/status/days; no day-306 card or waiver fee |
| 8 | Pledged asset cannot be sold until lien released, path clear | partial | FL-06 lien gate tested; Collateral table shows liens, no release path |
| 9 | Guarantee quote shows fee, rate discount and break-even | partial | Guarantee arguments exist (FL-14); no quote or break-even UI |
| 10 | Standing bands move on real events and are visible | partial | FL-03 RESTRICTED band tightens terms; no standing display |
| 11 | Fees and spreads post once and survive the year boundary | met | FL-03 nightly spread test; FL-11 year-scoped persisted terms |
| 12 | Denial, returned payment, supplier hold each have a recovery path | partial | FL-01 rejection codes and FL-07 paid reinstatement; UI messages are generic |
Notes: Finance desk exposes real loan/covenant/collateral tables; the package checklist, guarantee math and lien release path are missing.

## contractors-18-insurance-adjuster.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON/tool name | partial | `insurance-claim-wizard.tsx` covers claims; enrollment is a finance quick action |
| 2 | Expensive/irreversible action has preview + confirmation | partial | Wizard Policy -> Incident -> Review and `action-dialog.tsx` Review + confirm exist, but insurance tools are domain `insurance` (`insurance.ts`) which is not dry-runnable, so the Review has no engine preview |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx`; `finance-desk.tsx` Policies |
| 4 | Enroll before deadline and file within 72 hours without a tool name | partial | IA-13 clock-backed notice dates; no countdown surface |
| 5 | Notice, hold and appeal clocks visible at every step | partial | IA-04/IA-06 status publishes deadlines; the deadlines tab is generic |
| 6 | Late notice labelled honestly with remaining options | partial | IA-13 rejects backdated notices; no honest label or options in the UI |
| 7 | Prevented planting accepts only eligible events and explains the rest | partial | IA-03 once-per-event tests; no eligibility picker |
| 8 | Four appeal outcomes distinguishable; evidence can change the result | partial | IA-04/IA-15 outcomes and evidence tests; only inbox text |
| 9 | Indemnity posts once to cash and NAV, premium line visible | partial | IA-12/IA-14 engine tests; Policies table shows premiums, no settlement card |
| 10 | Blocked claim names reason and fix | partial | Engine codes; UI shows generic code text |
| 11 | Claim remains inspectable after settlement | partial | Policies/records tables list claims; no claim detail card |
Notes: The claim wizard and engine rules exist; clocks, outcomes and settlement explanation are text-only.

## contractors-19-certification-auditor.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON/tool name | partial | `certification-desk.tsx` + `program-application-wizard.tsx` cover application; no audit/records binder |
| 2 | Expensive/irreversible action has preview + confirmation | partial | Program -> Acres -> Review and `action-dialog.tsx` Review + confirm exist, but certification tools are domain `certification` (`certification.ts`) which is not dry-runnable, so Review has no engine preview |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx`; `certification-desk.tsx` records and selected record |
| 4 | Compare programs and explain longer-but-pays-more | partial | Records show status/scope/premium, but no comparison table with transition years, cost and premium |
| 5 | Enrolling posts per-acre cost once and starts a visible transition | partial | `contractors-certification-auditor.test.ts` CA-04 prorates premium to acres and CA-11 publishes the transition deadline; no transition timeline in the UI |
| 6 | No bookable inspector; UI explains seeded audits honestly | partial | No inspector tool exists; the certification desk does not explain seeded audits |
| 7 | Incomplete record visibly fails an audit with the exact gap | partial | CA-03 record gate; no audit result card naming the failed record |
| 8 | False premium claim leads to suspension, not silent cash | partial | CA-01 night audit suspends and CA-08 posts a deterministic fine; no suspension banner |
| 9 | Reinstatement possible through a clear fix-and-explain flow | partial | CA-06 reinstatement deadline names the enabling tool; no reinstatement flow UI |
| 10 | Certified sale pays premium only with a valid certificate | partial | CA-02/CA-07 sale handlers commit certification only on accepted sales; market UI does not split base price from premium |
| 11 | Transition memory persists across years for long programs | partial | CA-06/CA-11 use certifiedAt and lapsed-suspension dates; no explicit multi-year transition test or display |
Notes: The certification engine has deep test coverage; the UI is a record hub plus an application wizard, without audit/suspension explanation.

## contractors-20-field-verification-inspector.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON/tool name | partial | `verify_work` is a generic specialist action; no work-order verify card |
| 2 | Expensive/irreversible action has preview + confirmation | met | `action-dialog.tsx` Review + confirm; dry-run preview |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx`; work-order records |
| 4 | Verify a finished job and understand the eight check kinds | partial | FVI-09 schema enumerates the eight kinds; no UI explanation of them |
| 5 | Readiness gates shown before running; failure is specific | partial | FVI-04 incomplete-work-order guard; the UI shows only the code |
| 6 | Issue shows rework hours and clears only after a clean record | met | FVI-07/FVI-08: a passing recheck supersedes the ISSUE; failing recheck keeps it |
| 7 | $50 credit unavailable until every gate is clean | met | FVI-01: 0 -> 5000 transition posts one cash entry; later clean checks never re-pay |
| 8 | Ecosystem credits refused without operations-log evidence | met | FVI-06 chain-duty gate and FVI-11 field-scoped evidence tests |
| 9 | Result and credit appear in journal and can be inspected later | partial | FVI-05 status surface; journal shows the result, no verification history card |
| 10 | Repeated checks do not stack credits | met | FVI-01 "later clean checks never re-post or re-pay" |
| 11 | No check changes crop or livestock state directly | partial | FVI-02/FVI-03 read persisted state; no explicit test of non-mutation |
Notes: Inspector engine invariants are tested; the eight-kind checklist and rework tracker UI are missing.

## contractors-21-food-safety-residue-lab.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON/tool name | partial | `run_residue_test` is a generic specialist action; no residue panel |
| 2 | Expensive/irreversible action has preview + confirmation | partial | `action-dialog.tsx` Review + confirm exists; `run_residue_test` is domain `observe` (`food-safety-residue-lab.ts`) so Review shows `DRY_RUN_UNSUPPORTED` |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx`; lot records |
| 4 | Treat, see withdrawal clock, wait, test, sell a clean lot | partial | Animals desk shows withdrawal and `run_residue_test` exists; no guided flow |
| 5 | Milk-discard and meat-withdrawal windows visible before/after treatment | partial | FSL-04/FSL-05 product-matched withdrawal previews; no discard/window bars in the UI |
| 6 | Selling during withdrawal or with a positive screen is refused | met | FSL-01/FSL-02 reject sales during withdrawal or with a contaminated lot |
| 7 | Positive screen rejects milk, posts fine, offers disposal path | partial | FSL-03 posts one fine and a violation row; no disposal path UI |
| 8 | Missing traceability link blocks sale and names the gap | met | FSL-07 raw-lot lineage gate |
| 9 | Apiary block prevents honey sales until resolved | met | FSL-06 apiary residue block |
| 10 | Every sale outlet enforces the same gate | met | FSL-06 "the market sale outlet reports the same residue code" |
| 11 | Test fees and fines post once and are inspectable | met | FSL-01/FSL-03 once-only postings; journal details show them |
Notes: Residue gates are comprehensively tested; the treatment/withdrawal/disposal UI is generic.

## contractors-22-equipment-dealer.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON/tool name | partial | `shop-dialog.tsx` opens a generic schema form; no machine cards or order list |
| 2 | Expensive/irreversible action has preview + confirmation | met | `action-dialog.tsx` Review + confirm; machinery tools dry-runnable |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx`; `equipment-desk.tsx` machines |
| 4 | Advice shows accuracy, bias, seller conflict and cost before requested | partial | ED-02/ED-04 stamp recommendation and seller conflict; `get_advice` is not dry-runnable, so no pre-request preview |
| 5 | Loan preview shows payment, term and total interest before ordering | partial | ED-01 financing terms in the engine; no loan preview UI |
| 6 | Delivery that misses the work window is warned with a contractor alternative | partial | ED-06 lead times are discoverable; no work-window warning or contractor alternative |
| 7 | Auction, relist and repair fees shown before charged | partial | ED-10 auction preview; shop form does not itemize fees |
Notes: Dealer engine seams are tested; the shop remains a generic form without comparison or financing preview.

## contractors-23-market-analyst.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON/tool name | partial | Advice is a generic specialist action in `info-desk.tsx`; no advisor tray |
| 2 | Expensive/irreversible action has preview + confirmation | partial | Confirmation exists, but `get_advice` lives in the observe domain and is not dry-runnable, so Review cannot preview fee or lag |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx` inbox |
| 4 | Paid analyst comparable with free sources on cost, wait, usefulness | partial | MA-08 publishes calibrated bands and the waiver; no source comparison UI |
| 5 | Fee and one-day lag shown before request and charged once | partial | MA-02/MA-03 charge on delivery and dedupe same-day reads; no pre-request fee/lag display |
| 6 | Report labeled forecast with confidence band; stale cannot be applied | partial | MA-02/MA-04 engine bands and stale rejection; inbox is raw text without a freshness chip |
| 7 | Marketing journal shows whether advice beat the price | partial | No outcome journal linking advice to later prices |
Notes: Signal delivery is tested; the advisor and forecast-labelling surfaces are missing.

## contractors-24-paid-weather-service.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON/tool name | partial | Weather advice is a generic specialist action; `info-desk.tsx` shows forecast data |
| 2 | Expensive/irreversible action has preview + confirmation | partial | Confirmation exists, but `get_advice` is not dry-runnable, so no fee/lag preview |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx` inbox |
| 4 | Three sources comparable on cost, lag and accuracy | partial | No comparison surface; PWS-05/PWS-06 source-scoped fidelity is engine-only |
| 5 | Fee, zero lag and three-day freshness shown before subscribing | partial | PWS-02/PWS-14 persist issued/expiry dates; no pre-subscribe display |
| 6 | Frost/storm alert names affected fields and a recommended action | partial | PWS-03 frost read attribution; alerts are generic message + enabling tool, no field list |
| 7 | Stale forecast cannot be used as fresh; journal shows forecast vs observed | partial | PWS-02 stale read rejection; no weather journal |
Notes: Forecast fidelity is tested; subscription state and forecast-vs-observed feedback are missing.

## contractors-25-neighbour-coffee.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON/tool name | partial | `trade_with_neighbour` is a generic specialist action; `neighbours-desk.tsx` has no advisor card |
| 2 | Expensive/irreversible action has preview + confirmation | partial | Confirmation exists, but `get_advice` is not dry-runnable; no preview of owner-hours/day |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx` inbox |
| 4 | Player sees coffee advice is free in cash but costs owner-hours and a day | partial | Owner-hours are not in the web protocol (`protocol.ts` SessionView/TurnContext), so the cost cannot be displayed |
| 5 | Advice clearly informal with a reliability hint | partial | Inbox text only; no reliability hint |
| 6 | Compare tray weighs it against other sources | unmet | No compare tray exists |
| 7 | Duplicate reads never charge twice; journal records which sources were right | partial | Engine dedupe only; no source-accuracy journal |
Notes: The defining owner-hour cost cannot appear until the protocol carries it.

## contractors-26-extension-bulletin.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON/tool name | partial | Advice is a generic specialist action in `info-desk.tsx`; no advisor tray |
| 2 | Expensive/irreversible action has preview + confirmation | partial | Confirmation exists, but `get_advice` is not dry-runnable, so cost and lag cannot be previewed |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx` inbox |
| 4 | Three-day lag understood before requesting advice | partial | Lag is engine metadata; no UI shows it before the request |
| 5 | UI warns when the answer will arrive after the decision deadline | unmet | No deadline cross-check surface |
| 6 | Brief separates recommendation from evidence; zero cash and owner-hour cost visible | partial | Inbox text only; owner-hours are absent from the web protocol |
| 7 | Duplicate requests never charge twice | partial | Engine dedupe only; no UI indication |
Notes: The bulletin is a generic advice read; lag, deadline and recommendation-vs-evidence surfaces are missing.

## Summary

- Reports verified: 26.
- Supported: 0. Every report has at least one unmet or partial UI criterion.
- Criterion results: 86 met, 164 partial, 11 unmet (261 criteria total).
- Most common missing surfaces:
  1. A dedicated service screen/card (quote strip, task hand-off, consult/procedure or contract inspector) instead of a generic `ActionDialog` form.
  2. A settlement/reconciliation view that compares crew or professional cost with the delivered outcome (grain, application, quality, indemnity).
  3. Standing-change (+2/-3) and capacity-multiplier explanation, including a cancellation consequence preview beyond the 25% penalty.

## Progress (2026-12-13)

- **Ledger:** no `LEDGER.json` entry for this path (walkthroughs are not in the ledger).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-10-people-and-contractors.md`): crew readiness + worker cards; counterparty standing; contractor shelf/peak marker; consult reply card; delegation board.
- **Still open:**
  - all 26 sub-reports remain open (26 in-progress); the walkthrough's own tables count 86 met, 164 partial and 11 unmet criteria.
  - Reports verified: 26.
  - Supported: 0. Every report has at least one unmet or partial UI criterion.
  - Criterion results: 86 met, 164 partial, 11 unmet (261 criteria total).
  - Most common missing surfaces:
  - A dedicated service screen/card (quote strip, task hand-off, consult/procedure or contract inspector) instead of a generic `ActionDialog` form.
  - A settlement/reconciliation view that compares crew or professional cost with the delivered outcome (grain, application, quality, indemnity).
  - Standing-change (+2/-3) and capacity-multiplier explanation, including a cancellation consequence preview beyond the 25% penalty.
  - Desk, wizard and preview/confirm loop are real; the quote curve, maturity display, settlement reconciliation and standing math are missing.
  - Spraying is one of the four wizard services; the booking/application distinction and gate previews are not surfaced.
  - The recorded-only engine contract is solid; the UI actively implies grain movement and has no reconciliation.
  - Tiling has strong engine coverage but no quote/wizard surface; the waterlogging entry point and post-cancel standing are missing.
  - Engine seams (recorded-only, penalty, capacity) are tested; the baling-specific quality and hand-off surfaces are not built.
  - Delivery is complete; the crew-vs-delivery distinction and cost linkage are not surfaced.
  - ...and 20 more per-report Notes lines in the walkthrough above.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
