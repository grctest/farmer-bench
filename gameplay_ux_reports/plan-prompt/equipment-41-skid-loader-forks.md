# Skid loader pallet forks - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-41-skid-loader-forks.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the forks are a real catalog attachment with three labelled prices, a fixed slot in the Loader bay and an engine suitability table (`lift`/`carry`), but there is no material-handling chore or pallet picker anywhere in the dashboard, no construct preview or receipt for the +10% gain, no switch-time pill, no rated-load readout, and no attachment detail for service, lay-up or resale.

## What the prompt asks for

- The forks as a distinct machine: new $1,650, used $825, lease $44/month, instant delivery.
- Mount/switch taught as 0.5 h at 8 km/h, self-propelled with the loader.
- Construction work concrete: a bound construct order adds 10% structure condition, once per order.
- Wear, 5 L/h fuel from the loader's 70 L tank, service, lay-up and resale shown.
- Condition, hours, attachment state and next action exposed.
- Guided Farm: shop card "Skid loader pallet forks", "Handle materials" chore, structure quick action, Inbox job report, journal, Holdings slot.
- Manual: machinery tools, attachment picker, construct work-order form.
- AI cockpit: a trace of the forks chosen, materials moved, condition gain and sale.
- Before/after feedback plus wrong-attachment, wet/grounded and reserve warnings.
- A receipt kept in the dialog after the material move or construct job, with "Do another".
- Deal visible before commitment: condition before → after, switch time, fuel estimate, 5 L reserve and the 70 L tank level.
- A night-resolution path that does not lose a queued job.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Forks as a distinct asset with condition | partial | partial | no | Split out by label (`equipment-desk.tsx:654-661`) and listed with a condition gauge (`equipment-desk.tsx:246-289`); catalog row `equipment.json:499-526` |
| Three prices, new / used / lease, instant delivery | yes | yes | no | Dealer card `shop-dialog.tsx:277-298`; catalog `equipment.json:513-525` |
| 1.2 m narrow width and material-handling job named | partial | partial | no | Width renders (`shop-dialog.tsx:272-276`); capabilities print `construct` and no "material handling" words (`shop-dialog.tsx:299-303`) |
| Mount/switch with 0.5 h and 8 km/h | partial | partial | no | Mount button (`equipment-desk.tsx:2161-2183`); only a sentence about quoted hours (`:2106-2111`); constants `machinery.ts:822-827` |
| Lift/carry suitability and rated load | partial | partial | no | `application-constraints.ts:1979-1986`; rating read only by the gate (`application-constraints.ts:2029-2041`); no UI shows 1.0 T |
| Construct order adds +10% once per order | partial | partial | no | Gain `infrastructure-assets.ts:110`; guard `:1584-1599`; effect `work-orders.ts:346-365`; booking `registry-work-orders.ts:404-469` |
| Required attachment named before binding | partial | partial | no | Stamped at booking (`registry-work-orders.ts:450-458`), enforced at dispatch (`machine-capability.ts:384-424`); no chip in the form |
| Queued job survives the Night resolve | partial | partial | no | Order status, pause reason and progress are published (`protocol.ts:4104-4154`), but the desk prints raw values (`work-orders-desk.tsx:119`, `:137-139`) |
| Fuel from the loader tank with reserve | partial | partial | no | Reserve `machinery.ts:1469`; global fuel card `equipment-desk.tsx:982-1015`; bay badge lacks the reserve (`:2092-2099`) |
| Service, repair, lay-up, sale | partial | partial | no | Generic workshop groups (`equipment-desk.tsx:801-810`) and care wizard (`:844-857`); the bay has only Mount |
| AI replay of the material move | no | no | partial | Trace groups rounds and domains (`decision-trace-panel.tsx:177-260`); no material-move domain or numbers |

Legend: yes = the mode exposes the task end to end; partial = data or a generic form exists but the player-facing step is incomplete; no = absent from that mode.

## Gaps

- **No material-handling verb.** Neither `action-catalog.ts` nor the tool registry has a pallet, material-lot or "handle materials" action; the forks can only join a construct order through the generic `start_work_order` specialist form (`action-catalog.ts:2674-2695`).
- **No pallet or lot picker.** The prompt wants the pallet or material lot chosen by name from the farm's own lists; the only inventory picker is the generic `lotId` option set (`entity-options.ts:430-490`).
- **No forks detail page.** The bay shows condition only (`equipment-desk.tsx:2151-2160`); hours, service due, resale, fuel share, last job and next action are never surfaced even though `MachineView` carries them (`protocol.ts:2973-3029`).
- **Rated load and overload are invisible.** The gate refuses `actual > rated` with a ratio (`application-constraints.ts:2029-2041`) and the configure form accepts `actualLoadT` and `misuseOverride`, but neither the 1.0 T rating nor a load input appears in the bay.
- **No construct card or receipt.** The +10%, the once-per-order rule and the order id appear only in an Inbox line whose badge is the raw tool name (`journal-panel.tsx:409`).
- **The switch is not priced on screen.** 0.5 h and 8 km/h exist (`machinery.ts:822-827`) but the bay says only that the configure action quotes them (`equipment-desk.tsx:2106-2111`).
- **Used purchase hides its condition.** The compare strip lists the used price alone (`shop-dialog.tsx:360-373`); the engine delivers 58% and 2,000 h (`machinery.ts:700-701`, `registry/machinery.ts:1179-1181`).
- **No site-state warning on the job.** Wet or frozen ground and the x2.5 mud wear (`machinery.ts:202`) never reach the construct form.
- **The parent relationship is lost in Holdings.** The Manual Holdings list prints each machine with condition and `down` only (`holdings-card.tsx:65-82`), so the forks look like a standalone machine.
- **The AI trace cannot replay the job.** `start_work_order` is filed under workers (`decision-trace.ts:57`) and the transcript lists tool names without arguments or results (`RunDetail.tsx:668-670`).

## Proposed UX

- **Shop card**: "Skid loader pallet forks · 1.2 m", chips `Material handling`, `Construction`, `Fits your skid loader`, three prices as a compare strip, "Delivers today", and a used line with 58% and 2,000 h.
- **Loader bay**: the loader's tank gauge with `5 L reserve`, three slots, and a `Switch 0.5 h · 8 km/h` pill. Each slot card shows rated load (`1.0 T`) and opens its detail.
- **Attachment detail**: condition, hours, service due, resale, fuel share, last job and a next-action row (`Mount`, `Handle materials`, `Service`, `Lay up`, `Sell`).
- **Material picker**: the farm's lots and material stacks by name and quantity, never an id; the forks' 1.0 T rating is shown beside the pick.
- **Construct job card**: structure, required-attachment chip, before → after condition with `+10`, hours, litres, wear, and a `once per work order` note.
- **Receipt**: stays open on the material move or construct with the seal, `+10% structure condition`, fuel and wear lines, and `Do another`.
- **Primary flow:** notice a structure or stack -> open it -> `Handle materials` -> pick the forks and the load -> preview rating, switch, fuel and wear -> confirm -> watch the queued order -> read the receipt -> service or sell.
- **Night resolve**: the job card keeps its queued/active/complete state after the pass instead of dropping to a toast.
- **Mode labels**: manual move `Human`; Night-resolved `AI-assisted`; cockpit replay `AI`.

## Data and server needs

- A material-handling work order or construct sub-task with a named picker for the material lot; today only `lift`/`carry` sub-tasks exist inside `construct_structure` (`work-orders.ts:346-365`).
- Construct preview details on `start_work_order`: condition before/after, required attachment, switch hours and km, fuel estimate, wear and site state.
- `configure_machine` preview fields for `switchHours`, `switchKm`, `ratedLoadT` and the overload verdict (`machinery.ts:1004-1020`, `application-constraints.ts:2029-2041`).
- Attachment hours, service due, resale and fuel share from `MachineView` (`protocol.ts:2973-3029`).
- The loader's capacity and reserve beside the attachment, plus the `FuelMachineView` reserve fields already published for the global card (`protocol.ts:2935-2943`).
- Typed work-order receipt data for the +10% gain so the Inbox line can become a card.

## Accessibility

- Keyboard: loader slot, attachment and load pickers are reachable in order; the mount and confirm buttons are 44 px at 360 px.
- Text values beside every condition, fuel and load bar; the rating is `1.0 T`, not a colour.
- Units: m, h, L, %, $, T.
- Status uses an icon plus a word (`Mounted`, `Available`, `At reserve`, `Overload`).
- Reduced motion: mount highlight and receipt stamp are instant.
- The live receipt is a polite region; the three-slot bay stacks in one column without horizontal overflow.

## Player mental model and learnability

- **Prerequisites:** the student knows pallets and heavy materials must be moved and that the loader mounts one attachment at a time.
- **Likely misconception:** the forks are just a narrower bucket. Forks lift and carry, the bucket digs, and the blade grades; the job form must say which sub-task it needs.
- **First success:** mount the forks, move one material load, and complete one construct order with the +10% receipt.
- **Teaching order:** forks as an asset -> prices -> mount and switch -> material handling -> construct order -> service.
- **Safe practice:** one light load on level ground before a structure job.

## Usability risks

- **Using the forks for a dig job** - prevention: the sub-task chip sits on the job form; recovery: the refusal names the bucket and offers the switch.
- **Overloading the 1.0 T rating** - prevention: the picker shows the load in tonnes against the rating; recovery: the refusal gives the overload ratio and a lighter load.
- **Treating the forks as a separate machine in Holdings** - prevention: the row names the parent loader; recovery: the NAV line keeps attachment and loader distinct but linked.
- **Trust risk: a missing fuel figure read as zero** - prevention: an unknown burn prints "not published", never 0 L; recovery: the job report fills in actual litres and hours.

## Emotional experience and pacing

- **Before:** the practical satisfaction of having the right tool for heavy things.
- **During:** careful, precise moves - the narrowest attachment should feel the most exact.
- **After:** a tidy stack and a job done.
- **Peak and ending:** a clean material move is the peak; the condition and service line is the ending. Remove the feeling that a load might have been dropped silently.

## Juice and feedback moments

- **Fork mount** (level 2): the tines slide into the bay and the mount pill shows 0.5 h; reduced motion: instant swap; sound: pin click, opt-in.
- **Material move** (level 2): the load settles onto the tines and the pad; reduced motion: instant placement; sound: none.
- **Construct complete** (level 3): the structure bar gains its segment and the receipt stamps; reduced motion: final bar; sound: wood creak, opt-in.
- **Wear chip** (level 1): condition text updates; reduced motion: same; sound: none.

## Open questions

- Do students ever choose the forks over the bucket for construction, or is the bucket always first?
- Is the 1.2 m narrowness a felt advantage anywhere on the map?
- How should three attachments share one loader's tank in the UI without confusing the player?

## Acceptance criteria

- [ ] A student can buy, mount, work and sell the forks without JSON or a tool name.
- [ ] The forks are distinct from the loader in Holdings and NAV.
- [ ] New/used/lease prices are labelled, and used shows 58% and 2,000 h.
- [ ] Switch time and travel are visible.
- [ ] A construct order adds 10% exactly once, with an in-dialog receipt.
- [ ] The 1.0 T rating is visible and an overload is refused with a ratio.
- [ ] Fuel comes from the loader tank and the 5 L reserve is respected.
- [ ] Service, repair, lay-up and sale settle once.
- [ ] Refusals are specific and safe.
- [ ] The AI cockpit can replay the forks choice, material move and condition gain.
- [ ] No raw tool name, JSON or attachment id appears on a player surface; the load is picked by name.
- [ ] Every number is bounded and unit-labelled (m, h, L, %, $, T).
- [ ] At 360 px there is no horizontal overflow, controls are 44 px, and axe reports no serious/critical violations.
- [ ] A test names the once-per-order +10% gain and the wrong-attachment refusal.

## Core dependencies (out of scope)

- Construction and wear math are engine-side (`infrastructure-assets.ts:110`, `machinery.ts:202`).
- There is no pallet or material-stack entity yet; material handling is only a construct sub-task, so a real picker needs a core model.
- Configure-before-bind refusal is a shared core workflow dependency.
- Per-attachment economics are not evidenced; show actuals, not promises.
