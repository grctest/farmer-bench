# Skid loader blade - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/equipment-40-skid-loader-blade.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

**Partially supported** - the blade is still a real catalog attachment (2.1 m, the widest, $1,800 new / $900 used / $48 per month, rated 1.2 T, grade-only suitability) with three labelled prices, a fixed slot in the Loader bay and engine enforcement of the required attachment at dispatch. But Guided Farm has no construct chore, no grading or snow wording, no job preview or in-dialog receipt, the bay never shows the 0.5 h / 8 km/h switch or the 1.2 T rating, the attachment has no detail page for service, lay-up or sale, and no surface warns about wet-site wear or the 5 L reserve. New this run: the bay drops any second or renamed attachment because slots are matched by label regex, and the blade's grade-only suitability refusal is engine text that no surface renders.

## What the prompt asks for

- The blade as a distinct purchasable machine: new $1,800, used $900, lease $48/month, instant delivery.
- Mount/switch taught as 0.5 h at 8 km/h, self-propelled with the loader.
- Construct work made concrete: a bound order adds 10% structure condition, once per order.
- Wear, 5 L/h fuel from the loader's 70 L tank, service, lay-up and resale shown.
- Condition, hours, attachment state and next action exposed.
- Guided Farm: shop card, "Grade the yard" / "Clear snow" plan-queue chores, structure quick action, Inbox job report, journal, Holdings slot.
- Manual: machinery tools, attachment picker, construct work-order form.
- AI cockpit: a trace of the blade choice, job, condition gain and sale.
- Before/after feedback, plus warnings for wrong attachment, wet or frozen site, grounded machine and reserve fuel.
- A receipt that stays in the dialog with the seal, before -> after condition, hours, litres drawn, wear and "Do another job".
- Deal visible before commitment: condition before -> after, switch time, fuel estimate against the 70 L tank with reserve, and repair cash.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Blade as a distinct asset with its own record and condition | partial | partial | no | own catalog row (`equipment.json:470-497`); machine list with condition gauge (`equipment-desk.tsx:247-289`); bay slot `:2063-2170` |
| Three prices, new / used / lease, instant delivery | yes | yes | no | dealer list `shop-dialog.tsx:157-174`; compare strip `:480-535`; `lead_time_days: 0` (`equipment.json:495`) |
| Used condition 58% and 2,000 h before purchase | no | no | no | used units mint at 58% and 2,000 h (`registry/machinery.ts:1169-1171`; `machinery.ts:654`); the shop shows only the used price (`shop-dialog.tsx:501-517`) |
| 2.1 m width and its job named | partial | partial | no | width renders (`shop-dialog.tsx:152-156`); the card prints raw capability `construct` and never "grading / snow" (`:175-184`) |
| Mount/switch with 0.5 h and 8 km/h travel | partial | partial | no | Mount button (`equipment-desk.tsx:2144-2165`); the bay only says configure quotes hours (`:2098-2103`); constants `machinery.ts:778-783`, math `:955-980` |
| Construct order adds +10% once per order | partial | partial | no | gain `infrastructure-assets.ts:111`; idempotent guard `:1085`, `:1571`; effect `work-orders.ts:348-369`; booking `registry-work-orders.ts:870-895` |
| Required attachment named before binding | partial | partial | no | `requiredAttachmentId` / `attachmentKind` stamped (`registry-work-orders.ts:881-894`) and enforced at dispatch (`machine-capability.ts:385-424`); no UI shows the chip |
| Blade suitability for grading vs dig/lift/carry | partial | partial | no | suitability table `application-constraints.ts:1972-1979`; misuse refusal with a detail string `:2001-2036` that no surface renders |
| Wet-site wear and fuel uplift | partial | partial | no | mud multiplies wear by 2.5 and fuel by 15% (`machinery.ts:159-169`, `:193-220`); no construct form shows it |
| Fuel from the loader tank with a 5 L reserve | partial | partial | no | reserve floor `machinery.ts:1399`, `:1457-1484`; Fuel card usable litres `equipment-desk.tsx:977-1010`; bay badge tank litres only `:2084-2090` |
| Service, repair, lay-up and sale of the attachment | partial | partial | no | dossier `equipment-desk.tsx:713-760`, care wizard `:840`; the bay offers only Mount `:2144-2165` |
| AI replay of the job | no | no | partial | `start_work_order` filed under workers (`decision-trace.ts:54`); no condition gain replayed |

Legend: yes = the mode exposes the task end to end; partial = data or a generic form exists but the player-facing step is incomplete; no = absent from that mode.

## Gaps

- **The blade is a slot chip, not a machine page.** The bay shows condition (`equipment-desk.tsx:2137-2143`) but not engine hours, service due, resale, last job or next action, all of which exist on the machine dossier (`equipment-desk.tsx:713-760`).
- **No Guided construct entry.** `action-catalog.ts` has no construct definition (only the field operations at `:168-316`), so a student never sees "Grade the yard" or "Clear snow".
- **No deal preview or receipt for the +10%.** The construct effect, the published gain and the once-per-order guard exist (`infrastructure-assets.ts:111`, `:1085`, `:1571`), but no card restates condition before -> after, hours, litres or wear; the result lives only as an Inbox line with a raw tool badge (`journal-panel.tsx:533`).
- **The switch cost is a sentence, not a number.** `ATTACH_SWITCH_HOURS = 0.5` and `SWITCH_TRAVEL_KMH = 8` (`machinery.ts:778-783`) never appear as a pill on the bay or in the Mount flow (`equipment-desk.tsx:2098-2103`).
- **Required attachment is invisible at booking.** A student can bind a construct order for a blade job with the bucket mounted and only discover the mismatch at dispatch, as a code (`machine-capability.ts:385-424`).
- **No site or wear warning.** Mud wear x2.5 and the fuel uplift (`machinery.ts:159-169`, `:193-220`) are absent from every construct surface.
- **Used purchase hides what you get.** $900 buys a 58% / 2,000 h unit (`registry/machinery.ts:1169-1171`), but the compare strip and the buy summary show price and delivery only (`shop-dialog.tsx:501-517`).
- **The shop card omits the job and the parent.** It names no "grading / snow" use and no "fits your skid loader" relationship; it prints raw capability and crop ids (`shop-dialog.tsx:175-184`).
- **The work-orders desk leaks engine language.** Rows print `order.operation` and `order.pausedReason` verbatim (`work-orders-desk.tsx:119-120`, `:137-139`), so a student reads `construct` or a pause code.
- **The AI trace files a construct job under workers.** `start_work_order` maps to the workers domain (`decision-trace.ts:54`), and no domain card shows the attachment, condition gain or fuel draw.
- **No distinct NAV line in the bay.** Each attachment is its own machine record, but the bay never shows its resale beside the loader's, so the separation is invisible.
- **(new) The bay drops duplicate or renamed attachments.** Slots are matched by `/bucket|blade|fork/` over the label and then by the first matching record (`equipment-desk.tsx:2105-2108`), so owning two blades, or a lease plus a purchase, shows one slot with no note about the other.
- **(new) The 1.2 T rating and the grade-only limit have no surface.** `ratedLoadT: 1.2` and `suitableConstructTasks: ["grade"]` are in the catalog (`equipment.json:489-490`); the gate can refuse `WRONG_ATTACHMENT` or `LOADER_OVERLOAD` with a detail (`application-constraints.ts:2009-2033`) that no card renders.

## Proposed UX

- **Shop card:** "Skid loader blade · 2.1 m", chips `Grading`, `Snow clearing`, `Fits your skid loader`, the three prices as a compare strip, and "Delivers today". A used row reads "$900 · 58% condition · 2,000 h".
- **Loader bay:** a header with the loader's tank gauge and `5 L reserve`, three slots with the mounted one highlighted, a `Switch 0.5 h · 8 km/h` pill on the bay, and every attachment record listed (duplicates and leases included) with its condition, hours and rated load.
- **Attachment detail:** condition gauge with a text value, engine hours, service due, fuel share of the loader tank, last job, resale, and a next-action line with `Mount`, `Service`, `Repair`, `Lay up` and `Sell`.
- **Structure job card:** structure picker with a required-attachment chip, a before -> after condition bar showing `+10`, estimated hours, litres and wear, a wet-site warning at x2.5, and a "once per work order" note with the order id.
- **Completion receipt:** the card stays open with the seal, `+10% structure condition (42% -> 52%)`, hours, litres drawn, wear and `Do another job`; a repeat attempt shows the completed receipt and posts nothing.
- **Primary flow:** notice a worn structure -> open it -> `Send loader` -> pick the blade -> preview gain, switch, fuel and wear -> confirm -> watch the order -> read the receipt -> service or sell the blade.
- **Mode labels:** a manual construct reads `Human`; a Night-resolved order `AI-assisted`; a cockpit replay `AI`.
- **Out of the way:** the yard/snow distinction is a filter chip on the job card, not a second panel.

## Data and server needs

- Return construct preview details on `start_work_order`: structure condition before/after, the capped 10-point gain, required attachment, estimated hours, fuel, wear multiplier and site trafficability (`registry-work-orders.ts:870-895`).
- Type the construct effect and its receipt on `WorkOrderView` so the job card can show status and the once-per-order result.
- Return the `configure_machine` switch quote (hours and travel) in its preview details; the engine already computes `switchHours` and `switchKm` (`machinery.ts:955-980`).
- Surface attachment hours, service due, fuel share, rated load and resale from the machine record (`equipment-desk.tsx:713-760`).
- Publish the loader's `fuelCapacityL` and reserve beside the attachment, not only in the global fuel card (`protocol.ts:3411-3418`).
- Keep `DealerMachineView` prices and lead time; add used condition and hours (`registry/machinery.ts:1169-1171`).

## Accessibility

- Keyboard: the structure picker, attachment picker and confirm are reachable in order; slot cards are buttons with `aria-pressed` (`equipment-desk.tsx:2113-2125`).
- Condition and fuel show text values beside every bar; no gauge is colour-only.
- Units: m, h, L, %, $, T attached to each number.
- Status uses an icon plus a word (`Mounted`, `Available`, `At reserve`).
- Reduced motion: the mount highlight and condition bar settle instantly.
- The job receipt is a polite live region; the condition gauge carries `aria-valuetext`; at 360 px the three slots stack in one column with 44 px Mount buttons and no horizontal scroll.

## Player mental model and learnability

- **Prerequisites:** the student knows the skid loader can mount different attachments and that a wider blade is for grading and snow.
- **Likely misconception:** the widest attachment is best for every job. The blade grades, but a structure job may still need the bucket; the job form must name the needed attachment.
- **First success:** mount the blade, grade the yard once, and see the structure or ground result with fuel and wear lines.
- **Teaching order:** blade as its own asset -> three prices -> mount and switch -> grading versus snow -> wear and service.
- **Safe practice:** one light grading job on a dry yard before a winter snow job.

## Usability risks

- **Taking the blade to a job that needs the bucket** - prevention: the work-order form shows the required attachment as a chip; recovery: the refusal names the bucket and links to the switch.
- **Working a wet or frozen site** - prevention: the weather wear warning appears before the order binds; recovery: wait, force with the visible x2.5 wear, or repair first.
- **Reading the blade as a separate vehicle** - prevention: the row names the loader as its base; recovery: the Holdings row and NAV line keep the parent link.
- **Trust risk: reading the fuel estimate as settled litres** - prevention: the order card marks litres `(estimate)` and the receipt puts estimate and actual side by side; recovery: the job report replaces the estimate with actuals.
- **(new) A duplicate blade mistaken for the mounted one** - prevention: every attachment record is listed with id, condition and mounted state; recovery: the duplicate note explains which record is mounted.

## Emotional experience and pacing

- **Before:** the urge to tidy the whole farmstead.
- **During:** broad, satisfying passes with visible ground change.
- **After:** a clean yard and a worn edge that needs service.
- **Peak and ending:** the first cleared yard is the peak; the service-or-sell choice is the ending. Remove the feeling that a pass might not have counted.

## Juice and feedback moments

- **Snow clear** (level 3): the drift thins along the blade path and the yard brightens; reduced motion: cleared tiles appear instantly; sound: blade scrape, opt-in.
- **Grading pass** (level 2): a level line settles on the ground strip; reduced motion: final line; sound: gravel, opt-in.
- **Switch attachment** (level 2): the blade drops into the bay and the mount pill shows 0.5 h; reduced motion: instant swap; sound: pin click, opt-in.
- **Wear chip** (level 1): the condition text updates after the job; reduced motion: same; sound: none.

## Open questions

- Should grading and snow clearing share one quiet pass or have separate juice budgets?
- Does a student understand why the wider blade is not always the right attachment?
- Is 2.1 m meaningful on the map, or just a number on the shop card?

## Acceptance criteria

- [ ] A student can buy, mount, work and sell the blade without JSON or a tool name.
- [ ] The blade is distinct from the loader in Holdings and NAV.
- [ ] New/used/lease prices are labelled, and used shows 58% and 2,000 h before purchase.
- [ ] Switch time and travel are shown as 0.5 h and 8 km/h.
- [ ] A construct order adds 10% exactly once, with an in-dialog receipt.
- [ ] Fuel comes from the loader tank and the 5 L reserve is respected.
- [ ] Service, repair, lay-up and sale settle once from the attachment detail.
- [ ] Refusals are specific and non-destructive, and a grade-only blade is refused for dig/lift/carry with a named reason.
- [ ] The AI cockpit can replay the blade choice, job and condition gain.
- [ ] No raw tool name, JSON or attachment id appears on the shop card, job card or receipt.
- [ ] Every number is bounded and unit-labelled (m, h, L, %, $, T).
- [ ] At 360 px there is no horizontal overflow, slots and buttons are 44 px, and axe reports no serious/critical violations.
- [ ] A test names the once-per-order condition gain and the reserve-fuel refusal.

## Core dependencies (out of scope)

- Construction condition gain and wear math are engine-side (`infrastructure-assets.ts:111`, `machinery.ts:159-220`).
- Configure-before-bind refusal is a core workflow dependency shared with the bucket and forks.
- Per-attachment economics are not yet evidenced; the UI should show actuals, not promises.
- How attachments enter the NAV breakdown is a scoring decision the UI cannot change.
