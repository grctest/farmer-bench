# Skid loader bucket - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-39-skid-loader-bucket.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the bucket is a real catalog machine with its own price, condition, fuel share and a three-slot loader bay, and the engine enforces attachment matching, 0.5 h switch time, mud wear and a once-per-order 10% construct gain, but there is no guided construct job, no +10% preview, no order receipt, and the used bucket's condition and hours are invisible at the till.

## What the prompt asks for

- Make the attachment a real, distinct machine, not a free label on the loader.
- Teach acquisition: new $1,500, used $750, lease $40/month, instant delivery.
- Show mount/switch cost (0.5 h, 8 kph travel) and the self-propelled nature.
- Make construction work concrete: a bound `construct` work order adds 10% structure condition, once per work order.
- Show wear, fuel from the loader's 70 L tank at 5 L/h, service, lay-up and resale.
- Expose condition, hours, attachment state and the next action.
- Guided Farm: shop card, "Work on structure" chore, structure quick action "Send loader", Inbox construction report, journal, Holdings attachment slot.
- Manual: machinery tools (buy, lease, configure, start construct, service, repair, lay up, sell), attachment picker.
- AI cockpit: trace of attachment choice, construct order, condition gain and resale.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Bucket as a distinct asset | yes | yes | no | its own catalog row (`equipment.json:441-468`) and machine record; loader bay slot (`equipment-desk.tsx:2112-2188`) |
| Three prices labelled new/used/lease | yes | yes | no | shop dialog prices (`shop-dialog.tsx:285-301,352-421`) from `DealerMachineView` (`protocol.ts:2895-2914`) |
| Used condition and hours beside $750 | no | no | no | engine mints used at condition 58 and 2,000 h (`machinery.ts:701,1179-1193`); the dealer view carries no condition or hours |
| Switch time and travel shown | partial | partial | no | `ATTACH_SWITCH_HOURS = 0.5` (`machinery.ts:823`); planner `switchHours` (`machinery.ts:1004-1012`); the bay only says "if published" (`equipment-desk.tsx:2106-2110`) |
| Mount / switch attachment | yes | yes | no | Mount button (`equipment-desk.tsx:2161-2183`) over `configure_machine` (`machinery-configure.ts:34-735`) |
| Three-slot loader bay | yes | yes | no | `equipment-desk.tsx:2071-2190` |
| Construct work order with +10% once | partial | partial | no | `construct_structure` effect (`work-orders.ts:341-370`); gain `infrastructure-assets.ts:110`; idempotency `infrastructure-assets.ts:1093,1129-1132` |
| +10% preview, hours, fuel, site multiplier before binding | no | no | no | planner fields exist (`work-orders.ts:341-370`; `machinery.ts:198-214`) but the form is the specialist `start_work_order` |
| Required attachment named before binding | partial | partial | no | engine refuses `IMPLEMENT_INCOMPATIBLE` (`machine-capability.ts:387-450`); the form does not name the requirement first |
| Fuel from the loader tank and reserve | partial | partial | no | loader fuel stamp (`machinery.ts:130-160`); bay note (`equipment-desk.tsx:2106-2110`); reserve only in the Fuel card |
| Wear, service, repair, lay-up, resale | partial | partial | no | workshop groups and machine dossier (`equipment-desk.tsx:67-72,632-760`); bay shows condition only (`equipment-desk.tsx:2151-2160`) |
| Specific, non-destructive refusals | partial | partial | no | engine codes; `language.ts` has no construct-specific copy |
| Receipt with condition before/after | partial | partial | no | generic action receipt (`action-dialog.tsx:883-930`) |
| AI replay of the same job | no | no | partial | domain trace only (`decision-trace.ts:20-101`) |

Legend: yes = a dedicated player-facing surface; partial = reachable through a generic form, list or engine text; no = absent.

## Gaps

- **No guided construct job.** `start_work_order` is a specialist tool with a very large fallback field list (`input-schema-fallbacks.json`); there is no "Work on structure" action in `DEFINITIONS` (`action-catalog.ts:153-...`).
- **The +10% is never previewed.** `CONSTRUCT_CONDITION_GAIN_PCT` (`infrastructure-assets.ts:110`) and the structure's before/after condition are engine data, but the booking form shows neither.
- **Order rows are raw.** The work-orders desk prints `order.operation` and `order.fieldId` (`work-orders-desk.tsx:110-150`); a construct order shows "construct" with no structure name, no attachment and no condition gain.
- **The once-per-order rule is invisible.** A repeat posts nothing because `lastConstructWorkOrderId` matches (`infrastructure-assets.ts:1093,1129-1132`), but the player sees no "already complete" note or receipt.
- **Wet-site wear is only an after-the-fact alert.** The 2.5x mud wear and 15% fuel uplift (`machinery.ts:198-214`) surface as mud-work hours in a notice (`observe-alerts.ts:1651-1656`), not as a preview on the job.
- **The attachment card is thin.** The bay shows the attachment id, a name and a condition percentage (`equipment-desk.tsx:2147-2160`); engine hours, service due, last job and next action are not there.
- **Mounted state is a raw id.** "Mounted: MSH-... `equipment-desk.tsx:2100-2104`.
- **The used listing hides what makes it used.** The shop shows $750 but not condition 58 or 2,000 h (`shop-dialog.tsx:285-301`), so new versus used is a price-only choice.
- **No reserve on the attachment.** Fuel is charged to the loader tank, but the 5 L floor is not shown beside the bucket.
- **Refusal copy is generic.** `IMPLEMENT_INCOMPATIBLE`, `NO_COVERED_STORAGE` and `SHED_FULL` fall through to the humanised fallback (`language.ts:390-391`).

## Proposed UX

- **Shop card:** "Skid loader bucket · 1.8 m · Construction · Delivers immediately · New $1,500 / Used $750 (condition 58%, 2,000 h) / Lease $40/month · Works with your skid loader." The used line carries its condition and hours.
- **Loader bay:** the base loader with its fuel and condition, then three slot cards (Bucket, Blade, Forks) where the mounted one is marked by word and highlight, a "switch 0.5 h" pill, and each attachment showing condition, engine hours, service due, fuel share and reserve, and a next-action line.
- **Construct job dialog:** structure picker showing each structure's condition and the resulting +10%, work-order type, the required attachment named before binding ("This job needs the bucket"), hours, fuel, wear multiplier from the site, and a "once per work order" note with the order id. Start is disabled with each unmet reason named.
- **Job receipt:** structure, condition before/after (+10%), hours, fuel, wear, cash, with "Work another structure" and "Service".
- **Primary flow:** buy or lease -> mount with the 0.5 h switch -> pick a structure -> preview the +10% -> start and activate -> read the receipt -> service or sell.
- **Mode labels:** guided construction `Guided Farm · Human`, a hired operator `Human + advisor`, the replay `AI`.

## Data and server needs

- Add used condition and engine hours to `DealerMachineView` (`protocol.ts:2895-2914`) from the acquisition constants (`machinery.ts:701,1179-1193`).
- Return a typed construct preview from `start_work_order`: structure name and condition before/after, condition gain, hours, fuel, wear multiplier, required attachment and sub-task (`work-orders.ts:341-370`).
- Extend `WorkOrderView` with structure id/name, `conditionGain`, `requiredAttachmentId` and `subTask`, and render them (`work-orders-desk.tsx:110-150`).
- Project attachment engine hours and service due into the bay record (`equipment-desk.tsx:2112-2188`).
- Show the 5 L reserve and usable fuel on the attachment card from the loader tank (`protocol.ts:2936-2943`).
- Map `IMPLEMENT_INCOMPATIBLE`, `NO_COVERED_STORAGE`, `SHED_FULL`, `ALREADY_LAID_UP` and `ALREADY_DRAWN_OUT` to plain copy with next steps (`language.ts`).
- Add a completed-order marker so a repeat attempt shows the receipt and posts nothing.

## Accessibility

- Keyboard: attachment picker, structure picker, preview and confirm are native controls in a focus-trapped dialog.
- Condition and fuel are text values, not gauge-only.
- Units: m, h, L, %, $, always visible.
- Status uses icon plus text.
- Reduced motion: the mount highlight and condition bar jump to the new state.
- Screen readers get the condition gauge as a meter with a value text.
- At 360 px the three slot cards stack and the mounted slot is marked by word as well as highlight, with no horizontal overflow.

## Player mental model and learnability

- **Prerequisites:** the student knows a skid loader is a machine and that attachments change what it can do.
- **Likely misconception:** an attachment is a free label on the loader. The bucket has its own price, condition, hours and Holdings row; the loader bay and attachment detail must show that separation.
- **First success:** buy or lease the bucket, mount it with the 0.5 h switch, and complete one construct order that raises a structure by 10%.
- **Teaching order:** attachment as an asset -> three prices -> mount and switch -> the construct order -> fuel and wear -> service and sale.
- **Safe practice:** one small structure job on a forgiving site lets the first construct order finish without a breakdown.

## Usability risks

- **Expecting a second construct order to add another 10%** - prevention: the job card carries a "once per work order" note and the order id; recovery: a repeat attempt shows the completed receipt and posts nothing.
- **Starting a job with the wrong attachment mounted** - prevention: the form names the required attachment before binding; recovery: "This job needs the bucket" with a switch shortcut.
- **Running a wet site for the extra pass** - prevention: the site line shows the 2.5x wear and the fuel uplift; recovery: wait or choose another structure, and the condition gauge shows the wear.
- **Assuming the loader's tank is the bucket's tank** - prevention: the card shows the fuel share from the loader's 70 L tank and the reserve; recovery: refuel the loader and queue the work.
- **Trust risk: the bucket's condition read as the loader's** - prevention: both are shown and named, and Holdings keeps separate rows; recovery: the Service action names the asset it services.
- **A grounded attachment disabled with no reason** - prevention: the action stays visible with "Grounded - repair first" and the condition; recovery: Repair is one click from the reason.

## Emotional experience and pacing

- **Before:** practical pride in having the right tool.
- **During:** satisfying, visible work as the structure condition climbs.
- **After:** a clean receipt and a tidy Holdings slot.
- **Peak and ending:** the "+10% structure condition" receipt is the peak; the service-or-sell decision is the ending. Remove the feeling of booking a job blind.

## Juice and feedback moments

- **Mount confirm** (level 2): the bucket snaps into its slot and the other two dim; reduced motion: instant highlight; sound: pin click, opt-in.
- **Construct complete** (level 3): the structure bar rises by one segment and the job card stamps complete; reduced motion: final bar; sound: gravel scoop, opt-in.
- **Wear chip** (level 1): the condition text and icon update after the job; reduced motion: same; sound: none.
- **Sale** (level 1): resale value and fees shown before confirm; reduced motion: same; sound: none.

## Open questions

- Does 10% per work order make the bucket feel useful or capped too quickly?
- Are three near-identical loader attachments distinguishable enough in NAV and Holdings?
- Is leasing at $40/month understood as a real alternative to buying by the first season?

## Acceptance criteria

- [ ] A student can buy, mount, work and sell the bucket without JSON.
- [ ] The bucket is distinct from the loader and appears separately in NAV.
- [ ] The three prices are labelled new/used/lease, and the used one shows condition and hours.
- [ ] The switch time and travel are shown before confirming a mount.
- [ ] A construct order changes structure condition by 10% exactly once.
- [ ] The +10% preview, hours, fuel and site multiplier are shown before binding.
- [ ] Fuel comes from the loader tank and the reserve is respected and visible.
- [ ] Wear, service, repair and lay-up are reachable and settle once.
- [ ] Refusals are specific and non-destructive.
- [ ] No raw attachment or structure id appears; both are picked with names and condition.
- [ ] The construct order ends in a receipt with condition before/after and a next step.
- [ ] A test asserts a repeated work order grants no second 10%.

## Core dependencies (out of scope)

- Construction condition gain and wear math live in the engine.
- The loader's rated-load, sub-task suitability and operator certification gates are engine rules.
- Whether the attachment can be configured before a work order is bound is a core workflow rule; the UI must follow the refusal it returns.
- The economics of each attachment are not yet evidenced; the UI should show actual costs and returns rather than promised ones.
