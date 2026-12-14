# Equipment reports 01-21 - verification walkthrough

> Verification of the 21 `gameplay_ux_reports/plan-prompt/equipment-*.md` acceptance criteria against the current Guided Farm UI, the server projections and the engine tests. Evidence is cited by file and, where possible, symbol. `met` needs concrete evidence; `partial` names what exists and what is missing; `unmet` means nothing exists. Verification was read-only (no tsc/astro check/bun test/build).

Shared surfaces referenced below: `src/_astro/src/components/game/equipment-desk.tsx` (EquipmentDesk, MachineRow), `src/_astro/src/components/game/machine-care-wizard.tsx` (MachineCareWizard), `src/_astro/src/game/machine-plan.ts` (machineChoices, machinePlan), `src/_astro/src/game/machine-dossier.ts` (machineDossier, repairQuote, partsTable, bookingBoard, quoteComparison), `src/_astro/src/components/game/action-dialog.tsx` (ActionDialog: Details -> Review -> preview -> confirm), `src/_astro/src/components/game/shop-dialog.tsx` (ShopDialog), `src/_astro/src/components/play/holdings-card.tsx` (HoldingsCard#machineRows), `src/_astro/src/game/view-model.ts` (fieldTiles), `src/_astro/src/components/game/crop-desk.tsx` (fieldStress, harvestReadiness, lossExplanations, binStrip), `src/_astro/src/game/crop-plan.ts`, `src/_astro/src/components/game/journal-panel.tsx` (TurnsTab/InboxTab), `src/_elysia/app/src/protocol.ts` (TurnContext, WeatherView), `src/_elysia/app/src/sessions/observation.ts#buildTurnContext`, `src/_elysia/app/src/sessions/records.ts#collectEntityRecords`, `src/_elysia/app/src/sessions/manager.ts` (preview + persistence), and `src/farmbench/tools/registry/*`.

Key projection fact cited throughout: `TurnContext.machines` keeps only `machineId`, `name`, `condition`, optional `outOfService` and `repairTimeDays` (`observation.ts#buildTurnContext`, lines 647-657). Fuel/tank, burn rate, engine hours, service countdown, calibration, attached implement, tier, delivery date and resale/lien are dropped even though `MachineState` holds them (`src/farmbench/engine/state/land-state.ts#MachineState`).

## equipment-01-utility-tractor-75.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Buy/lease tractor + attach implement without JSON | partial | `shop-dialog.tsx:124-133` Equipment tab opens the `buy_machine` form; `lease_machine` (`machinery.ts:1685`) and `configure_machine` (`machinery-configure.ts:37`) are Manual-only forms with no pairing guidance |
| 2 | All three acquisition options show total cost, availability, condition | partial | Buy form covers new/used + financing (`machinery.ts#buy_machine`); lease is a separate tool; no side-by-side compare, used-condition or delivery card (`shop-dialog.tsx`) |
| 3 | Power ceiling explained and enforced in the UI | partial | Enforced by `machineCapabilityVerdict` (`equipment-utility-tractor-75.test.ts` UT75-001); UI shows the raw `IMPLEMENT_INCOMPATIBLE` code - `language.ts` has no mapping and there is no matching-tractor link |
| 4 | Mud and frost warnings before a job | unmet | `WeatherView.days` carries `tMinC`/`precipMm` (`protocol.ts#WeatherView`) but no job preview or warning reads it |
| 5 | Breakdown shows a recovery path and pauses work orders | partial | Down badge, repair days and Repair action in `equipment-desk.tsx#MachineRow`; the scheduler pauses orders, but there are no readiness days or contractor fallback on the card |
| 6 | Repair and auction previews show net cash and NAV | partial | `repair_machine` preview includes `costCents`/`netNavCents` (`machinery-repair.ts:422-448`); `sell_machine` settlement ticket shows gross/fees/net (`settlement-preview.ts`); no auction-listing preview or NAV delta |
| 7 | Machine state survives save and year boundary | met | Session state is persisted and snapshotted by `manager.ts` (writeFile/snapshots); prior-year lay-up is covered by `equipment-utility-tractor-75.test.ts` UT75-007 |
Notes: Machine care, dossier and repair are real surfaces, but the compare sheet, power-ceiling explainer and job-condition preview have no UI.

## equipment-02-row-crop-tractor-150.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Acquire tractor and see arrival without JSON | partial | Buy is a Guided form (`shop-dialog.tsx`); `leadTimeDays` appears only in buy result/preview details (`machinery.ts:906`), not as an arrival date |
| 2 | Upgrade comparison explains what extra hp unlocks | unmet | No compare component; both tractors are the same generic `buy_machine` form and `EquipmentDesk` rows |
| 3 | 7-day lead visible at purchase and in Holdings | partial | Buy preview details carry `leadTimeDays`/`delivered`/`queuePosition` (`machinery.ts:949-961`); `holdings-card.tsx#machineRows` shows only condition/down |
| 4 | Implement pairing enforces power tier with helpful message | partial | Enforced by work-order capability (`equipment-row-crop-tractor-150.test.ts` RC150-001); the refusal is a raw code with no matching-tractor Shop link |
| 5 | Mud and frost warnings precede field work | unmet | Weather days exist (`protocol.ts#WeatherView`); no job preview consumes them |
| 6 | Repair and sale previews show net cash and NAV | partial | Repair preview has `netNavCents`; sale ticket has net proceeds; no auction preview or NAV delta |
| 7 | State persists across save and year boundary | met | `manager.ts` persists the run state/snapshots; lease and lay-up year handling is covered by RC150-006/RC150-010 |
Notes: The 150-hp tractor is another generic form plus Holdings row; the upgrade, lead-time and T2 implement story are invisible.

## equipment-03-row-crop-tractor-300.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | 21-day lead seen before ordering; planning risk understood | partial | `leadTimeDays` appears in buy details and `latePlantingWindowVerdict` can refuse a late order (`machinery.ts:906-914`); no order planner or risk warning UI |
| 2 | Delivery tracked on an on-order card and cannot be bypassed | partial | `availableDay` + `machineDelivered` gate use in the engine (`land-state.ts#MachineState`); `TurnContext.machines` drops delivery and no on-order card exists (`observation.ts:647-657`) |
| 3 | Absent from starting fleet, appears only after acquisition | met | `starting_fleet` excludes it (`src/farmbench/catalog/data/equipment.json:1001`); `EquipmentDesk` lists `context.machines` and `buy_machine` appends the unit |
| 4 | Power pairing explained and enforced | partial | Enforced (`machineCapabilityVerdict`, F05 auto-dispatch test); no explanation beyond the tool code |
| 5 | Fuel, wear and service visible and consequential | partial | Condition gauge and resale/service queue in `EquipmentDesk`; fuel/burn not projected; wear is engine-side (F02/F10) |
| 6 | Breakdown recovery acknowledges replacement lead; repair or contractor | partial | Repair action and down badge exist; no lead callout, and contractor is a separate unlinked tool |
| 7 | Sale preview shows net cash and NAV | partial | Sale settlement ticket has net proceeds (`settlement-preview.ts`); NAV delta is not previewed (book value only) |
| 8 | State persists across save and year boundary | met | `manager.ts` persistence; lay-up across the year boundary is tested in `equipment-chisel-plow-12ft.test.ts` CP12-013 |
Notes: The T3 card is correctly absent from the starting fleet, but the 21-day clock, order planner and T3 capability story have no UI.

## equipment-04-self-propelled-sprayer.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Spray a field legally without JSON | partial | Spray is a Guided action (`action-catalog.ts:72-81`); certification/calibration/PHI gates are not shown in the dialog, so legality depends on invisible state |
| 2 | Certification and calibration are visible gates with plain explanations | partial | Worker certifications are projected (`observation.ts#buildTurnContext`, workers) and shown in the workforce panel; calibration is only the Manual `calibrate_equipment` form (`machinery-logistics.ts:115`); no gate in the spray dialog |
| 3 | Wind, drift, PHI/REI and bee hazard previewed before confirmation | partial | Manual weather card shows wind/humidity; `WeatherView.days` has `windMs`; no drift, PHI/REI or bee-hazard preview in the spray form |
| 4 | Overdue calibration produces visible waste and drift notice | partial | Engine test `equipment-self-propelled-sprayer.test.ts`/SPS-60-04 covers calibration waste reaching efficacy; UI shows only inbox text - no drift notice on the field |
| 5 | Blocked spray offers wait, calibrate or contractor | partial | Wait (weather), `calibrate_equipment` and contractor tools all exist separately; no blocked-spray triage card links them |
| 6 | Repair and sale show net cash and NAV | partial | Repair preview has NAV; sale ticket has net; no auction preview |
| 7 | State persists across save and year boundary | met | `manager.ts` persistence; lease/lay-up year handling tested in FB-SP-04/FB-SP-10 |
Notes: Spraying and certification data exist separately; label, weather and bee gates never meet the spray dialog.

## equipment-05-combine-class7.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Configure header and harvest without JSON | partial | Harvest is Guided (`action-catalog.ts:101-110`); header/combine configuration is only the Manual `configure_machine` form |
| 2 | Header crop scope checked, mismatch loss explained | partial | Engine gate is tested in `equipment-combine-class9.test.ts` CC9-006; UI shows the code with no crop-scope selector or loss consequence |
| 3 | Settings show live loss estimate within published windows | unmet | Settings are raw schema sliders (`action-dialog.tsx`); no window band and no loss estimate, though windows are engine-published (CC9-001) |
| 4 | Grain tank fill and unload visible and gated | partial | `unload_grain` exists in Manual (`machinery-logistics.ts:648`) and the engine gates a full tank (CC9-002); tank fill is not projected (`observation.ts:647-657`) |
| 5 | Losses and cracked-grain dock appear on the lot, not just a log | partial | `lossExplanations` surfaces alert text in the crop desk (`crop-desk.tsx:605`); dockage is charged once in the engine (CC7-007) but is not shown on a lot card |
| 6 | Breakdown has a recovery path with contractor fallback | partial | Repair action/down badge; contractor tools exist elsewhere but are not offered from the breakdown |
| 7 | Resale/auction shows net and NAV before commitment | partial | Sale settlement ticket shows net; auction listing has no preview; NAV not shown |
| 8 | State persists across save and year boundary | met | `manager.ts` persistence; machine state in FarmState |
Notes: Harvest runs and the engine models header, settings and tank, but the dashboard shows none of the loss, tank or unload story.

## equipment-06-combine-class9.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | 35-day lead visible before ordering and tracked after | partial | `leadTimeDays` in buy details (`machinery.ts`); no on-order card or harvest-window warning |
| 2 | Class-9 capacity gain over class-7 explained, not just priced | unmet | No capacity compare; Shop lists no machinery at all (`shop-dialog.tsx:124-133`) |
| 3 | Header matching and settings loss previewed | partial | Header mismatch is a hard engine gate (CC9-006); settings loss is not estimated before the pass |
| 4 | 420 bu tank and unload flow visible in play | partial | `unload_grain` tool and engine tank gate (CC9-002) exist; the tank is not on any card |
| 5 | Breakdown recovery accounts for the long replacement lead | partial | Repair action exists; no lead-time callout |
| 6 | Auction preview shows net cash and NAV | partial | Sale settlement ticket shows net proceeds; no auction-listing preview or NAV line |
| 7 | State persists across save and year boundary | met | `manager.ts` persistence; machine state in FarmState |
Notes: Same generic surfaces as the class-7; the 35-day clock and 420-bu capacity comparison have no UI.

## equipment-07-grain-truck-25t.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Complete a legal haul bin-to-elevator without JSON | partial | Book a delivery + Haul a load are Guided (`action-catalog.ts:340-352`); the legality checks are invisible, and the dependency is only discovered from the haul refusal |
| 2 | Payload, GVW and axle weights previewed and enforced before dispatch | partial | Enforced in the engine (`equipment-grain-truck-25t.test.ts` GT-002); weights appear only in post-haul result details; `haul_load` is in the logistics domain, which is not dry-runnable (`src/farmbench/tools/registry.ts:218`), so the Review step has no preview |
| 3 | Frost restriction and CDL exemption explained where they apply | unmet | Not surfaced anywhere; the engine enforces distance and frost (F-SGT-05, GT-002) |
| 4 | Queue wait visible with an alternative | unmet | Queue wait is returned only after the haul (`logistics.ts#haul_load`); no pre-dispatch queue view or alternate-buyer action |
| 5 | Settlement ticket shows grade, moisture, freight and net | partial | `settle_elevator` is Guided and the settlement ticket maps gross/fees/net (`settlement-preview.ts`); grade/moisture live in inbox text |
| 6 | Rejected haul leaves grain and cash untouched | met | `haul_load` returns the original state on every refusal (`logistics.ts#haul_load`); `equipment-grain-truck-25t.test.ts` GT-005 keeps the delivery booking |
| 7 | Truck state persists across save and year boundary | met | `manager.ts` persistence; per-truck state is part of FarmState machinery |
Notes: Booking and hauling are two Guided actions; load-weight, frost and exemption checks are engine-only.

## equipment-08-second-grain-truck.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Second truck is a distinct unit with condition, fuel and service clock | partial | Each unit is a separate machine record and `EquipmentDesk` row with its own condition; fuel and service clock are not projected (`observation.ts:647-657`) |
| 2 | Two hauls dispatched in the same tick from the board | partial | `plan-tray.tsx` batches up to 12 calls, but each haul still needs its own same-day delivery booking (`logistics.ts#haul_load`) and there is no board |
| 3 | Shared bottlenecks shown, not hidden | unmet | No shared elevator/bin/dryer panel; queue wait is post-hoc |
| 4 | One-truck breakdown leaves the other productive | partial | Breakdown is per machine (`outOfService` per row in `EquipmentDesk`/`HoldingsCard`); no two-lane board attributes the stalled load |
| 5 | With/without comparison reports bushels and cost honestly | unmet | No comparator or season-recap surface |
| 6 | Compliance checks apply per load per truck | partial | Engine gates the bound truck (`equipment-second-grain-truck.test.ts` F-SGT-04, GT-002); no UI check display |
| 7 | Both units' state persists across save and year boundary | met | `manager.ts` persistence; both units are FarmState machinery records |
Notes: Two units exist in state and the plan tray can batch hauls, but there is no dispatch board or shared-constraint view.

## equipment-09-skid-loader.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Repair a structure with the loader without JSON | partial | `repair_structure` and construct work orders are Manual tools (`machinery-repair.ts:462`); there is no Guided construct action |
| 2 | Attachment state required and visible | partial | Engine enforces attachment capability (`equipment-skid-loader.test.ts` SL-004); `configure_machine` is Manual and `attachmentId` is not projected to any machine card |
| 3 | Structure condition, resale and spoilage update visibly after repair | partial | Structures appear as `EquipmentDesk` records with `condition`/`resaleValueCents` (`collectEntityRecords` walks `state.structures`); spoilage consequence has no surface |
| 4 | Repairing the loader vs the structure are clearly different | partial | Two distinct tools (`repair_machine` vs `repair_structure`) in the workshop, but no distinct cards or explanation of what each does |
| 5 | Grounded/under-resourced jobs blocked with a next step | partial | Refusals carry `enablingTool`/`followUpTool` (`machinery-repair.ts:490-505`) and `machinePlan` gives a next step; no materials purchase link |
| 6 | Auction preview shows net cash and NAV | partial | Sale settlement ticket shows net proceeds; no auction-listing preview or NAV delta |
| 7 | Loader and structure state persists across save and year boundary | met | `manager.ts` persistence; structure/machine state in FarmState |
Notes: Loader tools are Manual-only and structures are not treated as a cared-for asset; spoilage has no surface.

## equipment-10-irrigation-pivot.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or a tool name | partial | Irrigate is Guided and `irrigation-pass-wizard.tsx` exists; winterisation is a Manual tool with no declared schema (`field-work.ts:492`) |
| 2 | Every expensive/irreversible action has preview + confirmation | met | `ActionDialog` Details -> Review -> preview -> "Do it" (`action-dialog.tsx:101-118`); `irrigate_field`/`winterise_irrigation` are field_work (dry-runnable, `registry.ts:218`), repair is machinery |
| 3 | Result visible in journal/inbox and inspectable | met | Inbox (`journal-panel.tsx#InboxTab`), browser-local journal and entity records (`records.ts#collectEntityRecords`) |
| 4 | Saturated field refused in plain language with a next step | partial | Engine soil-water gates are tested in `equipment-irrigation-pivot.test.ts` IP-05 and the wizard shows soil mm; no plain-language refusal with a "wait N days" next step |
| 5 | Winterisation deadline visible 14 days ahead; missing it produces a visible repair task | partial | Engine day-280 deadline and burst are real (IP-02/IP-06) and surface as alerts/inbox text; no countdown chip and no repair-task card |
| 6 | Water applied appears in field moisture and ledger exactly once | met | `equipment-irrigation-pivot.test.ts` IP-05 (soil-water gates, inspectable over-application) and IP-06 (billed once); field moisture chip via `crop-plan.ts#fieldStress` in the crop desk |
| 7 | Contractor fallback offered when pivot is out of service | partial | Contractor tools exist, but nothing in the pivot flow offers them |
| 8 | Pivot bound to field A cannot silently water field B | met | `installedFieldId` binding gate (`equipment-irrigation-pivot.test.ts` IP-03); the wizard binds an explicit field (`irrigation-pass-wizard.tsx:116-121`) |
Notes: The irrigation pass wizard is the strongest equipment surface, but winterisation and burst recovery remain inbox text.

## equipment-11-tmr-mixer.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or a tool name | partial | Feeding is Guided (`manage_livestock action=feed`, `action-catalog.ts:182-190`); `mix_tmr` is a Manual specialist with a long generated form (`inputs.ts:606`) |
| 2 | Every expensive/irreversible action has preview + confirmation | partial | `ActionDialog` provides Review + confirmation, but `mix_tmr` is in the `inputs` domain, which is not dry-runnable (`registry.ts:218`), so there is no engine preview |
| 3 | Result visible in journal/inbox and inspectable | met | Inbox/journal and persisted TMR ration lot (`equipment-tmr-mixer.test.ts` TM-03) |
| 4 | Balance meter names the missing component and effect | unmet | No balance projection exists; only schema hints |
| 5 | Mix preview shows feed, diesel, hours, cost, milk/health delta | partial | Generic preview details only; no typed milk/health delta (`observation.ts` herd projection is id/species/head) |
| 6 | Next-day milk card compares actual to forecast and links to mix | unmet | No milk-response surface; dairy status is inbox text |
| 7 | Short component queues the job with a restock next step; no silent partial | partial | Engine shortage behaviour exists; no restock next-step UI |
| 8 | Forced mix in mud/frozen records and later shows the penalty | partial | Pad/feed condition gate is engine-side (`equipment-tmr-mixer.test.ts` TM-10); no "mix anyway" or after-the-fact penalty display |
| 9 | Feed, cash, hours and condition change exactly once per mix | met | `equipment-tmr-mixer.test.ts` TM-05 (wear, fuel and reserve on the mixing path); composition persisted once (TM-03) |
| 10 | Wagon service, repair, lay-up and resale from the same asset page | partial | `EquipmentDesk` dossier shows service/resale/repair and the workshop exposes lay-up, but there is no wagon-specific asset page |
Notes: `mix_tmr` is a Manual schema form with no ration builder, balance meter, milk response or wagon page.

## equipment-12-milking-parlor.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or a tool name | partial | Collect is Guided (`action-catalog.ts:212-220`); `manage_dairy` has no declared schema and renders the fallback form |
| 2 | Every expensive/irreversible action has preview + confirmation | met | `ActionDialog` Review + confirm; `manage_dairy` is livestock (dry-runnable, `registry.ts:218`) |
| 3 | Result visible in journal/inbox and inspectable | partial | Inbox text and generic records; no parlor session summary or milking log |
| 4 | Cows on withdrawal visibly excluded with reason and countdown | partial | `animals-desk.tsx` shows herd withdrawal clocks and `language.ts:25` explains `WITHDRAWAL_ACTIVE` only after a failed sale; no cow-level hold list or tank exclusion view |
| 5 | Cadence choice shows mastitis-risk and time trade-off | unmet | Cadence is a schema field; no risk/time preview is rendered |
| 6 | Full tank blocks the session with a pickup/dump next step | partial | Engine capacity gate (`equipment-milking-parlor.test.ts` MP-10, `equipment-bulk-milk-tank.test.ts` BT-02); no pickup/dump action in the refusal |
| 7 | Session summary reconciles litres, SCC, held cows and tank temperature | partial | Generic last-turn card and journal; no parlor summary reconciling these |
| 8 | Every session posts to journal and records log | partial | Journal posts; there is no milking-session record (records are generic herd/machine entries) |
| 9 | Broken parlor shows downtime and repair options, never silently completes | partial | Down badge/repair action and engine gates (MP-02, MP-06); no downtime card |
| 10 | Retrying a failed session does not double-post milk or money | partial | Engine guards exist, but no surfaced idempotency evidence or retry flow |
Notes: Milking reaches `manage_livestock`, but no parlor dashboard, per-cow view, hold list or tank gauge exists.

## equipment-13-bulk-milk-tank.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or a tool name | partial | `manage_dairy` is a raw Manual form (`animal-care.ts:1903`) with no declared schema |
| 2 | Every expensive/irreversible action has preview + confirmation | partial | `manage_dairy` is dry-runnable, but dump and pickup verbs do not exist, so those irreversible actions have no preview |
| 3 | Result visible in journal/inbox and inspectable | partial | Inbox text and generic records; no tank temperature/pickup/dump history |
| 4 | 3/4/9 °C thresholds and meanings explained in the UI | unmet | No UI anywhere states the bands |
| 5 | Cooler failure shows a visible countdown and at least two recovery actions | partial | Engine cooler failure is reachable (`equipment-bulk-milk-tank.test.ts` BT-08) and surfaces as an alert; `cool_tank`/`service_cooler` exist in `manage_dairy`; no countdown card |
| 6 | Dump previews lost volume and money, needs confirmation unless policy | unmet | No dump action is exposed in the UI; loss posts only behind the engine call (`tests` BT-04) |
| 7 | Full tank blocks milking and offers pickup/dump | partial | Engine gate (BT-02/MP-10); no pickup/dump offer in the UI |
| 8 | Every pickup, dump and repair appears in journal and records | partial | Repairs are records; no pickup verb; dumps are ledger-only |
| 9 | Retrying a failed pickup/repair does not double-post money | partial | Engine idempotency exists; no surfaced retry evidence |
| 10 | Tank condition affects cooling in the preview, not only a hidden formula | unmet | No cooling preview exists; condition appears only as a machine field |
Notes: Tank state lives in `manage_dairy` output; no gauge, threshold teaching, dump or pickup surface exists.

## equipment-14-planter-8row.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or a tool name | partial | Plant is Guided (`action-catalog.ts:43-52`); calibration and options are Manual forms |
| 2 | Every expensive/irreversible action has preview + confirmation | met | `ActionDialog` Review + confirm; `plant_field` is field_work and machinery tools are machinery (both dry-runnable, `registry.ts:218`) |
| 3 | Result visible in journal/inbox and inspectable | met | Inbox/journal; field records carry the persisted crop stand (`collectEntityRecords`) |
| 4 | Readiness checklist covers tractor power, seed, calibration, trafficability, planter condition | partial | Crop desk shows trafficability/compaction/tillage chips (`crop-desk.tsx:815`); no combined checklist, and power/calibration/planter condition are absent from any card |
| 5 | Overdue calibration produces visibly worse stand and cause-and-fix link | partial | Engine proves a worse persisted stand (`equipment-planter-8row.test.ts` F-01); no stand-check card or cause link, calibration is a separate Manual form |
| 6 | Preview shows acres, seed, hours, diesel, cost and expected stand | partial | Generic preview sections/details and a seed-unit suggestion (`action-catalog.ts`); expected stand is not previewed |
| 7 | No-till field or underpowered tractor refused with a plain reason | partial | Engine rejects incompatible binding (`equipment-planter-8row.test.ts` F-03); the UI shows the raw code |
| 8 | Factory options show price, weight and field effect | partial | `buy_machine` accepts option ids and prices them; weight/field effect are not explained in the form |
| 9 | Every planted acre inspectable in the field map and records | partial | Records are generic; field tiles show only crop/stage/acres (`view-model.ts#fieldTiles`), no stand/zone map |
| 10 | Retrying a rejected pass does not double-plant or double-charge | partial | Engine rejects the binding (F-03) but no explicit retry/idempotency surface is shown |
Notes: Planting is Guided; calibration, readiness, stand check and factory-option effects are absent.

## equipment-15-planter-16row.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or a tool name | partial | Same Guided Plant action; block planning is only the flat plan tray |
| 2 | Every expensive/irreversible action has preview + confirmation | met | `ActionDialog` Review + confirm; field_work/machinery are dry-runnable (`registry.ts:218`) |
| 3 | Result visible in journal/inbox and inspectable | met | Inbox/journal and field records |
| 4 | 21-day lead visible before purchase and tracked after | partial | Buy details carry lead time (`machinery.ts`); no delivery tracker or countdown |
| 5 | Coverage forecast shows on pace for the window | unmet | No window countdown, acres/day or verdict |
| 6 | Mid-window breakdown shows stranded acres and a recovery path | partial | Repair action exists; no stranded-acres estimate |
| 7 | T2 gating explained in plain language | partial | `TIER_NOT_QUALIFIED` carries `enablingTool`/certification (`machinery.ts:866-877`); no UI explanation |
| 8 | Stands inspectable per field and per zone after planting | unmet | Stage string only in field tiles; no stand/zone map |
| 9 | Preview always shows seed, hours, diesel, cost and expected stand | partial | Generic preview details; no expected stand |
| 10 | Retrying a rejected pass does not double-plant or double-charge | partial | Seed is consumed only for a bound order (`equipment-planter-16row.test.ts` P16-08); no retry surface |
Notes: The 16-row is indistinguishable from the 8-row in the UI; no coverage, risk or block planning.

## equipment-16-pull-type-sprayer-60ft.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or a tool name | partial | Spray is Guided (`action-catalog.ts:72-81`); label/boom/calibration helpers are Manual tools |
| 2 | Every expensive/irreversible action has preview + confirmation | met | `ActionDialog` Review + confirm; `spray_field` is field_work and machinery tools are machinery (dry-runnable, `registry.ts:218`) |
| 3 | Result visible in journal/inbox and inspectable | met | Inbox/journal and field records |
| 4 | Label gates (PHI, REI, plant-back, buffer, pollinator) shown as a checklist before commitment | partial | Engine enforces them (`equipment-pull-type-sprayer-60ft.test.ts` SPS-60-09/SPS-60-14); no checklist, only refusal codes and inbox text |
| 5 | Weather refusal explained with a next window | partial | Manual weather card shows today + 7-day outlook; the spray refusal does not name the next good window |
| 6 | Overdue calibration visibly increases chemical use/cost and shows a calibrate action | partial | Engine proves waste reaches efficacy (SPS-60-04); no due banner or calibrate action in the spray flow |
| 7 | Pest/disease effect and residue timer visible after the pass | partial | Pressure lives in field data; no residue/PHI timer surface |
| 8 | Chemical, water, hours and cash each change exactly once | partial | Engine settlement is single-posting; no surfaced reconciliation |
| 9 | Failed or rejected job leaves field and inventory unchanged | met | `spray_field` refusals return the original state (`field-work.ts#spray_field`) |
| 10 | Spray log inspectable per field and product | partial | Browser-local journal and generic records only |
Notes: Spray is Guided and the Manual weather card has a 7-day outlook, but there is no label-gate, pollinator or residue surface.

## equipment-17-chisel-plow-12ft.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or a tool name | partial | Till is Guided (`action-catalog.ts:53-62`); depth calibration and machine setup are Manual |
| 2 | Every expensive/irreversible action has preview + confirmation | met | `ActionDialog` Review + confirm; `start_work_order` is scheduler and machinery tools are machinery (dry-runnable, `registry.ts:218`) |
| 3 | Result visible in journal/inbox and inspectable | met | Inbox/journal and field records |
| 4 | No-till field refused with a reason and alternative | partial | Engine refusal; crop desk shows the tillage system chip (`crop-plan.ts#fieldStress`); no refusal card with "plant directly" |
| 5 | Wet or frozen ground refused | partial | Engine refusal; soil water/trafficable chips exist but no next-window estimate |
| 6 | Depth and pass count visibly change preview and result | partial | Schema inputs and generic preview (`action-dialog.tsx`); engine proves bounded state change (`equipment-chisel-plow-12ft.test.ts` CP12-004) but the UI shows no modeled delta |
| 7 | Clearing a failed stand permits replanting | partial | Engine outcome exists; no UI evidence or card |
| 8 | Fuel, hours, condition and cash change exactly once per pass | met | `equipment-chisel-plow-12ft.test.ts` CP12-005 (wear) and CP12-009 (switch time charged once) |
| 9 | Tillage log inspectable and persists across the season | partial | Browser-local journal + generic records; persists through `manager.ts`, but no tillage log view |
| 10 | Retrying a rejected pass does not double-charge or double-till | partial | Rejections return state unchanged; no explicit retry/idempotency surface |
Notes: Till is Guided and field chips show tillage/compaction, but there is no tillage planner or refusal card.

## equipment-18-field-cultivator-15ft.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or a tool name | partial | Till is Guided; setup/calibration Manual |
| 2 | Every expensive/irreversible action has preview + confirmation | met | `ActionDialog` Review + confirm; scheduler/machinery are dry-runnable (`registry.ts:218`) |
| 3 | Result visible in journal/inbox and inspectable | met | Inbox/journal and field records |
| 4 | No-till field refused with reason and alternative | partial | Engine refusal; tillage chip shown; no alternative card |
| 5 | Wet or frozen ground refused | partial | Engine refusal; trafficability chip; no next-window estimate |
| 6 | Depth and pass count visibly change preview and result | partial | Schema inputs; engine seedbed state tested (`equipment-field-cultivator-15ft.test.ts` FC-02); no modeled preview |
| 7 | Next planting card reflects the prepared seedbed | partial | Engine consumes a same-year prepared seedbed (FC-09); the Plant form shows nothing about it |
| 8 | Weed-flush interval explained and schedulable from the result | unmet | No flush window projection or scheduling shortcut |
| 9 | Fuel, hours, condition and cash change exactly once per pass | met | `equipment-field-cultivator-15ft.test.ts` FC-12 (switch time once) and FC-13 (completion wear keeps weather context) |
| 10 | Cultivation log persists and is inspectable | partial | Journal + generic records; no cultivation log view |
| 11 | Retrying a rejected pass does not double-charge or double-till | partial | Rejections return state unchanged; no retry surface |
Notes: Same till pass; seedbed and weed-flush feedback never reach the planting card.

## equipment-19-subsoiler.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or a tool name | partial | Same Guided till action; no deep-tillage distinction |
| 2 | Every expensive/irreversible action has preview + confirmation | met | `ActionDialog` Review + confirm; scheduler/machinery dry-runnable (`registry.ts:218`) |
| 3 | Result visible in journal/inbox and inspectable | met | Inbox/journal and field records |
| 4 | Fuel cost and expected benefit both shown before confirming | partial | Generic preview details include fuel; no relief/benefit estimate beside it |
| 5 | A pass too shallow to reach the layer is called out | partial | Engine seam tested (`equipment-subsoiler.test.ts` SUB-02/SUB-11); no verdict in the UI |
| 6 | Wet or frozen ground refused with a next window | partial | Engine refusal; no next-window estimate |
| 7 | Compaction profile and crop response inspectable afterwards | partial | Crop desk shows a compaction chip (`crop-plan.ts#fieldStress`); no soil profile or crop-response card |
| 8 | Fuel, hours, condition and cash change exactly once per pass | partial | Engine fuel/authority tested (SUB-05); no explicit single-posting evidence surfaced |
| 9 | Retrying a rejected pass does not double-charge or double-rip | partial | Rejections return state unchanged; no retry surface |
Notes: Deep tillage is the same till action; no compaction profile, moisture verdict or fuel compare.

## equipment-20-baler-hay-equipment.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or a tool name | partial | `bale_forage`/`bale_straw` are work-order operations run through `start_work_order` in Manual; no Guided entry |
| 2 | Every expensive/irreversible action has preview + confirmation | met | `ActionDialog` Review + confirm; `start_work_order` is scheduler (dry-runnable, `registry.ts:218`) |
| 3 | Result visible in journal/inbox and inspectable | partial | Inbox/journal; bale lots appear only as inventory aggregates (`holdings-card.tsx#inventoryRows`) |
| 4 | Safe band (15-18%) and harvest range (20-30%) explained in the UI | unmet | Bands are engine-published (`equipment-baler-hay-equipment.test.ts` BALER-015) but no UI states them |
| 5 | Baling above the safe band previews quality drop and combustion risk | unmet | Engine grades the lot after the fact (BALER-013); no preview surface |
| 6 | Wet lot produces a visible Night consequence with recovery actions | partial | Engine nightly combustion is tested (BALER-003) and surfaces as an alert; no open/move/discard action card |
| 7 | Contractor alternative shows fee and costs avoided | partial | Contractor baling mints one lot (BALER-002); no own-vs-hire comparison is rendered |
| 8 | Bales, quality, storage and cash each change exactly once | met | `equipment-baler-hay-equipment.test.ts` BALER-002 (one lot) and BALER-013 (bounded settled quality) |
| 9 | Full storage blocks the job with a clear next step | partial | Engine capacity gate (BALER-010); no storage bar or "sell/clear" next step |
| 10 | Bale log inspectable per field and lot | partial | Generic records only |
Notes: Baling is Manual work-order only; moisture and combustion are engine-side with no card.

## equipment-21-roller.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or a tool name | partial | `roll` is a work-order operation via `start_work_order` in Manual; no Guided action maps it |
| 2 | Every expensive/irreversible action has preview + confirmation | met | `ActionDialog` Review + confirm; scheduler is dry-runnable (`registry.ts:218`) |
| 3 | Result visible in journal/inbox and inspectable | met | Inbox/journal and field records |
| 4 | Window (too early / in / too late) visible before confirming | partial | Engine computes the window (`equipment-roller.test.ts` R-03/R-12); no pre-confirm indicator |
| 5 | Out-of-window pass honestly labelled low-benefit | partial | Engine discloses useless passes in the result (R-04); not before the choice |
| 6 | No fake calibration control shown for the roller | partial | No roller-specific settings are rendered, but the generic `calibrate_equipment` action appears in the equipment workshop; the engine refuses unpriced kinds (R-01) |
| 7 | Fuel, hours, condition and cash change exactly once per pass | partial | Engine refuelling/service gates exist (R-08, R-09); no explicit single-posting surface |
| 8 | Rolling log records the window and the result | partial | Generic records; the engine result carries the window but the log has no window field |
| 9 | Retrying a rejected pass does not double-charge or double-roll | partial | Rejections return state unchanged; no retry surface |
Notes: Rolling is Manual work-order only; the window is computed by the engine but never shown before the pass.

## Progress (2026-12-13)

- **Ledger:** no `LEDGER.json` entry for this path (walkthroughs are not in the ledger).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-08-equipment-fleet.md`): dealer browser/compare; machine identity page; structure detail; loader bay; work-order receipt.
- **Still open:**
  - all 21 sub-reports remain open (21 in-progress); the walkthrough's own tables count 37 met, 125 partial and 20 unmet criteria.
  - Machine care, dossier and repair are real surfaces, but the compare sheet, power-ceiling explainer and job-condition preview have no UI.
  - The T3 card is correctly absent from the starting fleet, but the 21-day clock, order planner and T3 capability story have no UI.
  - Same generic surfaces as the class-7; the 35-day clock and 420-bu capacity comparison have no UI.
  - Two units exist in state and the plan tray can batch hauls, but there is no dispatch board or shared-constraint view.
  - Loader tools are Manual-only and structures are not treated as a cared-for asset; spoilage has no surface.
  - `mix_tmr` is a Manual schema form with no ration builder, balance meter, milk response or wagon page.
  - ...and 15 more per-report Notes lines in the walkthrough above.
- **Verification:** spot-checked in source: `dealerMachines` is projected in `protocol.ts:2672` and consumed by `equipment-desk.tsx:442-443`.
