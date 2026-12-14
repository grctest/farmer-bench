# Row-crop tractor (300 hp) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-03-row-crop-tractor-300.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the 300 hp tractor can be ordered, tracked and maintained through generic machinery forms and the Equipment dossier, but the 21-day lead is never a planning constraint the player can see before ordering, and the tier gate, order planner, on-order card and $160,000-class asset story are missing.

## What the prompt asks for

- Make the 21-day lead the central planning constraint, visible from Shop to field.
- Show what T3 power unlocks and why the biggest implements need it.
- Teach the cost of scale: 26 L/h, a 500 L tank, high-value wear and repair.
- Make new vs used vs lease a real tradeoff on a $160,000-class asset.
- Keep NAV, resale and service history legible.
- Guided Farm: a Machinery Shop card marked "Special order - 21 days", a Holdings on-order card and a Big tractor milestone checklist.
- Manual: machinery list, detail, work-order binding, calibration, refuel, repair and auction.
- AI cockpit: early order, configuration and maintenance decisions with the delivery date and cash impact.
- Warn at order time (and again on the on-order card) when delivery misses the season.
- Acknowledge the 21-day replacement lead when a breakdown happens, and offer repair or contractor as the fast paths.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Order new / used / lease | partial | partial | partial | Shop Equipment opens an empty `buy_machine` dialog (`shop-dialog.tsx:124-131`; `action-catalog.ts:411-417`); `lease_machine` is a specialist form (`machinery.ts:1689`) |
| 21-day lead visible before ordering | no | partial | no | Catalog lead is not in `TurnContext`; the bought machine's `leadTimeDays` appears only afterwards (`protocol.ts:1015-1060`) |
| Order planner with crop windows | no | no | no | No component; the server has `latePlantingWindowVerdict` (`machinery.ts:519-560,911-926`) and `LEAD_TIME_EXCEEDS_HORIZON` (`machinery.ts:986-995`) |
| On-order card with deposit, countdown, cancel terms | no | partial | no | Delivery window only inside the machine dossier (`equipment-desk.tsx:901-931`; `machine-dossier.ts:1247-1272`) |
| T3 implement ceiling explained | partial | partial | partial | `configure_machine` takes a free-text `implement_id` (`machinery-configure.ts:37-45`); tier refusal `TIER_NOT_QUALIFIED` with certification path (`machinery.ts:866-878`) |
| Tier certification prerequisite shown | no | partial | no | Refusal payload only; `manage_workforce` is a separate action (`action-catalog.ts` people group) |
| Machine card (condition, hours, fuel, service, calibration, implement) | no | partial | no | Holdings shows condition/down (`holdings-card.tsx:64-84`); dossier has the rest (`equipment-desk.tsx:758-1264`) |
| Job preview with mud/frost and fuel range | no | partial | no | `fieldConditions` only in the desk when a field is linked (`equipment-desk.tsx:866-899`) |
| Refuel, calibrate, repair, lay up | partial | partial | partial | Specialist forms (`machinery-logistics.ts:115,831,1567`); repair quote and service board (`equipment-desk.tsx:933-1074`) |
| Breakdown with replacement-lead context and contractor | partial | partial | no | Out-of-service badge and repair days (`equipment-desk.tsx:233-274`); no banner, no 21-day note |
| Auction net and NAV delta before listing | partial | partial | partial | `auctionImpact` shows dependents only (`machine-dossier.ts:639-728`); auction action has no inputs (`action-catalog.ts:822`) |
| State persists | yes | yes | partial | Session persistence in `manager.ts`; the cockpit shows logs |

Legend: yes = the mode exposes the task end to end; partial = an action exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- The 21-day lead is the prompt's whole design and it is invisible until after the purchase. The dealer catalog and lead time are only in `get_machinery_status` (`machinery.ts:655-840`) and the catalog file (`equipment.json:59-85`), neither of which the dashboard shows.
- No order planner: the overlap between an order date, a delivery date and the planting window is computed server-side (`latePlantingWindowVerdict`, `machinery.ts:519-560`) but only as a refusal after a form is submitted. A player cannot see "order by day 42 to plant spring" anywhere.
- The on-order experience is a dossier section, not a card: `availableDay`/`daysLeft`/`ordered`/`onOrder` are rendered as a `DateWindow` (`equipment-desk.tsx:901-931`), with no deposit, queue position or cancel terms surfaced even though `buy_machine` returns them (`machinery.ts:955-970`).
- No T3 explanation: `MachineView` has no `tier` or `powerHp` (`protocol.ts:1015-1060`), so the 300 hp cannot be compared with the 75 or 150, and the implement picker cannot say why a 12-row planter needs it.
- The tier certification gate is a surprise: `machineTierAllowedFor` refuses with `TIER_NOT_QUALIFIED` and a `manage_workforce`/`equipment_training` path (`machinery.ts:866-878`), but the Shop card and form do not mention that certification comes first.
- The Guided `buy_machine` form has no fields at all: `equipmentId` is optional in the generated schema, and optional inputs are hidden (`action-catalog.ts:1188-1266`). Manual at least shows a text field, but the player must know `row_crop_tractor_300` by memory (`entity-options.ts:46-72`).
- No asset card: condition, hours, fuel (500 L), service countdown, calibration, lease expiry and resale exist in the dossier and `MachineView`, but there is no single "this is a $160,000 machine" view with book value and resale.
- No service history: `calibrationBoard` shows stamps (`machine-dossier.ts:730-820`) and `serviceQueue` shows due days, but a per-machine history of repairs and services is not presented.
- Breakdown does not acknowledge the 21-day replacement lead. The repair dialog shows a quote and downtime; nothing says "a replacement takes 21 days, so repair is the fast path".
- Mud/frost, fuel range and expected hours are not in the work-order flow, only in the desk's field-conditions block when a field is already linked (`equipment-desk.tsx:866-899`).
- Auction is blind: no hammer estimate, commission, transport, relist or lien before listing (`equipment-desk.tsx:1281-1322`).
- No hints, suggestions, achievements or tutorial cover the big-tractor order (`hints.ts:4-30`; `suggestions.ts:97-330`; `achievements.ts:45-100`; `tutorial.ts:82-120`).

## Proposed UX

- **Shop > Machinery > Row-crop tractor (300 hp) card**: "T3 - 300 hp", pulls the largest implements, $160,000 new / $84,000 used / $3,600 per month lease, "Special order - arrives in 21 days", "not in your starting fleet", and a certification chip that reads "Requires equipment training" with a link when the tier gate is closed.
- **Order planner**: a season calendar strip. The player drags the order date; the delivery marker moves 21 days later; the crop windows underneath turn amber when delivery lands after planting closes. The footer states the last order date for each crop and the deposit that will be taken.
- **Confirm sheet**: total cost, condition and hours for a used unit, delivery date, the windows it will make or miss, NAV delta, and a plain "you will have this machine on day N".
- **On-order card** in the holdings rail: machine name, deposit paid, "arrives in 14 days", the season verdict, cancel terms, and a link to the field plan it was bought for.
- **Machine card**: condition ring, hours, 500 L fuel gauge, 26 L/h burn, service countdown, calibration chip, attached implement, bound orders, book value, resale value, and a `Service history` expander.
- **Implement picker** filtered to T3 with the tier explained and an over/under-tier refusal that names the matching machine and links to the Shop.
- **Job preview**: trafficability, mud/frost wear multiplier, fuel range (500 L at 26 L/h), hours, expected outcome, and a warning when a round budget cannot finish the pass.
- **Repair dialog** with a line that matters: "A replacement order takes 21 days; repair is ready in 3." and a `Book a contractor` peer action for an urgent window.
- **Auction card**: hammer estimate, 3% commission, transport, relist fee, lien state and net estimate before listing; the settlement reconciles every line and shows the NAV delta.
- Primary flow: Shop > Machinery -> order planner -> confirm deposit -> on-order countdown -> delivery -> attach T3 implement -> high-capacity plan -> service -> resale or NAV review.

## Data and server needs

- Project the dealer catalog with `tier`, `power_hp`, `lead_time_days`, prices and required power into `TurnContext` from `get_machinery_status` (`machinery.ts:655-840`); add a typed `DealerMachineView` in `protocol.ts`.
- Extend `MachineView` with `equipmentId`, catalog `name`, `powerHp`, `tier`, `fuelBurnLPerHour`, `serviceIntervalHours` and `dailyWearPct`.
- Project an `OrderPlanView` from the order data plus `latePlantingWindowVerdict` (`machinery.ts:519-560`): order day, available day, queue position, deposit, cancel terms, overlapped crop windows and the last order date per crop.
- Project `get_machinery_status` machine rows (hours until service, lease remaining, sale quote, book value, cold-start risk) into a typed machinery view instead of re-deriving from the machine record.
- Add equipment and implement options to `buildEntityOptions` (`entity-options.ts:46-72`).
- Add named preview details for `buy_machine`/`lease_machine`: total cost, delivery condition and hours, delivery date, NAV delta, monthly payment, certification requirement.
- Surface the tier certification gate in the action's `reason`/`enablingTool`, not only in the failure payload (`machinery.ts:866-878`).
- Feed the job preview from the `start_work_order` dry run (fuel, hours, wear, trafficability) and render it as a sheet.
- No new route: the session context already carries the data; keep seed redaction in `observation.ts#redactSeeds`.

## Accessibility

- The order calendar has a text equivalent: "Order day 40: arrives day 61, after corn planting closes on day 55."
- All gauges have text values with units; warnings pair icon and text.
- Keyboard path: Shop -> order planner (arrow keys move the date, Enter confirms) -> on-order card -> machine card -> job preview.
- Tabular numbers; AA contrast; reduced motion freezes the calendar animation and the needle sweeps while keeping every value.

## Player mental model and learnability

- **Prerequisites:** the student runs a productive 150 hp operation and knows lead time, wear and NAV from it.
- **Likely misconception:** the biggest tractor can be ordered when needed, or that a bigger tractor makes every job faster. The order planner must make the 21 days a calendar constraint, and the compare must show the implement ceiling.
- **First success:** order in time for planting, watch the on-order card, and run one high-capacity pass after delivery.
- **Teaching order:** the T3 ceiling -> the 21-day lead -> new vs used vs lease -> operating cost (500 L, 26 L/h) -> pairing -> service and breakdown -> resale and NAV.
- **Safe practice:** the order planner shows the windows the delivery overlaps before a deposit is paid, and cancel terms sit on the on-order card.
- **Mode clarity:** the advisor can say "order now to arrive before planting"; the copilot can draft the order for approval; the AI cockpit shows the model's order and autonomy label, not a tutorial.

## Usability risks

- **Ordering after the planting window is gone** - prevention: "too late for spring planting" is a first-class warning with the last order date in the planner; recovery: the on-order card repeats it and shows cancel terms.
- **Treating a breakdown like the 150 hp one** - prevention: the repair dialog states the 21-day replacement lead; recovery: repair is the fast path and a contractor is quoted for the urgent window.
- **Pairing the wrong tier** - prevention: the machine card lists the T3 requirement and the certification state; recovery: the refusal names the matching machine and the training action.
- **Trusting the auction hammer** - prevention: the auction card itemizes commission, transport, relist and lien; recovery: net and NAV delta are shown before listing and reconciled after.
- **Believing the deposit is the cost** - prevention: the confirm sheet shows total cost, monthly lease if any, and NAV delta beside the deposit; recovery: the Finance Desk shows cash and NAV after the order.

## Emotional experience and pacing

- **Before:** big ambition - planning a whole season around one machine.
- **During:** the tension of a countdown and the relief of a delivered machine doing serious work.
- **After:** pride if the timing worked; a costly but clear lesson if it did not.
- **Peak and ending:** the tractor arriving before the window opens is the peak; the year-end NAV review is the ending. Remove the feeling that a late order was unavoidable by showing the calendar before the deposit.

## Juice and feedback moments

- **Order placed** (level 1): the 21-day clock starts on the on-order card with the deposit line; reduced motion: static countdown; sound: none.
- **Delivery** (level 3): the machine rolls in, the on-order card closes and the milestone checklist ticks; reduced motion: the card appears with details; sound: opt-in engine idle.
- **High-capacity pass completes** (level 2): the large-acreage outcome, fuel and hours post together and settle on the real values; reduced motion: the same summary; sound: none.

## Open questions

- Does a 21-day lead make the 300 hp a strategy choice, or a trap for an unlucky first order?
- Is the lease option meaningful next to the $160,000 purchase?
- Should the milestone checklist tease the 300 hp before the player can afford it?

## Acceptance criteria

- [ ] A student sees the 21-day lead and the affected crop windows before ordering.
- [ ] Delivery is tracked on an on-order card and cannot be bypassed.
- [ ] The tractor is absent from the starting fleet and appears only after acquisition.
- [ ] Power tier and certification are explained and enforced.
- [ ] Fuel, wear and service are visible and consequential.
- [ ] Breakdown recovery acknowledges the long replacement lead and offers repair or a contractor.
- [ ] The sale preview shows net cash and NAV.
- [ ] State persists across save and year boundary.

## Core dependencies (out of scope)

- Lead time, prices and starting-fleet composition are server catalog facts (`equipment.json:59-85,1003-1040`).
- Wear, fuel burn, service and breakdown are engine mechanics.
- Auction and lien settlement are server-side.
- Field pace being implement-governed is a core simulation detail the UI can only reflect.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-08-equipment-fleet.md`):
  - dealer browser/compare
  - machine identity page
  - calibration state
- **Still open** (this report's own Gaps):
  - The 21-day lead is the prompt's whole design and it is invisible until after the purchase. The dealer catalog and lead time are only in `get_machinery_status` (`machinery.ts:655-840`) and the catalog file (`equipment.json:59-85`), neither of which the dashboard shows. - _likely addressed - verify_ (wave: "dealer browser/compare")
  - No order planner: the overlap between an order date, a delivery date and the planting window is computed server-side (`latePlantingWindowVerdict`, `machinery.ts:519-560`) but only as a refusal after a form is submitted. A player cannot see "order by day 42 to plant spring" anywhere. - still open
  - The on-order experience is a dossier section, not a card: `availableDay`/`daysLeft`/`ordered`/`onOrder` are rendered as a `DateWindow` (`equipment-desk.tsx:901-931`), with no deposit, queue position or cancel terms surfaced even though `buy_machine` returns them (`machinery.ts:955-970`). - still open
  - No T3 explanation: `MachineView` has no `tier` or `powerHp` (`protocol.ts:1015-1060`), so the 300 hp cannot be compared with the 75 or 150, and the implement picker cannot say why a 12-row planter needs it. - _likely addressed - verify_ (wave: "dealer browser/compare")
  - The tier certification gate is a surprise: `machineTierAllowedFor` refuses with `TIER_NOT_QUALIFIED` and a `manage_workforce`/`equipment_training` path (`machinery.ts:866-878`), but the Shop card and form do not mention that certification comes first. - still open
  - The Guided `buy_machine` form has no fields at all: `equipmentId` is optional in the generated schema, and optional inputs are hidden (`action-catalog.ts:1188-1266`). Manual at least shows a text field, but the player must know `row_crop_tractor_300` by memory (`entity-options.ts:46-72`). - still open
  - No asset card: condition, hours, fuel (500 L), service countdown, calibration, lease expiry and resale exist in the dossier and `MachineView`, but there is no single "this is a $160,000 machine" view with book value and resale. - _likely addressed - verify_ (wave: "calibration state")
  - No service history: `calibrationBoard` shows stamps (`machine-dossier.ts:730-820`) and `serviceQueue` shows due days, but a per-machine history of repairs and services is not presented. - _likely addressed - verify_ (wave: "calibration state")
  - Breakdown does not acknowledge the 21-day replacement lead. The repair dialog shows a quote and downtime; nothing says "a replacement takes 21 days, so repair is the fast path". - still open
  - Mud/frost, fuel range and expected hours are not in the work-order flow, only in the desk's field-conditions block when a field is already linked (`equipment-desk.tsx:866-899`). - still open
  - Auction is blind: no hammer estimate, commission, transport, relist or lien before listing (`equipment-desk.tsx:1281-1322`). - still open
  - No hints, suggestions, achievements or tutorial cover the big-tractor order (`hints.ts:4-30`; `suggestions.ts:97-330`; `achievements.ts:45-100`; `tutorial.ts:82-120`). - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
