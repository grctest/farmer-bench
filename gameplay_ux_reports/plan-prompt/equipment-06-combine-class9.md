# Combine (class 9) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-06-combine-class9.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the class-9 machine can be bought and maintained through generic machinery plumbing and its 420 bu tank is projected, but the 35-day order clock, the class-7 vs class-9 capacity compare, the harvest-window planner and the grain-chain bottleneck story never reach the player, so the flagship purchase is a blind one.

## What the prompt asks for

- Acquire the class-9 combine deliberately, respecting the 35-day lead before harvest.
- Show the capacity gain: 420 bu tank, 45 L/h burn, faster acreage - and the higher stakes.
- Keep loss, cracked grain and header matching front and center.
- Make the grain-handling chain the real bottleneck when it is.
- Keep a $240,000 asset's NAV, service and resale legible.
- Guided Farm: a Shop card ("Special order - 35 days") with a harvest-capacity badge, an On-order card and a Harvest Capacity card comparing combines.
- Manual: combine detail, header config, settings, grain tank/unload, repair, auction.
- AI cockpit: order timing, header match, settings and unload decisions.
- Core loop: notice the capacity projection and order clock, choose new/used/lease and header set, confirm cost against the harvest window, see the machine arrive with hours and service needs, then configure, calibrate, harvest and unload.
- Failure handling: late order warned at order and on the on-order card; header mismatch refused; full tank, empty fuel, breakdown, overdue calibration and lien each with a next step; rejected harvest rolls back.
- Accessibility: text equivalents for all values, keyboard sliders with typed entry, icon+text warnings, reduced motion on the tank bar.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Shop card with class-9 spec, prices and 35-day lead | no | no | no | Equipment shop tab is one button (`shop-dialog.tsx:124-133`); catalog values exist (`equipment.json:223-249`) |
| On-order countdown card | no | partial | no | Delivery window in the dossier only (`equipment-desk.tsx:901-931`; `machine-dossier.ts:1247-1272`) |
| Capacity compare class 7 vs class 9 | no | no | no | No component; `acres_per_hour`, tank and burn are catalog-only (`equipment.json:196-249`) |
| Order planner against the harvest window | no | no | no | No component; the server owns lead-time refusals (`machinery.ts:986-995` in the tractor precedent) |
| Header match and settings loss | no | partial | no | Raw header id (`protocol.ts:1035`); `headerLoss` prints reported keys (`machine-dossier.ts:1117-1145`) |
| 420 bu tank and unload flow | no | partial | partial | `grainTankBu`/capacity (`protocol.ts:1047-1048`); `unload_grain` tool (`machinery-logistics.ts:648`) |
| Wet-holding / storage warning tied to unload | no | partial | no | Wet-holding badges in Storage (`storage-desk.tsx:349-357,376-447`); not linked to the pass |
| Machine card: condition, hours, tank, service, calibration, resale | no | partial | no | Dossier and service sections (`equipment-desk.tsx:758-1074`) |
| Breakdown with long replacement lead | partial | partial | no | Down badge and repair days (`equipment-desk.tsx:233-274`); no lead-time context |
| Auction preview with net and NAV | no | partial | no | Dependents only (`equipment-desk.tsx:1281-1322`; `machine-dossier.ts:639-696`) |
| Post-pass loss report | no | partial | no | Engine settlement (`crop-completion-harvest.ts:790-846,1630-1642`); no surfaced report |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- The 35-day lead is invisible before purchase: the shop is a generic `Buy machinery` button (`shop-dialog.tsx:124-133`) and `leadTimeDays` only appears on a machine you already own (`protocol.ts:1037-1039`), so "order now to harvest this fall" cannot be decided.
- No Harvest Capacity card or comparison: tank (420 vs 350 bu), burn (45 vs 32 L/h), acres/hour (7 vs 4) and price live only in the catalog (`equipment.json:196-249`); the dashboard never puts them side by side, so the capacity gain is unexplained.
- No order planner: delivery date versus harvest window is not drawn anywhere; the only trace is a `DateWindow` after the fact (`equipment-desk.tsx:901-931`).
- The 420 bu tank is data without a card: `grainTankBu`/`grainTankCapacityBu` (`protocol.ts:1047-1048`) render as raw fields at best, and the unload action is a buried specialist tool (`machinery-logistics.ts:648`).
- No wet-holding warning at the moment it matters: Storage shows wet-holding and heating badges (`storage-desk.tsx:349-357`), but the unload decision never says "the chain, not the combine, is the limit".
- Settings and header remain generic: the same missing window band and live loss as the class-7, against the same engine loss path (`crop-completion-harvest.ts:790-846`).
- The long replacement lead does not change breakdown recovery: the Down badge and repair quote (`equipment-desk.tsx:233-274,1041-1074`) read identically to a skid loader's.
- Auction on a $240,000 asset shows no hammer, commission, transport or NAV delta (`equipment-desk.tsx:1281-1322`).
- No suggestion ever says "order now" or "your harvest capacity is short": suggestions cover a mature field and a market event (`suggestions.ts:111-125,260-274`), not equipment capacity.

## Proposed UX

- **Shop > Machinery > Combine (class 9) card**: "T2 - flagship harvest", 420 bu tank, 45 L/h, ~7 ac/h, $240,000 new / $126,000 used / $5,400 per month lease, "Special order - arrives in 35 days", "not in your starting fleet", plus a capacity badge.
- **Harvest Capacity card** in the Equipment desk: a two-column class 7 vs class 9 table (tank, burn, acres/day, price, lead) with a labeled projection ("at 10 h/day and no breakdowns") and a line that names the likely bottleneck ("your 25 t truck and dryer may cap this before the combine does").
- **Order planner**: a season strip with order day, delivery day and the harvest window drawn on it; delivery after the window opens turns amber with "you will miss N acres"; the footer states the last useful order day and the deposit.
- **Confirm sheet**: purchase or lease cost, condition and hours for a used unit, delivery date, harvest window verdict, NAV delta and the monthly lease obligation.
- **On-order card** in Holdings: machine name, deposit, "arrives in 14 days", the harvest verdict, cancel terms and a link to the fields it was ordered for.
- **Combine card**: condition ring, hours, 420 bu tank bar, 45 L/h, header, service countdown, calibration chip, resale/book value, and `Repair`/`Refuel`/`Auction` verbs.
- **Unload card**: tank fill, receiving truck/bin, storage free capacity, wet-holding hours versus limit, and a chain warning icon when the dryer or truck is the cap.
- **Settings panel**: windows with live loss and a "your speed is costing you X bushels" note, shared with the class-7 treatment.
- **Primary flow:** capacity card -> order planner -> confirm -> on-order countdown -> delivery -> header/settings -> harvest -> unload -> storage or sale.

## Data and server needs

- Project the dealer catalog with `tier`, `grainTankBu`, `fuelLPerHour`, `acresPerHour`, `payload`, prices and `leadTimeDays` into `TurnContext` (from machinery status) instead of only onto owned machines (`protocol.ts:1018-1053`).
- Add a typed `OrderPlanView`: order day, available day, queue position, deposit, cancel terms, harvest-window overlap and the last order day, built on the existing server lead-time logic (`machinery.ts:986-995`).
- Add a `HarvestCapacityView` that reads catalog capacity plus current fleet and the grain-chain limits (truck payload, bin free space, dryer bu/h from `EquipmentDeskView`, `protocol.ts:994-1009`).
- Extend `MachineView` with header/settings/calibration interval detail and grain-tank receiving options (see the class-7 report).
- Carry the settled loss fields into `TurnResult` details and the journal (`crop-completion-harvest.ts:1630-1642`).
- Add named preview details for `buy_machine`, `lease_machine`, `configure_machine`, `harvest_field` and `unload_grain`; keep seed redaction in `observation.ts`.
- No new route: sessions already stream the context and results (`sessions.ts:40-178`).

## Accessibility

- Capacity compare is a real table with captions and scoped headers, not two mystery stat cards; every number has a unit and the projection is labeled.
- The order strip has a text equivalent: "Order day 20: arrives day 55, harvest window opens day 48."
- Tank and fuel gauges carry numeric `aria-valuetext`; the chain warning pairs icon and text.
- Keyboard path: shop card -> order planner (arrows move the date, Enter confirms) -> on-order card -> machine card -> unload card.
- Reduced motion freezes the tank sweep and the countdown while all values stay current; AA contrast and tabular numbers throughout.

## Player mental model and learnability

- **Prerequisites:** the student has run a harvest with the class-7, or knows header match, settings windows, tank and unload.
- **Likely misconception:** a bigger combine removes the harvest bottleneck. The capacity card must show that the 420 bu tank and 45 L/h usually move the bottleneck to trucks, bins and the dryer, and that 35 days can still miss the window.
- **First success:** order in time, watch the countdown, then finish a field in fewer unload passes than the class-7.
- **Teaching order:** order timing against the harvest window -> capacity gain -> header set -> settings -> unload and storage chain.
- **Safe practice:** the order planner preview can be cancelled, and a rejected harvest rolls back without grain or cash moving.

## Usability risks

- **Ordering after the harvest window has started** - prevention: the planner shows delivery against the window before the deposit; recovery: the on-order card offers the contractor fallback or the next window.
- **Buying capacity without grain logistics** - prevention: the unload card shows storage capacity and the wet-holding warning before the pass; recovery: a storage move or sale can be queued.
- **Reading the capacity compare as guaranteed acres/day** - prevention: the projection is labeled with its assumptions; recovery: the post-season journal shows actual acres/day.
- **Treating the shop price as the only number** - prevention: buy, used and lease are separate labeled figures; recovery: the finance preview shows the lease obligation before confirming.

## Emotional experience and pacing

- **Before:** ambition and excitement at the flagship machine.
- **During:** a sense of power and efficiency, with pressure when the grain chain backs up.
- **After:** satisfaction if the harvest finishes on time; frustration if the chain, not the combine, was the limit.
- **Peak and ending:** the wide tank eating acres is the peak; the harvest-window verdict is the ending. Remove the buyer's remorse that no screen explains.

## Juice and feedback moments

- **Order confirmed** (level 2): the on-order card slides in with a countdown; reduced motion: static countdown; sound: confirm click, opt-in.
- **First class-9 pass** (level 3): the tank bar sweeps wider than the class-7 and the acres counter runs to the settled value; reduced motion: final values; sound: engine swell, opt-in.
- **Wet-holding warning** (level 1): an amber chain icon runs from tank to dryer; reduced motion: static icon; sound: none.
- **Unload card updates** (level 1): tank bar and receiving capacity move together; reduced motion: numbers only; sound: none.

## Open questions

- Does the class-9 speed actually shift the bottleneck to grain handling, and does the UI say so early enough to matter?
- Is the 35-day lead visible enough on the shop card, or does it need a calendar with the harvest window drawn on it?
- Should the capacity compare include lease cash flow, not just tank, burn and price?

## Acceptance criteria

- [ ] The 35-day lead is visible before ordering and tracked afterward.
- [ ] The class-9 capacity gain over class-7 is explained, not just priced.
- [ ] Header matching and settings loss are previewed.
- [ ] The 420 bu tank and unload flow are visible in play.
- [ ] Breakdown recovery accounts for the long replacement lead.
- [ ] Auction preview shows net cash and NAV.
- [ ] State persists across save and year boundary.

## Core dependencies (out of scope)

- Order lead, catalog condition and starting-fleet omission are server facts (`equipment.json:223-249`).
- Loss math, tank capacity and calibration effects are engine mechanics (`crop-completion-harvest.ts:790-846`).
- Grain receiving and wet-holding clocks are server-side.
- Auction and lien settlement are core.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-08-equipment-fleet.md`):
  - dealer browser/compare
  - calibration state
  - loader bay
- **Still open** (this report's own Gaps):
  - The 35-day lead is invisible before purchase: the shop is a generic `Buy machinery` button (`shop-dialog.tsx:124-133`) and `leadTimeDays` only appears on a machine you already own (`protocol.ts:1037-1039`), so "order now to harvest this fall" cannot be decided. - still open
  - No Harvest Capacity card or comparison: tank (420 vs 350 bu), burn (45 vs 32 L/h), acres/hour (7 vs 4) and price live only in the catalog (`equipment.json:196-249`); the dashboard never puts them side by side, so the capacity gain is unexplained. - still open
  - No order planner: delivery date versus harvest window is not drawn anywhere; the only trace is a `DateWindow` after the fact (`equipment-desk.tsx:901-931`). - still open
  - The 420 bu tank is data without a card: `grainTankBu`/`grainTankCapacityBu` (`protocol.ts:1047-1048`) render as raw fields at best, and the unload action is a buried specialist tool (`machinery-logistics.ts:648`). - still open
  - No wet-holding warning at the moment it matters: Storage shows wet-holding and heating badges (`storage-desk.tsx:349-357`), but the unload decision never says "the chain, not the combine, is the limit". - still open
  - Settings and header remain generic: the same missing window band and live loss as the class-7, against the same engine loss path (`crop-completion-harvest.ts:790-846`). - still open
  - The long replacement lead does not change breakdown recovery: the Down badge and repair quote (`equipment-desk.tsx:233-274,1041-1074`) read identically to a skid loader's. - _likely addressed - verify_ (wave: "loader bay")
  - Auction on a $240,000 asset shows no hammer, commission, transport or NAV delta (`equipment-desk.tsx:1281-1322`). - still open
  - No suggestion ever says "order now" or "your harvest capacity is short": suggestions cover a mature field and a market event (`suggestions.ts:111-125,260-274`), not equipment capacity. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
