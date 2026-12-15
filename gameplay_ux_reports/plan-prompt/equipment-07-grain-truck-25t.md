# Grain truck + trailer (25 short tons) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-07-grain-truck-25t.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the haul chain exists end to end (Haul & settle wizard, destination board, elevator queue, settlement estimate, haul tool with engine-side GVW/axle/frost/CDL checks), but the load dialog never previews any of those legal limits, so the player learns about an overweight or out-of-exemption load only from a refusal, and the shop card hides the truck's 25-ton payload.

## What the prompt asks for

- Move grain from field to bin or elevator reliably and legally.
- Make load limits real and understandable: 25-ton payload, 80,000 lb GVW, axle limits, spring frost restriction.
- Make compliance legible: the 150-mile CDL farm exemption and what happens outside it.
- Show time and fuel costs: elevator queue wait, 0.35 L/km burn, 300 L tank.
- Keep the truck's wear, service and resale visible.
- Guided Farm: a Haul card on full grain lots, a Truck card in Holdings, a Compliance chip on the haul dialog.
- Manual: haul work order, load dialog with weight/axle/GVW checks, elevator queue view, refuel, repair and auction.
- AI cockpit: the model's load planning, compliance checks, queue handling and unload decisions.
- Preview before dispatch: bushels, tons, axle weight, GVW, distance, exemption check, queue estimate and fuel.
- Deal before commitment: distance, fuel estimate, queue wait estimate and freight/fee beside the weight bars.
- Receipt in the dialog: a haul ticket - gross, grade, moisture, dockage, freight, net - with `Haul another load`.
- Failure recovery: overweight blocked with the exact reduction, out-of-exemption options, frost split load, long queue alternate buyer, empty tank, breakdown, lien, rejected haul leaves grain where it was.
- Bounds and honesty: bushels whole, bounded and defaulted to the legal maximum; every bar carries its number and unit; an unknown queue wait never renders as zero.
- Accessibility: numeric labels on bars, text + icon compliance, keyboard path, explicit units, reduced-motion text-only queue updates, 360 px stacked bars, 44 px targets.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Buy the 25-ton truck and see payload/price/lead | partial | partial | no | Dealer row shows tier, price, used, lease and 7-day lead (`shop-dialog.tsx:246-311`); `payloadTons` is projected (`protocol.ts:2907`) but the row renders only power and width (`shop-dialog.tsx:267-279`) |
| Haul a load with lot, truck, destination and quantity | yes | yes | no | Guided `haul-load` action (`action-catalog.ts:723-728`); fields lot/machine/destination/quantity (`action-fields.ts:692-697`) |
| Load preview: bushels, tons, axle, GVW, distance, exemption, queue, fuel | no | no | no | The form shows no weights; the engine checks GVW and frost axle (`index.ts:405-488`), CDL exemption (`task-assignments.ts:214-318`) and posts `GVW_BREACH` (`crop-haul.ts:372-448`) only on submit |
| Compliance chip: legal / near limit / overweight | no | no | no | No axle/GVW UI exists; the glossary defines axle weight (`glossary.ts:636-641`) but no surface computes it |
| Spring frost restriction explained where it applies | no | no | no | Engine applies a lower axle limit in months 2-4 (`index.ts:476-488`; `calibrated-livestock.ts:567-581`); no UI shows the month rule |
| CDL exemption distance check before dispatch | partial | partial | no | Exemption radius is shown per worker in the People desk (`people-desk.tsx:425-438` via `cdlExemptMiles`, `crew-plan.ts:974,1020`); not in the haul dialog |
| Elevator queue visible with an alternative | partial | partial | no | Queue days, booked units, slot list, handling/freight/queue cost (`market-depth.tsx:398-446`); destination board with rank buyers (`destination-board.tsx:45-158`); queue line in the wizard (`haul-settle-wizard.tsx:139-144`) |
| Settlement ticket and receipt | partial | partial | no | Estimate ticket before dispatch (`haul-settle-wizard.tsx:113-147`); generic receipt and settlement details after (`action-dialog.tsx:883-982,983-1073`) |
| Refuel, repair, service, resale and auction | partial | partial | no | Fuel gauges and rated burn (`equipment-desk.tsx:1002-1004,1428-1490`), service (`:1616-1660`), auction dependants (`:1998-2039`), fuel desk (`protocol.ts:2917-2943`) |
| Breakdown with a loaded truck | partial | partial | no | Out-of-service badge and repair days (`equipment-desk.tsx:1471-1481`), work-order machine hold (`work-orders-desk.tsx:445-448`); no loaded-truck urgency or transfer option |
| State persists across save and year boundary | yes | yes | yes | Machines and lots are persisted session state (`observation.ts:3639-3786`) |

Legend: yes = the mode exposes the task end to end; partial = an action or readout exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- No weight model in the load dialog: bushels are a raw number (`action-fields.ts:696`, `min: 0`, no max, step, integer or unit) and no tons, axle or GVW figure is computed before dispatch.
- The 80,000 lb GVW, spring-frost axle limit and CDL exemption are enforced server-side (`index.ts:405-488`; `task-assignments.ts:214-318`) but never shown, so every limit is learned through a refusal code.
- No compliance chip: the prompt's green/amber/red states have no component, and the glossary's axle definition (`glossary.ts:636-641`) has no matching readout.
- The destination field is free text (`action-fields.ts:695`); the named buyer list with distance lives only on the destination board inside the wizard (`destination-board.tsx:45-158`).
- The queue estimate is absent from the load dialog; when the elevator projection is missing the whole queue section disappears (`market-depth.tsx:398` guard), which can read as no wait.
- Payload is invisible in the shop: `payloadTons` is projected (`protocol.ts:2907`) but not rendered (`shop-dialog.tsx:267-279`).
- The haul ticket is an estimate before dispatch and a generic settlement after (`haul-settle-wizard.tsx:113-147`; `action-dialog.tsx:983-1073`); there is no gross/grade/moisture/dockage/freight/net ticket stage tuned to a haul.
- Frost months are not signalled anywhere; a February load looks identical to a June load.
- Auction is blind to net proceeds and NAV (`equipment-desk.tsx:1998-2039`).
- A breakdown with a loaded truck is not distinguished from an idle machine in the desk.

## Proposed UX

- **Haul card** on a full lot: lot, bushels, moisture, grade, buyer queue, and one primary `Haul load`; secondary `Rank buyers`.
- **Load dialog**: source lot locked chip; destination as a named buyer picker with distance and queue; bushels stepper in whole numbers, bounded 0 to the payload maximum and defaulted to the legal maximum for the current frost limit. Below it, three labelled bars - steer, drive, trailer axle, then GVW - each with its number and unit ("52,400 / 80,000 lb"). A compliance chip reads green `Legal load`, amber `Axle near limit`, or red `Overweight - reduce load by 1,200 lb` with the exact reduction.
- **Frost banner** in months 2-4: "Spring frost restriction: axle limit 12,000 lb until 30 April" with a suggested split load.
- **Exemption line**: "Elevator is 62 mi - inside the 150 mi farm CDL exemption" or, outside it, "hire a commercial hauler or reduce distance" with both actions.
- **Deal footer**: distance, fuel estimate, queue wait estimate, freight and fee, cash after - beside the weight bars, each estimate labelled.
- **Dispatch receipt**: a haul ticket stage - gross weight, grade, moisture, dockage, freight, net - with `Haul another load`; the ticket is the settlement, not a toast.
- **Truck card**: condition, hours/km, 25-ton payload, fuel gauge with 300 L tank, km to service, resale and book value, current load.
- **Elevator queue card**: buyer name, wait estimate with its basis, capacity, and "try another buyer" suggestions ranked by net.
- **Refuel dialog**: yard tank, litres, per-litre price with delivery and bulk discounts.
- **Auction card**: hammer, commission, transport, lien and net before listing.
- Primary flow: Haul card -> destination -> bushels -> compliance chip -> deal footer -> Dispatch -> queue -> unload -> haul ticket -> refuel or next haul.

## Data and server needs

- Project the legal envelope into the haul context: payload tons, GVW limit, axle count, per-axle limits for the current month, and the CDL exemption radius (`index.ts:405-488`; `calibrated-livestock.ts:567-581`; `task-assignments.ts:214-318`).
- Return a pre-dispatch compliance preview from `haul_load` (tons, per-axle lb, GVW lb, frost limit, exemption verdict, exact overweight reduction) instead of only a `GVW_BREACH` refusal (`crop-haul.ts:372-448`).
- Publish a per-buyer queue estimate with its basis and an explicit "wait unknown" state; never omit the section silently (`market-depth.tsx:398-446`).
- Add buyer names and distances to the haul destination picker (the board already resolves the elevator name, `destination-board.tsx:16-31`).
- Render the truck's payload and tank in the shop row and machine card from `DealerMachineView.payloadTons` (`protocol.ts:2907`) and `MachineView.fuelCapacityL` (`protocol.ts:3012`).
- Project the haul ticket line items (gross, grade, moisture, dockage, freight, net) into the receipt stage.
- Project the dealer auction quote (hammer, commission, transport, lien, net) into the listing preview.
- No new route: lots, elevators, machines and settlement already flow through the session context; keep seed redaction in `observation.ts`.

## Accessibility

- The bushels stepper takes arrows and typed entry; Tab runs source, bushels, destination, checks, Dispatch; Escape cancels the load without leaving the yard and returns focus to the Haul button (`action-dialog.tsx:215-235` discipline).
- Axle and GVW bars are labelled rows that stack at 360 px without horizontal overflow; each bar exposes its numeric value as text.
- 44 px targets on the stepper and Dispatch (`action-inputs.tsx:483-607` pattern).
- Compliance states use text + icon, never colour alone; units are explicit (bu, tons, lb, mi, L).
- Reduced motion keeps queue updates text-only (`global.css:216`).
- Axe-clean for serious/critical violations with the load dialog open.

## Player mental model and learnability

- **Prerequisites:** the student knows grain moves from field or bin to an elevator and that a truck has a payload and a legal weight limit.
- **Likely misconception:** a 25-ton truck can carry 25 tons of anything anywhere. GVW, axle limits, the spring frost restriction and the 150-mile CDL exemption can each stop a load, so the dialog must show every check side by side.
- **First success:** complete one legal bin-to-elevator haul and read the ticket, with the 80,000 lb GVW bar green.
- **Teaching order:** load weights, axle/GVW, frost restriction, exemption distance, queue strategy, then wear and service.
- **Safe practice:** an overweight load cannot be confirmed and a rejected haul leaves grain where it was, so the first attempts cost only time.

## Usability risks

- **Guessing the load size and hitting the axle limit** - prevention: per-axle and GVW bars update as bushels change, with the exact overweight reduction; recovery: the stepper trims to the legal number in one click.
- **Missing the CDL exemption limit** - prevention: the exemption line shows the distance check before dispatch; recovery: "hire a commercial hauler or reduce distance" options.
- **Believing the queue estimate is a promise** - prevention: the wait is labelled an estimate from the buyer's card; recovery: the queue view offers another buyer or a divert during the haul.
- **Treating the frost axle limit as a normal limit** - prevention: in frost months the lower limit is labelled "spring frost restriction"; recovery: a suggested split load.
- **A missing queue estimate reading as no wait** - prevention: "wait unknown" rather than 0 min; recovery: the queue view lists other buyers with real estimates.
- **An overweight load that looks dispatchable** - prevention: Dispatch is disabled with "Overweight by 1,200 lb - reduce load" and the exact number, not a bare grey button; recovery: the stepper trims in one click.

## Emotional experience and pacing

- **Before:** mild logistics tension - is the load legal, is the elevator busy?
- **During:** the wait at the scale, with a sense of time passing and a choice to divert.
- **After:** quiet satisfaction from a clean ticket and a fair settlement.
- **Peak and ending:** the scale ticket appearing is the peak; the net payment line is the ending. Remove the fear of a surprise rejection at the scale.

## Juice and feedback moments

- **Load weight bars** (level 1): axle bars fill and the GVW bar turns amber near the limit; reduced motion: numeric labels only; sound: none.
- **Truck departs** (level 2): the truck token rolls out of the yard and the queue timer starts; reduced motion: instant status line; sound: engine, opt-in.
- **Settlement ticket** (level 2): grade, moisture, dockage and net settle line by line, ending on the settled values; reduced motion: rows appear at once; sound: ticket print, opt-in.
- **Overweight refusal** (level 1): the GVW bar flashes once red with the reduction needed; reduced motion: static red bar with text; sound: none.

## Open questions

- Are the axle weight bars understandable without a lesson on axle distribution, or is a simplified single limit better for students?
- How often does the frost restriction actually bind in a normal play season, and is it taught at the right moment?
- Should queue wait cost time only, or also a visible dollar cost of the driver's hours?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Payload, GVW and axle weights are previewed and enforced before dispatch.
- [ ] The frost restriction and CDL exemption are explained where they apply.
- [ ] Queue wait is visible and has an alternative.
- [ ] The settlement ticket shows grade, moisture, freight and net.
- [ ] A rejected haul leaves grain and cash untouched.
- [ ] No raw tool name, JSON or buyer id appears on the load dialog; buyers are named pickers.
- [ ] Bushels are whole, bounded and defaulted to the legal maximum; every bar carries its number and unit (bu, tons, lb, mi).
- [ ] Fuel, queue wait and fees are shown before Dispatch, with estimates labelled.
- [ ] An unknown queue wait never renders as zero.
- [ ] Dispatch ends in the haul-ticket receipt with a haul-another action.
- [ ] At 360 px the weight bars have no horizontal overflow and axe is clean with the load dialog open.

## Core dependencies (out of scope)

- Axle/GVW limits, frost restrictions and exemption rules are engine/compliance logic (`index.ts:405-488`; `task-assignments.ts:214-318`).
- Elevator queues, grade and settlement are server-side.
- Distance-based fuel accounting and the default payload weight per bushel are core mechanics.
- Used condition, lead time and starting-fleet values are catalog facts (`equipment.json`).
