# Skid loader blade - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-40-skid-loader-blade.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the blade is a real catalog attachment with three labelled prices and a fixed slot in the Loader bay, and the engine can require it by id and grant +10 structure condition once per construct order; but Guided Farm has no construct chore, job preview or in-dialog receipt, the bay never shows the 0.5 h / 8 km/h switch, the attachment has no detail page for service, lay-up or sale, and no surface warns about wet-site wear or the 5 L reserve.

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
- A receipt that stays in the dialog with the seal, before → after condition, hours, litres drawn, wear and "Do another job".
- Deal visible before commitment: condition before → after, switch time, fuel estimate against the 70 L tank with reserve, and repair cash.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Blade as a distinct asset with its own record and condition | partial | partial | no | Attachment records are split out by label (`equipment-desk.tsx:654-661`) and listed as machines with a condition gauge (`equipment-desk.tsx:246-289`); catalog row `equipment.json:470-497` |
| Three prices, new / used / lease, instant delivery | yes | yes | no | Dealer card shows new, used, lease and lead time (`shop-dialog.tsx:277-298`); catalog `equipment.json:484-496` |
| Used condition 58% and 2,000 h before purchase | no | no | no | The shop shows only the used price (`shop-dialog.tsx:360-373`); the engine mints used units at 58% and 2,000 h (`machinery.ts:700-701`, `registry/machinery.ts:1179-1181`) |
| 2.1 m width and its job named | partial | partial | no | Width renders from the catalog (`shop-dialog.tsx:272-276`); the card prints capability `construct` and no "grading / snow" words (`shop-dialog.tsx:299-303`) |
| Mount/switch with 0.5 h and 8 km/h travel | partial | partial | no | Mount button per slot (`equipment-desk.tsx:2161-2183`); the bay only says the configure action quotes hours (`equipment-desk.tsx:2106-2111`); constants `machinery.ts:822-827`, switch math `machinery.ts:1004-1020` |
| Construct order adds +10% once per order | partial | partial | no | Published gain `infrastructure-assets.ts:110`; idempotent guard on `lastConstructWorkOrderId` (`infrastructure-assets.ts:1584-1599`, `:1676-1679`); effect shape `work-orders.ts:346-365`; booking `registry-work-orders.ts:404-469` |
| Required attachment named before binding | partial | partial | no | `requiredAttachmentId` / `attachmentKind` stamp the effect (`registry-work-orders.ts:450-458`) and are enforced at dispatch (`machine-capability.ts:384-424`); no UI shows the chip |
| Blade suitability for grading vs dig/lift/carry | partial | partial | no | Suitability table `application-constraints.ts:1979-1986`; misuse is refused with a detail string (`application-constraints.ts:2014-2027`) that no surface renders |
| Wet-site wear and fuel uplift | partial | partial | no | Mud multiplies wear by 2.5 (`machinery.ts:202`, `:234`); no construct form shows it |
| Fuel from the loader tank with a 5 L reserve | partial | partial | no | Reserve constant `machinery.ts:1469`; fuel card shows usable litres and reserve (`equipment-desk.tsx:982-1015`); the bay badge shows only tank litres (`equipment-desk.tsx:2092-2099`) |
| Service, repair, lay-up and sale of the attachment | partial | partial | no | Generic workshop groups and machine care wizard (`equipment-desk.tsx:801-810`, `:844-857`); the bay offers only Mount |
| AI replay of the job | no | no | partial | The trace groups tool calls by domain (`decision-trace-panel.tsx:177-260`); `start_work_order` is grouped under workers (`decision-trace.ts:57`) and no condition gain is replayed |

Legend: yes = the mode exposes the task end to end; partial = data or a generic form exists but the player-facing step is incomplete; no = absent from that mode.

## Gaps

- **The blade is a slot chip, not a machine page.** The bay shows condition (`equipment-desk.tsx:2151-2160`) but not engine hours, service due, resale, last job or next action, all of which exist on `MachineView` (`protocol.ts:2973-3029`).
- **No Guided construct entry.** `action-catalog.ts` has no construct definition; `start_work_order` falls through to the humanised specialist list (`action-catalog.ts:2674-2695`), so a student never sees "Grade the yard" or "Clear snow".
- **No deal preview or receipt for the +10%.** The construct effect, the published gain and the once-per-order guard exist, but no card restates condition before → after, hours, litres or wear; the result lives only as an Inbox line with a raw tool badge (`journal-panel.tsx:409`).
- **The switch cost is a sentence, not a number.** `ATTACH_SWITCH_HOURS = 0.5` and `SWITCH_TRAVEL_KMH = 8` (`machinery.ts:822-827`) never appear as a pill on the bay or in the Mount flow.
- **Required attachment is invisible at booking.** A student can bind a construct order for a blade job with the bucket mounted and only discover the mismatch at dispatch, as a code (`machine-capability.ts:387-424`).
- **No site or wear warning.** Mud wear x2.5 (`machinery.ts:202`) and the fuel estimate are absent from every construct surface.
- **Used purchase hides what you get.** $900 buys a 58% / 2,000 h unit (`machinery.ts:700-701`), but the compare strip and the buy summary show price and delivery only (`shop-dialog.tsx:360-373`, `action-summary.ts:274-320`).
- **The shop card omits the job and the parent.** It names no "grading / snow" use and no "fits your skid loader" relationship (`shop-dialog.tsx:245-317`).
- **The work-orders desk leaks engine language.** Rows print `order.operation` and `order.pausedReason` verbatim (`work-orders-desk.tsx:119`, `:137-139`), so a student reads `construct` or a pause code.
- **The AI trace files a construct job under workers.** `start_work_order` maps to the workers domain (`decision-trace.ts:57`), and no domain card shows the attachment, condition gain or fuel draw.
- **No distinct NAV line in the bay.** Each attachment is its own machine record, but the bay never shows its resale beside the loader's, so the separation is invisible.

## Proposed UX

- **Shop card**: "Skid loader blade · 2.1 m", chips `Grading`, `Snow clearing`, `Fits your skid loader`, the three prices as a compare strip, and "Delivers today". A used row reads "$900 · 58% condition · 2,000 h".
- **Loader bay**: a header with the loader's tank gauge and `5 L reserve`, three slots with the mounted one highlighted, and a `Switch 0.5 h · 8 km/h` pill on the bay. Each slot links to its detail page.
- **Attachment detail**: condition gauge with a text value, engine hours, service due, fuel share of the loader tank, last job, resale, and a next-action line with `Mount`, `Service`, `Repair`, `Lay up` and `Sell`.
- **Structure job card**: structure picker with a required-attachment chip, a before → after condition bar showing `+10`, estimated hours, litres and wear, a wet-site warning at x2.5, and a "once per work order" note with the order id.
- **Completion receipt**: the card stays open with the seal, `+10% structure condition (42% → 52%)`, hours, litres drawn, wear and `Do another job`; a repeat attempt shows the completed receipt and posts nothing.
- **Primary flow:** notice a worn structure -> open it -> `Send loader` -> pick the blade -> preview gain, switch, fuel and wear -> confirm -> watch the order -> read the receipt -> service or sell the blade.
- **Mode labels**: a manual construct reads `Human`; a Night-resolved order `AI-assisted`; a cockpit replay `AI`.
- **Out of the way**: the yard/snow distinction is a filter chip on the job card, not a second panel.

## Data and server needs

- Return construct preview details on `start_work_order`: structure condition before/after, the capped 10-point gain, required attachment, estimated hours, fuel, wear multiplier and site trafficability.
- Type the construct effect and its receipt on `WorkOrderView` so the job card can show status and the once-per-order result; today it carries operation, progress, machine and paused reason only (`protocol.ts:4104-4154`).
- Return the `configure_machine` switch quote (hours and travel) in its preview details; the engine already computes `switchHours` and `switchKm` (`machinery.ts:1004-1020`).
- Surface attachment hours, service due, fuel share and resale from `MachineView` (`protocol.ts:2973-3029`); no new fields are needed for those.
- Publish the loader's `fuelCapacityL` and reserve beside the attachment, not only in the global fuel card.
- Keep `DealerMachineView` as is; width, prices and lead time are already there (`protocol.ts:2895-2914`).

## Accessibility

- Keyboard: the structure picker, attachment picker and confirm are reachable in order; slot cards are buttons with `aria-pressed`.
- Condition and fuel show text values beside every bar; no gauge is colour-only.
- Units: m, h, L, %, $ attached to each number.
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
- [ ] Refusals are specific and non-destructive.
- [ ] The AI cockpit can replay the blade choice, job and condition gain.
- [ ] No raw tool name, JSON or attachment id appears on the shop card, job card or receipt.
- [ ] Every number is bounded and unit-labelled (m, h, L, %, $).
- [ ] At 360 px there is no horizontal overflow, slots and buttons are 44 px, and axe reports no serious/critical violations.
- [ ] A test names the once-per-order condition gain and the reserve-fuel refusal.

## Core dependencies (out of scope)

- Construction condition gain and wear math are engine-side (`infrastructure-assets.ts:110`, `machinery.ts:202`).
- Configure-before-bind refusal is a core workflow dependency shared with the bucket and forks.
- Per-attachment economics are not yet evidenced; the UI should show actuals, not promises.
- How attachments enter the NAV breakdown is a scoring decision the UI cannot change.
