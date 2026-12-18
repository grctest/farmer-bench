# Skid loader bucket - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/equipment-39-skid-loader-bucket.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

**Partially supported** - the bucket is still a real catalog attachment with its own price, condition, fuel share and a three-slot loader bay, and the engine still enforces attachment matching, the 0.5 h switch, mud wear, the rated-load gate and a once-per-order 10% construct gain. Nothing has moved on the player surface: there is no Guided construct job, no +10% preview with hours/fuel/site multiplier, no order receipt, no switch-time pill, no attachment detail page for hours/service/lay-up/resale, and the used bucket's condition 58% and 2,000 h are still invisible at the till. New this run: the bay classifies loaders and attachments by name regex, so a second bucket (or any renamed attachment) never appears, and the bucket's 0.8 T rating is never shown even though the construct gate can refuse an overload.

## What the prompt asks for

- Make the attachment a real, distinct machine, not a free label on the loader.
- Teach acquisition: new $1,500, used $750, lease $40/month, instant delivery.
- Show mount/switch cost (0.5 h, 8 kph travel) and the self-propelled nature.
- Make construction work concrete: a bound `construct` work order adds 10% structure condition, once per work order.
- Show wear, fuel from the loader's 70 L tank at 5 L/h, service, lay-up and resale.
- Expose condition, hours, attachment state and the next action.
- Guided Farm: shop card, "Work on structure" chore, structure quick action "Send loader", Inbox construction report, journal, Holdings attachment slot.
- Manual: machinery tools (buy, lease, configure, start construct, service, repair, lay up, sell), attachment picker.
- AI cockpit: a trace of the attachment choice, construct order, condition gain and resale.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Bucket as a distinct asset | yes | yes | no | catalog row 1.8 m, $1,500, rated 0.8 T, dig/lift/carry (`equipment.json:441-468`); bay slot (`equipment-desk.tsx:2063-2170`) |
| Three prices labelled new/used/lease | yes | yes | no | dealer list `shop-dialog.tsx:157-174`; compare strip `:480-535` |
| Used condition and hours beside $750 | no | no | no | used units mint at condition 58 and 2,000 h (`registry/machinery.ts:1169-1171`; `machinery.ts:654`); the dealer view shows price only (`shop-dialog.tsx:501-517`) |
| Switch time and travel shown | partial | partial | no | `ATTACH_SWITCH_HOURS = 0.5`, `SWITCH_TRAVEL_KMH = 8` (`machinery.ts:778-783`), priced `:955-980`; the bay only says the configure action quotes them (`equipment-desk.tsx:2098-2103`) |
| Mount / switch attachment | yes | yes | no | Mount button per slot (`equipment-desk.tsx:2144-2165`) over `configure_machine` |
| Three-slot loader bay | yes | yes | no | `equipment-desk.tsx:2043-2177` |
| Construct work order with +10% once | partial | partial | no | effect shape `work-orders.ts:348-369`; gain `infrastructure-assets.ts:111`; guard `:1085`, `:1571` |
| +10% preview, hours, fuel, site multiplier before binding | no | no | no | construct branch stamps the effect (`registry-work-orders.ts:870-895`) but no card previews it |
| Required attachment named before binding | partial | partial | no | stamped `registry-work-orders.ts:881-894`; enforced `machine-capability.ts:385-424`; the form shows no chip |
| Fuel from the loader tank and reserve | partial | partial | no | reserve floor `machinery.ts:1399`, `:1457-1484`; bay fuel badge `equipment-desk.tsx:2084-2090`; reserve only in the Fuel card `:977-1010` |
| Wear, service, repair, lay-up, resale | partial | partial | no | machine dossier hours/service/resale (`equipment-desk.tsx:713-760`), care wizard `:840`; the bay shows condition only `:2137-2143` |
| Specific, non-destructive refusals | partial | partial | no | engine codes (`machine-capability.ts:393-404`, `:411-422`); no construct-specific copy in `language.ts` |
| Receipt with condition before/after | partial | partial | no | generic receipt stage (`action-dialog.tsx:115`, `:492-493`) |
| AI replay of the same job | no | no | partial | `start_work_order` filed under workers (`decision-trace.ts:54`) |

Legend: yes = a dedicated player-facing surface; partial = reachable through a generic form, list or engine text; no = absent.

## Gaps

- **No guided construct job.** `start_work_order` is a specialist tool with a very large fallback field list (`input-schema-fallbacks.json`); there is no "Work on structure" action in `DEFINITIONS` (`action-catalog.ts:157-316`).
- **The +10% is never previewed.** `CONSTRUCT_CONDITION_GAIN_PCT` (`infrastructure-assets.ts:111`) and the structure's before/after condition are engine data, but the booking form shows neither.
- **Order rows are raw.** The work-orders desk prints `order.operation` and `order.fieldId` (`work-orders-desk.tsx:119-120`); a construct order shows "construct" with no structure name, no attachment and no condition gain.
- **The once-per-order rule is invisible.** A repeat posts nothing because `lastConstructWorkOrderId` matches (`infrastructure-assets.ts:1085`, `:1571`), but the player sees no "already complete" note or receipt.
- **Wet-site wear is only an after-the-fact alert.** The 2.5x mud wear and 15% fuel uplift (`machinery.ts:159-169`, `:193-220`) surface as mud-work hours in a notice, not as a preview on the job.
- **The attachment card is thin.** The bay shows the attachment id, a name and a condition percentage (`equipment-desk.tsx:2133-2143`); engine hours, service due, last job and next action are not there.
- **Mounted state is a raw id.** "Mounted: MSH-..." (`equipment-desk.tsx:2092-2096`).
- **The used listing hides what makes it used.** The shop shows $750 but not condition 58 or 2,000 h (`shop-dialog.tsx:501-517`), so new versus used is a price-only choice.
- **No reserve on the attachment.** Fuel is charged to the loader tank, but the 5 L floor is not shown beside the bucket.
- **Refusal copy is generic.** `IMPLEMENT_INCOMPATIBLE`, `NO_COVERED_STORAGE` and `SHED_FULL` (`machine-capability.ts:393-404`; `machinery-logistics.ts:1568-1597`) fall through to the humanised fallback.
- **(new) The bay is a name-regex, not an attachment inventory.** Loaders and attachments are classified by `/loader/`, `/bucket|blade|fork/` over the label (`equipment-desk.tsx:649-656`), and each slot finds the *first* matching record (`:2105-2108`). A second bucket, a renamed one, or a lease plus an owned one disappears from the bay with no explanation.
- **(new) The bucket's 0.8 T rating is invisible.** The catalog publishes `ratedLoadT: 0.8` and `suitableConstructTasks` (`equipment.json:460-461`), and the construct gate refuses `LOADER_OVERLOAD` with a ratio (`application-constraints.ts:2023-2034`), but no surface shows the rating before a job is booked.

## Proposed UX

- **Shop card:** "Skid loader bucket · 1.8 m · Construction · Delivers immediately · New $1,500 / Used $750 (condition 58%, 2,000 h) / Lease $40/month · Works with your skid loader." The used line carries its condition and hours.
- **Loader bay:** the base loader with its fuel and condition, then three slot cards (Bucket, Blade, Forks) where the mounted one is marked by word and highlight, a "switch 0.5 h" pill, and each attachment showing condition, engine hours, service due, fuel share and reserve, rated load and a next-action line.
- **Construct job dialog:** structure picker showing each structure's condition and the resulting +10%, work-order type, the required attachment named before binding ("This job needs the bucket"), hours, fuel, wear multiplier from the site, and a "once per work order" note with the order id. Start is disabled with each unmet reason named.
- **Job receipt:** structure, condition before/after (+10%), hours, fuel, wear, cash, with "Work another structure" and "Service".
- **Primary flow:** buy or lease -> mount with the 0.5 h switch -> pick a structure -> preview the +10% -> start and activate -> read the receipt -> service or sell.
- **Mode labels:** guided construction `Guided Farm · Human`, a hired operator `Human + advisor`, the replay `AI`.

## Data and server needs

- Add used condition and engine hours to `DealerMachineView` from the acquisition constants (`registry/machinery.ts:1169-1171`; `machinery.ts:654`).
- Return a typed construct preview from `start_work_order`: structure name and condition before/after, condition gain, hours, fuel, wear multiplier, required attachment and sub-task (`registry-work-orders.ts:870-895`).
- Extend `WorkOrderView` with structure id/name, `conditionGain`, `requiredAttachmentId` and `subTask`, and render them (`work-orders-desk.tsx:119-139`).
- Project attachment engine hours, service due, rated load and resale into the bay record (`equipment-desk.tsx:2043-2177`).
- Show the 5 L reserve and usable fuel on the attachment card from the loader tank (`protocol.ts:3411-3418`).
- Replace the label-regex slot matching with the farm's actual attachment records, including duplicates and leases (`equipment-desk.tsx:649-656`, `:2105-2108`).
- Map `IMPLEMENT_INCOMPATIBLE`, `NO_COVERED_STORAGE`, `SHED_FULL`, `ALREADY_LAID_UP` and `ALREADY_DRAWN_OUT` to plain copy with next steps.
- Add a completed-order marker so a repeat attempt shows the receipt and posts nothing.

## Accessibility

- Keyboard: attachment picker, structure picker, preview and confirm are native controls in a focus-trapped dialog.
- Condition and fuel are text values, not gauge-only.
- Units: m, h, L, %, $, T, always visible.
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
- **(new) A second bucket silently missing from the bay** - prevention: the bay lists every attachment record with its id and state; recovery: a duplicate/lease note explains which one is mounted.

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
