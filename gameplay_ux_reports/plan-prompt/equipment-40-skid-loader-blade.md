# Skid loader blade - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-40-skid-loader-blade.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the blade is a real catalog asset that can be bought, leased, mounted, worked and sold through machinery tools, and the dossier shows condition, hours, service and fuel, but the dashboard gives it no identity of its own, no loader bay, no construct job card and no once-per-order receipt.

## What the prompt asks for

- Treat the blade as a distinct, purchasable machine: new $1,800, used $900, lease $48/month, instant delivery.
- Teach mount and switch (0.5 h, 8 kph) and that it is self-propelled with the loader.
- Make construction concrete: a bound `construct` order adds 10% structure condition, once per order.
- Show wear, 5 L/h fuel drawn from the loader's 70 L tank, service, lay-up and resale.
- Expose condition, hours, attachment state and the next action.
- Guided Farm: Shop card "Skid loader blade", Plan-queue "Grade the yard" / "Clear snow", structure quick action, Inbox job report, journal, Holdings.
- Manual: machinery tools and attachment picker; construct work-order form.
- AI cockpit: trace of the blade choice, job, condition gain and sale.
- Before/after feedback (gain preview, switch time, fuel estimate, weather wear; then "+10% structure condition", fuel and wear lines).
- Warnings for wrong attachment, wet/frozen site, grounded machine and reserve fuel.
- Distinctness: the blade is its own Holdings row and NAV line.
- Progression: appears with the skid loader; tutorial chain mount → grading → snow/weather → service → sell; later winter condition and lease-vs-buy objectives.
- Failure recovery: no loader, wrong attachment, wet/grounded site, empty tank, breakdown, lien-blocked sale.
- Operator required; batch mount/grade/snow/service; queued work resolves at Night.
- Accessibility: keyboard pickers and confirms, text+icon status, units m/h/L/%/$, reduced motion, screen-reader labels.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Blade as its own buyable asset with three labelled prices | partial | partial | no | It is a catalog row with new/used/lease prices (`equipment.json:470-497`) but the shop only shows one "Buy machinery" button (`shop-dialog.tsx:124-133`); `buy_machine` accepts `used` and `financed` (`machinery.ts:848-930`) and `lease_machine` is separate (`machinery.ts:1689`) |
| Mount / switch with 0.5 h and 8 kph shown | no | partial | no | `configure_machine` is reachable from the tool index (`machinery-configure.ts:37`) and charges `ATTACH_SWITCH_HOURS = 0.5` and `SWITCH_TRAVEL_KMH = 8` (`machinery.ts:814-819`, `machinery.ts:990-1012`), but no screen shows the binding or its cost |
| Construct order adds 10% exactly once | no | partial | no | The engine stamps `CONSTRUCT_CONDITION_GAIN_PCT` per order (`registry-work-orders.ts:445-457`, `infrastructure-assets.ts:110`) and applies it capped (`infrastructure-assets.ts:1094`); the generic form offers no preview, receipt or repeat refusal |
| Blade suitability is named before binding | no | no | no | Suitability is `skid_loader_blade: ['grade']` (`application-constraints.ts:1998-2003`) and refused with `WRONG_ATTACHMENT` (`application-constraints.ts:2033-2046`); no UI names it |
| Wear and weather wear shown | no | partial | no | Wear comes from hours, conditions and cold/untrafficable multipliers (`machinery.ts:205-217`, `machinery.ts:300-330`); the desk only shows field-condition warnings when a field is linked (`equipment-desk.tsx:866-899`) |
| Fuel from the loader's 70 L tank at 5 L/h, reserve respected | partial | partial | no | The loader has 70 L and 5 L/h (`equipment.json:411-438`), the 5 L reserve is `FUEL_TANK_RESERVE_L` (`machinery.ts:1461`), attachments are stamped with the loader tank at acquisition (`registry/machinery.ts:131-150`), and the dossier shows a fuel gauge (`equipment-desk.tsx:775-787`) without naming the source |
| Condition, hours, service due, last job, next action | partial | partial | no | Machine dossier gauges and entries (`equipment-desk.tsx:758-977`), resume rows for bound orders (`equipment-desk.tsx:1041-1074`), but no per-attachment "last job / next action" line |
| Blade distinct from the loader in Holdings and NAV | partial | partial | no | Separate catalog row and a parts-table row under the loader (`equipment-desk.tsx:1076-1143`); Holdings lists machines by name and condition only (`holdings-card.tsx:64-80`) |
| AI trace of the blade job and sale | no | no | no | Decision trace groups tool calls by round and domain (`decision-trace.ts:166-241`); no job, condition gain or sale detail |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- The blade has no identity in the interface: it appears as a catalog row and, at best, a line in the loader's parts table (`equipment-desk.tsx:1076-1143`), never as a titled asset with its 2.1 m width, its grade-only suitability and its own price history.
- The `construct` verb is absent from the human action catalog (`action-catalog.ts` has plant, till, weed, spray, harvest and no construct entry), so the blade's defining job is reachable only through the all-tools index or a plan tray, not from a structure or the loader bay.
- The loader bay is a fantasy: `attachmentId` is read as a raw machine field (`equipment-desk.tsx:432-442`) and there is no three-slot view, no mounted highlight and no `Switch: 0.5 h · 8 km/h` pill.
- The shop teaches none of the three acquisition paths. New, used (condition 58, `machinery.ts:691-692`) and lease are all behind one generic equipment button (`shop-dialog.tsx:124-133`); prices exist only in catalog data and in a read-only status tool's output (`registry/machinery.ts:698-700`).
- The wrong-attachment refusal arrives after submit. Suitability is an engine gate (`application-constraints.ts:2021-2046`) and the required attachment is checked at activation (`scheduler/machine-capability.ts:376-421`), but the form never shows which attachment the job needs.
- The +10% gain has no receipt and no idempotency message: the engine applies it once per order (`infrastructure-assets.ts:1094`) but a player can repeat the form expecting another 10%.
- Fuel is presented as the attachment's own gauge, not as the loader's tank: `loaderFuelStamp` gives every loader-family acquisition the loader capacity (`registry/machinery.ts:131-150`), so the UI cannot say "comes from the loader's 70 L tank" without a tank-source label.
- Wet/frozen site wear is not surfaced for structures; only field warnings exist (`equipment-desk.tsx:866-899`), and the wear multipliers (`machinery.ts:205-217`) are invisible.
- The machine-care wizard treats the blade and the loader as interchangeable "machines" (`machine-care-wizard.tsx:27-95`), losing the attachment-as-asset idea.
- Snow clearing is not a modeled construct sub-task: the sub-tasks are grade/dig/lift/carry (`application-constraints.ts:1979`), so "Clear snow" is a fantasy the UI cannot yet back with a job.

## Proposed UX

- **Loader bay** in the Equipment desk: the skid loader card with three attachment slots (bucket, blade, forks). The mounted one is highlighted; each slot shows condition, hours and a suitability line ("Blade · grades · 2.1 m"), with a `Switch: 0.5 h · 8 km/h` pill beside the bay.
- **Attachment detail** for the blade: condition gauge with number, engine hours, service due, "Fuel: loader tank 70 L · 5 L/h · 5 L reserve", last job and one next-action line ("Grade the yard" or "Service due in 12 h").
- **Shop card**: width 2.1 m (widest), `Construction / grading`, `Delivers immediately`, and a three-way price control `New $1,800 / Used $900 · condition 58% / Lease $48/mo`, plus "Works with your skid loader".
- **Construct job card**: a structure picker with condition before/after (`42% → 52%, +10%`), the required sub-task chip (`grade`), the fixed order id, hours, fuel, wear and a `Once per order` note. The refusal is inline and non-destructive: "The blade grades; this job needs the bucket for carry. Switch? (0.5 h)".
- **Wet/frozen site warning**: "Site is wet - wear x2.5 and +Y L diesel" with `Wait`, `Work anyway` or `Repair first`, before the order binds.
- **Completion receipt**: "Structure condition 42% → 52% (+10%, order WO-17)", "Diesel -18 L", "Blade condition -2", "Service due in 12 h"; repeating the order shows the existing receipt with no new 10%.
- **Holdings row**: `Skid loader blade · mounted on SL-1 · condition 46% · value $1,240`, with the parent loader named and a separate NAV line, not folded into the loader.
- **Primary flow:** notice a worn structure on the map or in the office → open the loader bay → mount the blade (see 0.5 h) → choose "Grade the yard" / the structure → read the preview → confirm → receipt → service or sell.
- **Mode labels:** Guided Farm read `Guided Farm · Human`; a leased blade carries a `Lease $48/mo · expires day 214` chip; the cockpit replay read `AI`.

## Data and server needs

- Extend `MachineView` (`protocol.ts:1018-1050`) with attachment slots, current attachment, switch hours, switch km, tank source and each attachment's supported construct sub-tasks; `configure_machine` already validates and stamps the pairing (`machinery-configure.ts:37-260`).
- Project the blade as its own asset with new/used/lease basis, condition and hours rather than folding it into the loader's parts table.
- Add a typed construct preview from the `start_work_order` dry run (scheduler accepts `dry_run`, `registry.ts:218-230`): required attachment, sub-task, condition before/after, order id, hours, fuel, wear and site wetness. The dry run already returns the order with `effectData` (`registry-work-orders.ts:1136-1185`).
- Surface `ATTACH_SWITCH_HOURS`, `SWITCH_TRAVEL_KMH`, `CONSTRUCT_CONDITION_GAIN_PCT`, `ATTACHMENT_CONSTRUCT_SUITABILITY` and `FUEL_TANK_RESERVE_L` from the server payload rather than hard-coding them in the client.
- Include the loader tank level and the fuel share in the construct preview so "loader tank, not blade tank" is data-backed.
- Keep the lien check on sale in the preview payload (`sell_machine`) so the refusal can name the lien.
- No new route: the session context and machinery tools carry the data.

## Accessibility

- Keyboard: the attachment picker is a radio group, the structure picker a searchable list and the price control a segmented radio, all with visible focus and Escape to close.
- Condition and fuel are text plus gauge ("Condition 46%", "Fuel 34 L of 70 L"), never colour alone.
- Units are explicit: m, h, L, L/h, %, $.
- Status is icon plus word (`Mounted`, `Grounded`, `Service due`).
- Reduced motion: the mount highlight and condition bar update instantly; no shake on snow clear.
- The condition gauge exposes `role="meter"` with a label and value; the completion receipt is announced politely.

## Player mental model and learnability

- **Prerequisites:** the student knows a skid loader is a machine and that attachments change what it can do.
- **Likely misconception:** the widest attachment is best for every job, and an attachment is a free label on the loader. The blade grades only; it has its own price, condition, hours and holdings row.
- **First success:** mount the blade with the 0.5 h switch and complete one grading job that raises a structure by 10%.
- **Teaching order:** blade as an asset → three prices → mount and switch → grade versus snow → fuel and wear → service and sale.
- **Safe practice:** one light grading job on a dry yard before a winter job; the preview shows the wear before the order binds.

## Usability risks

- **Taking the blade to a job that needs the bucket** - prevention: the work-order form shows the required sub-task chip and the blade's suitability line; recovery: "This job needs the bucket for carry" with a one-click switch.
- **Expecting a second order to add another 10%** - prevention: the job card carries `Once per order` and the order id; recovery: a repeat attempt shows the completed receipt and posts nothing.
- **Working a wet or frozen site for the extra pass** - prevention: the site warning shows the wear multiplier and extra fuel before binding; recovery: wait, repair first or accept with the visible cost.
- **Trust risk: assuming the blade's fuel gauge is its own tank** - prevention: the detail says "Fuel from the loader's 70 L tank, 5 L reserve"; recovery: refuel the loader and re-queue.

## Emotional experience and pacing

- **Before:** the urge to tidy the whole farmstead, with a clear sense of which structure needs it.
- **During:** broad, satisfying passes with a visible condition climb and a calm preview.
- **After:** a clean yard, a stamped receipt and a worn edge that needs service.
- **Peak and ending:** the first "+10% structure condition" receipt is the peak; the service-or-sell decision is the ending. Remove the feeling that the blade is a nameless button.

## Juice and feedback moments

- **Mount confirm** (level 2): the blade drops into its bay and the other slots dim; reduced motion: instant highlight; sound: pin click, opt-in.
- **Grading pass** (level 2): a level line settles on the structure strip; reduced motion: final line; sound: gravel, opt-in.
- **Construct complete** (level 3, milestone): the structure bar rises one segment and the receipt stamps; reduced motion: final bar; sound: scrape-and-thud, opt-in.
- **Wear chip** (level 1, decision surface): condition text and icon update after the job; reduced motion: same; sound: none.

## Open questions

- Does a student understand that the widest blade is not the right attachment for a carry job?
- Is 2.1 m felt on the map, or only read on the shop card?
- Should grading and a future snow job share one juice budget, or is snow a separate, brighter event?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can buy, mount, work and sell the blade without JSON.
- [ ] The blade is distinct from the loader in Holdings and NAV.
- [ ] New, used and lease prices are labelled with their differences.
- [ ] The switch time and travel are visible.
- [ ] A construct order changes structure condition by 10% exactly once.
- [ ] Fuel is labelled as coming from the loader tank with the reserve respected.
- [ ] Service, repair and lay-up settle once and show in the dossier.
- [ ] Refusals are specific and non-destructive.

## Core dependencies (out of scope)

- Construction condition gain and wear math live in the engine (`infrastructure-assets.ts:110`, `machinery.ts:300-330`).
- Snow clearing is not a construct sub-task; it needs engine work before the UI can promise it.
- Configure-before-bind refusal is a core workflow dependency.
- Per-attachment economics are not yet evidenced; show actuals, not promises.
- Used-equipment condition and lease terms are catalog and engine facts.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-08-equipment-fleet.md`):
  - machine identity page
  - loader bay
- **Still open** (this report's own Gaps):
  - The blade has no identity in the interface: it appears as a catalog row and, at best, a line in the loader's parts table (`equipment-desk.tsx:1076-1143`), never as a titled asset with its 2.1 m width, its grade-only suitability and its own price history. - _likely addressed - verify_ (wave: "loader bay")
  - The `construct` verb is absent from the human action catalog (`action-catalog.ts` has plant, till, weed, spray, harvest and no construct entry), so the blade's defining job is reachable only through the all-tools index or a plan tray, not from a structure or the loader bay. - _likely addressed - verify_ (wave: "loader bay")
  - The loader bay is a fantasy: `attachmentId` is read as a raw machine field (`equipment-desk.tsx:432-442`) and there is no three-slot view, no mounted highlight and no `Switch: 0.5 h · 8 km/h` pill. - _likely addressed - verify_ (wave: "loader bay")
  - The shop teaches none of the three acquisition paths. New, used (condition 58, `machinery.ts:691-692`) and lease are all behind one generic equipment button (`shop-dialog.tsx:124-133`); prices exist only in catalog data and in a read-only status tool's output (`registry/machinery.ts:698-700`). - still open
  - The wrong-attachment refusal arrives after submit. Suitability is an engine gate (`application-constraints.ts:2021-2046`) and the required attachment is checked at activation (`scheduler/machine-capability.ts:376-421`), but the form never shows which attachment the job needs. - still open
  - The +10% gain has no receipt and no idempotency message: the engine applies it once per order (`infrastructure-assets.ts:1094`) but a player can repeat the form expecting another 10%. - still open
  - Fuel is presented as the attachment's own gauge, not as the loader's tank: `loaderFuelStamp` gives every loader-family acquisition the loader capacity (`registry/machinery.ts:131-150`), so the UI cannot say "comes from the loader's 70 L tank" without a tank-source label. - _likely addressed - verify_ (wave: "loader bay")
  - Wet/frozen site wear is not surfaced for structures; only field warnings exist (`equipment-desk.tsx:866-899`), and the wear multipliers (`machinery.ts:205-217`) are invisible. - still open
  - The machine-care wizard treats the blade and the loader as interchangeable "machines" (`machine-care-wizard.tsx:27-95`), losing the attachment-as-asset idea. - _likely addressed - verify_ (wave: "loader bay")
  - Snow clearing is not a modeled construct sub-task: the sub-tasks are grade/dig/lift/carry (`application-constraints.ts:1979`), so "Clear snow" is a fantasy the UI cannot yet back with a job. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
