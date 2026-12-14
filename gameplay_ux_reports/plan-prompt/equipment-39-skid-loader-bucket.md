# Skid loader bucket - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-39-skid-loader-bucket.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - buying, mounting, construction work, repair and sale are reachable as generic forms and the machine dossier shows condition, hours and fuel, but the bucket has no distinct identity, loader bay, construct job card or once-per-order receipt in the dashboard.

## What the prompt asks for

- Make the attachment a real, distinct machine - not a free label on the loader.
- Teach acquisition: new $1,500, used $750, lease $40/month, instant delivery.
- Show mount/switch cost (0.5 h, 8 kph travel) and the self-propelled nature.
- Make construction work concrete: a bound `construct` work order adds 10% structure condition, once per work order.
- Show wear, fuel from the loader's 70 L tank at 5 L/h, service, lay-up and resale.
- Expose condition, hours, attachment state and the next action.
- Guided Farm: Shop card, "Work on structure" chore, structure quick action "Send loader", Inbox construction report, journal, Holdings attachment slot.
- Manual: machinery tools (buy, lease, configure, start construct order, service, repair, lay up, sell) and an attachment picker.
- AI cockpit: a trace of the attachment choice, construct order, condition gain and resale.
- Before/after feedback, warnings for wrong attachment, wet site, grounded attachment, fuel reserve; distinctness from the loader; idempotency.
- Accessibility: keyboard attachment and structure pickers, text condition and fuel, units m/h/L/%/$, icon plus text status, reduced motion, screen-reader condition gauge.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Shop card: 1.8 m, Construction, delivers immediately, $1,500 / $750 / $40, works with loader | no | partial | no | The bucket is its own catalog entry with all three prices (`equipment.json:441-469`), but the shop shows one generic `Buy machinery` button (`shop-dialog.tsx:124-133`) |
| Loader bay with three attachment slots and a `switch: 0.5 h` pill | no | no | no | No bay component; `attachmentId` appears as a raw machine field (`equipment-desk.tsx:432-442`) and in the parts table (`equipment-desk.tsx:1076-1143`) |
| Attachment detail: condition, hours, service due, fuel share, last job, next action | partial | partial | no | Machine dossier shows condition, engine hours, service marker, fuel gauge and resale (`equipment-desk.tsx:758-977`); fuel is the loader's tank, never labelled as a share |
| Construct job card: structure, +10% before/after, order id, hours, fuel, once per order | no | no | no | `construct` work orders accept `structureId`/`assetId` and stamp a fixed 10% gain (`registry-work-orders.ts:404-470`; gain `infrastructure-assets.ts:110`); `start_work_order` is a generic form |
| Wrong-attachment refusal with a switch shortcut | no | no | no | The engine validates the required attachment (`registry-work-orders.ts:461-476`); no UI names it before submit |
| Wet-site wear x2.5 warning with fuel cost | partial | no | no | Field trafficability warnings only when a field is linked (`equipment-desk.tsx:866-899`); no structure-site wetness or wear multiplier |
| Fuel from the loader tank and the 5 L reserve | partial | partial | no | Dossier fuel gauge (`equipment-desk.tsx:775-787`); reserve constant (`machinery.ts:1461`) is never shown |
| Bucket distinct from the loader in Holdings and NAV | partial | partial | no | Separate catalog entry (`equipment.json:412-469`) and parts table row; the Holdings card aggregates inventory by product (`holdings-card.tsx`) |
| Idempotent 10% once per work order | no | no | no | The engine caps a single job at 10% (`registry-work-orders.ts:425-455`); no receipt shows a repeat was refused |
| AI cockpit replay of the same job | no | no | no | Decision trace groups tool calls by round only (`decision-trace.ts:166-243`) |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- The bucket has no identity of its own in the interface. It is a catalog entry (`equipment.json:441-469`) and at best a parts-table row under the loader (`equipment-desk.tsx:1076-1143`), never a titled asset with its own price, condition and hours.
- The mount is invisible as a state: `configure_machine` (`machinery-configure.ts:37`) can bind an attachment and the engine charges `ATTACH_SWITCH_HOURS = 0.5` and `SWITCH_TRAVEL_KMH = 8` (`machinery.ts:814-819`), but no screen shows the current binding, the switch cost or the travel.
- The shop teaches none of the three acquisition paths: buy new, buy used (condition 58, 2,000 h per the prompt) and lease are all behind one generic button (`shop-dialog.tsx:124-133`).
- There is no construct job card: the work order accepts structure or asset ids and stamps the fixed gain (`registry-work-orders.ts:404-470`), but hours, fuel, wear and expected condition gain are not previewed, and a repeat job can look like it should add another 10%.
- Wrong-attachment refusal happens after submit. The required attachment is an engine check (`registry-work-orders.ts:461-476`), not a pre-submit line with a `Switch` button.
- Wet-site wear is not surfaced for structure sites; only field-condition warnings exist (`equipment-desk.tsx:866-899`).
- Fuel share is implied but never stated: the loader has the 70 L tank and 5 L/h (`equipment.json:412-440`), yet the attachment panel does not say "fuel comes from the loader".
- The machine-care wizard (`machine-care-wizard.tsx:27-95`) treats the bucket and the loader as interchangeable "machines", so the attachment-as-asset idea is lost.
- No service-due or next-action line ties the bucket's wear to the next construct job.

## Proposed UX

- **Loader bay** in the Equipment desk: the skid loader with three attachment slots (bucket, blade, forks), the mounted one highlighted, a `Switch: 0.5 h · 8 km/h` pill, and each slot showing condition and a suitability line ("bucket - dig, lift, carry").
- **Attachment detail** for the bucket: condition gauge with number, engine hours, service due, "fuel from the loader - 70 L tank, 5 L/h, 5 L reserve", last job and one next-action line.
- **Shop card** for the bucket: width 1.8 m, `Construction`, `Delivers immediately`, a three-way price control (`New $1,500 / Used $750 / Lease $40/mo`), and "Works with your skid loader".
- **Construct job card**: structure picker with condition before/after (`+10%`), the fixed work-order id, hours, fuel, wear and a `Once per work order` note; the required attachment is named before binding, and a mismatch shows `Switch to blade (0.5 h)` inside the refusal.
- **Wet-site warning**: "Site is too wet - wear x2.5, fuel +Y L" with `Wait` or `Work anyway` before the order is queued.
- **Completion receipt**: "Structure condition 42% -> 52% (+10%, order WO-17)", "Diesel -18 L", "Bucket condition -2", "Service due in 12 h" - and a repeat attempt shows the existing receipt with no new 10%.
- **Primary flow:** notice a worn structure -> open the loader bay -> mount the bucket -> start a construct order -> read the preview -> confirm -> completion receipt -> service or the next structure.
- **Mode labels:** mounted and worked from Guided Farm reads `Guided Farm · Human`; a leased bucket reads `Human` with a lease chip; the cockpit replay reads `AI`.

## Data and server needs

- Extend `MachineView` (`protocol.ts` machine fields) with attachment slots, current attachment, switch hours, switch km and each attachment's condition, hours, service-due and supported construct tasks; `configure_machine` already validates and stamps the pairing (`machinery-configure.ts:37-260`).
- Project the bucket as its own asset record with price basis (new/used/lease), condition and hours instead of folding it into the loader's parts table.
- Add a typed `ConstructJobView`: required attachment, structure condition before/after, order id, hours, fuel, wear, site wetness and the once-per-order flag, fed by the `start_work_order` dry run (`registry-work-orders.ts:404-470`).
- Surface `ATTACH_SWITCH_HOURS`, `SWITCH_TRAVEL_KMH`, `CONSTRUCT_CONDITION_GAIN_PCT` and `FUEL_TANK_RESERVE_L` from the server payload rather than hard-coding them in the client (`machinery.ts:814-819`, `infrastructure-assets.ts:110`, `machinery.ts:1461`).
- Include the loader's tank level and fuel share in the construct preview so the "loader tank, not bucket tank" line is data-backed.
- Keep the lien check on sale in the preview payload (`sell_machine` data) so the refusal can name the lien.
- No new route: the session context and machinery tools carry the data.

## Accessibility

- Keyboard: the attachment picker is a radio group, the structure picker is a searchable list, and the price control is a segmented radio; all with visible focus.
- Condition and fuel are text plus gauge ("Condition 46%", "Fuel 34 L of 70 L"), never colour alone.
- Units are explicit: m, h, L, L/h, %, $.
- Status is icon plus word (`Mounted`, `Grounded`, `Service due`).
- Reduced motion: the mount highlight and condition bar update instantly.
- The condition gauge exposes `role="meter"` with a label and value; the receipt is announced politely.

## Player mental model and learnability

- **Prerequisites:** the student knows a skid loader is a machine and that attachments change what it can do.
- **Likely misconception:** an attachment is a free label on the loader. The bucket has its own price, condition, hours and holdings row; the loader bay and attachment detail must show that separation.
- **First success:** buy or lease the bucket, mount it with the 0.5 h switch, and complete one construct order that raises a structure by 10%.
- **Teaching order:** attachment as an asset -> three prices -> mount and switch -> the construct order -> fuel and wear -> service and sale.
- **Safe practice:** one small structure job with a forgiving site lets the first construct order finish without a breakdown.

## Usability risks

- **Expecting a second construct order to add another 10%** - prevention: the job card carries a `Once per work order` note and the order id; recovery: a repeat attempt shows the completed receipt and posts nothing.
- **Starting a job with the wrong attachment mounted** - prevention: the work-order form names the required attachment before binding; recovery: "This job needs the blade" with a one-click switch.
- **Running on a wet site for the extra pass** - prevention: the site warning shows wear x2.5 and the extra fuel; recovery: wait or pick another structure, and the condition gauge shows the wear.
- **Trust risk: assuming the loader's tank is the bucket's tank** - prevention: the detail says "fuel from the loader's 70 L tank, 5 L reserve"; recovery: refuel the loader and re-queue the work.

## Emotional experience and pacing

- **Before:** practical pride in having the right tool.
- **During:** satisfying, visible work as the structure condition climbs.
- **After:** a clean receipt and a tidy Holdings slot.
- **Peak and ending:** the "+10% structure condition" receipt is the peak; the service-or-sell decision is the ending. Remove the feeling that the bucket is a nameless button.

## Juice and feedback moments

- **Mount confirm** (level 2): the bucket snaps into its slot and the other two dim; reduced motion: instant highlight; sound: pin click, opt-in.
- **Construct complete** (level 3, milestone): the structure bar rises by one segment and the job card stamps complete; reduced motion: final bar; sound: gravel scoop, opt-in.
- **Wear chip** (level 1, decision surface): condition text and icon update after the job; reduced motion: same; sound: none.
- **Sale** (level 1): resale value and fees show before confirm; reduced motion: same; sound: none.

## Open questions

- Does 10% per work order make the bucket feel useful or capped too quickly?
- Are three near-identical loader attachments distinguishable enough in NAV and Holdings?
- Is leasing at $40/month understood as a real alternative to buying by the first season?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can buy, mount, work and sell the bucket without JSON.
- [ ] The bucket is distinct from the loader and appears separately in NAV.
- [ ] The three prices are labelled new/used/lease.
- [ ] The switch time and travel are shown.
- [ ] A construct order changes structure condition by 10% exactly once.
- [ ] Fuel comes from the loader tank and the reserve is respected.
- [ ] Wear, service, repair and lay-up are reachable and settle once.
- [ ] Refusals are specific and non-destructive.

## Core dependencies (out of scope)

- Construction condition gain and wear math live in the engine.
- Configure-before-bind may currently be refused; that is a core workflow dependency.
- The economics of each attachment are not yet evidenced; the UI should show actual costs and returns rather than promised ones.
- Used-equipment condition and lease terms are catalog and engine facts.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-08-equipment-fleet.md`):
  - machine identity page
  - loader bay
- **Still open** (this report's own Gaps):
  - The bucket has no identity of its own in the interface. It is a catalog entry (`equipment.json:441-469`) and at best a parts-table row under the loader (`equipment-desk.tsx:1076-1143`), never a titled asset with its own price, condition and hours. - _likely addressed - verify_ (wave: "loader bay")
  - The mount is invisible as a state: `configure_machine` (`machinery-configure.ts:37`) can bind an attachment and the engine charges `ATTACH_SWITCH_HOURS = 0.5` and `SWITCH_TRAVEL_KMH = 8` (`machinery.ts:814-819`), but no screen shows the current binding, the switch cost or the travel. - still open
  - The shop teaches none of the three acquisition paths: buy new, buy used (condition 58, 2,000 h per the prompt) and lease are all behind one generic button (`shop-dialog.tsx:124-133`). - still open
  - There is no construct job card: the work order accepts structure or asset ids and stamps the fixed gain (`registry-work-orders.ts:404-470`), but hours, fuel, wear and expected condition gain are not previewed, and a repeat job can look like it should add another 10%. - still open
  - Wrong-attachment refusal happens after submit. The required attachment is an engine check (`registry-work-orders.ts:461-476`), not a pre-submit line with a `Switch` button. - still open
  - Wet-site wear is not surfaced for structure sites; only field-condition warnings exist (`equipment-desk.tsx:866-899`). - still open
  - Fuel share is implied but never stated: the loader has the 70 L tank and 5 L/h (`equipment.json:412-440`), yet the attachment panel does not say "fuel comes from the loader". - _likely addressed - verify_ (wave: "loader bay")
  - The machine-care wizard (`machine-care-wizard.tsx:27-95`) treats the bucket and the loader as interchangeable "machines", so the attachment-as-asset idea is lost. - _likely addressed - verify_ (wave: "loader bay")
  - No service-due or next-action line ties the bucket's wear to the next construct job. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
