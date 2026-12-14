# Row-crop tractor (150 hp) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-02-row-crop-tractor-150.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - a 150 hp tractor is already in the starting fleet and its dossier exposes condition, fuel, hours, service and calibration, but the upgrade comparison, the seven-day lead as a planning fact, the T2 implement ceiling and the on-order card are not player-facing.

## What the prompt asks for

- Make the upgrade decision clear: what 150 hp unlocks that 75 hp cannot pull.
- Show the cost of waiting: a seven-day lead means ordering before you need it.
- Teach the operating rhythm on a bigger machine: 250 L tank, 14 L/h burn, wear, service, calibration.
- Make field conditions and implement pairing matter.
- Keep resale and NAV honest on a high-value asset.
- Guided Farm: a Machinery Shop card with an "unlocks 150/200-hp implements" badge, a Holdings card and an upgrade checklist.
- Manual: machinery list, machine detail, work-order binding, calibration, refuel, repair and auction.
- AI cockpit: acquisition, configuration, service and sale calls with the cash and NAV trail.
- Warn at order time when delivery misses the season, and roll back rejected jobs without consuming fuel, hours or cash.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Acquire new / used / lease | partial | partial | partial | Shop Equipment opens `buy_machine` with no picker (`shop-dialog.tsx:124-131`; `action-catalog.ts:411`); `lease_machine` is a specialist form (`machinery.ts:1689`) |
| Upgrade compare 75 vs 150 | no | no | no | No component; catalog hp, tank, burn and prices are not in `TurnContext` |
| Seven-day lead visible at purchase | no | partial | no | `leadTimeDays` only appears after an order exists (`protocol.ts:1015-1060`); the catalog lead is returned by `get_machinery_status` (`machinery.ts:655-840`), not shown |
| On-order card with delivery countdown and cancel terms | no | partial | no | Delivery window only inside the machine dossier (`equipment-desk.tsx:901-931`; `machine-dossier.ts:1247-1272`) |
| Machine card (condition, hours, fuel, service, calibration, implement) | no | partial | no | Manual Holdings is condition/down only (`holdings-card.tsx:64-84`); the Equipment dossier has the rest (`equipment-desk.tsx:758-1264`) |
| T2 implement pairing enforced with a helpful message | partial | partial | partial | `configure_machine` with text `implement_id` (`machinery-configure.ts:37-45`); tier refusal `TIER_NOT_QUALIFIED` (`machinery.ts:866-878`) |
| Job preview with mud/frost wear multiplier | no | partial | no | `fieldConditions` only when a field is linked (`equipment-desk.tsx:866-899`) |
| Refuel, calibrate, repair, lay up | partial | partial | partial | Specialist forms (`machinery-logistics.ts:115,831,1567`; `machinery-repair.ts:55`); dossier sections (`equipment-desk.tsx:933-1074`) |
| Breakdown recovery with contractor fallback | partial | partial | no | Out-of-service badge and repair days (`equipment-desk.tsx:233-274`); no banner or fallback |
| Auction net and NAV delta before listing | partial | partial | partial | `auctionImpact` shows dependents only (`machine-dossier.ts:639-728`); auction action has no inputs (`action-catalog.ts:822`) |
| State persists across save and year | yes | yes | partial | Session persistence in `manager.ts`; the cockpit only shows logs |

Legend: yes = the mode exposes the task end to end; partial = an action exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- The "step up" is already in the shed: the starting fleet includes a `row_crop_tractor_150` at 55% condition and 5,800 h (`equipment.json:1009-1014`; `scenario.ts:590`). The Shop never frames the choice as "replace the tired one" versus "add a second", so an upgrade pitch would misrepresent the farm.
- No upgrade compare. The 75 vs 150 differences - 75/150 hp, 70/250 L tank, 7/14 L/h burn, $28,000/$70,000 new, 0/7-day lead - exist only in the catalog (`equipment.json:4-58`) and in `get_machinery_status` (`machinery.ts:655-840`).
- The seven-day lead is invisible before purchase because the dealer catalog is not in the client. It becomes visible only after an order, as `availableDay`/`daysLeft` in the dossier (`equipment-desk.tsx:492-505`).
- Order-time season warnings are server-side only: `latePlantingWindowVerdict` (`machinery.ts:519-560,911-926`) and `LEAD_TIME_EXCEEDS_HORIZON` (`machinery.ts:986-995`) refuse or explain after the player has filled a form, not in a planner before it.
- The Guided `buy_machine` dialog has no fields: `equipmentId` is optional in the generated schema and optional inputs are hidden (`action-catalog.ts:1188-1266`), so the player cannot name a machine at all.
- `MachineView` carries no `powerHp`, `tier` or catalog name (`protocol.ts:1015-1060`); the fleet reads `row_crop_tractor_150` (`observation.ts:890`) and the implement ceiling cannot be explained.
- `implement_id` is free text and `attachmentId` has no entity options (`entity-options.ts:46-72`), so pairing a T2 implement is a catalog-id exercise.
- There is no job preview in the work-order flow: fuel range, hours, wear multiplier and expected outcome are not presented before committing (`equipment-desk.tsx:866-899` is desk-only).
- Breakdown has no readiness countdown, no primary repair action and no contractor fallback in the panel, despite `book_contractor` being available elsewhere.
- Calibration is a table of ages without an overdue state or a consequence sentence (`equipment-desk.tsx:979-1039`).
- No hint, suggestion, achievement or tutorial covers machinery (`hints.ts:4-30`; `suggestions.ts:97-330`; `achievements.ts:45-100`; `tutorial.ts:82-120`).

## Proposed UX

- **Shop > Machinery > Row-crop tractor (150 hp) card**: "T2 - 150 hp", pulls 150/200-hp implements, $70,000 new / $36,750 used / $1,575 per month lease, "Order now, arrives in 7 days", and a `Compare with your 75 hp` link. A small "already in your fleet" chip when one is owned keeps the shop honest.
- **Upgrade compare**: rows for power, tank, burn, implements unlocked, new/used/lease price, lead time and what the extra capacity lets a season do. The summary frames the tradeoff ("the 150 finishes the planting window; the 75 finishes the acres it can reach").
- **Order planner**: a calendar strip with order date, delivery date and the crop windows the delivery overlaps; "too late for spring planting" is a first-class warning with the last useful order date, not a server refusal.
- **On-order card** in the Holdings rail: machine, deposit paid, delivery countdown, cancel terms, and a link to the season window it will miss or make.
- **Machine card**: condition ring, engine hours, fuel gauge (250 L), service countdown, calibration chip, attached implement, bound work orders, and a "powers up to 150 hp implements" line.
- **Implement picker** filtered to T2, with the filter explained and an over-tier refusal that names the required tractor tier and links to the Shop.
- **Job preview**: trafficability, mud/frost wear multiplier in words, fuel range from 250 L at 14 L/h, expected hours, and expected outcome.
- **Workshop dialogs**: refuel, repair with downtime and express-vs-yard, calibrate with consequences, lay up, and an auction card with hammer estimate, 3% commission, transport, relist fee, lien and net estimate.
- **Breakdown banner**: "Out of service - ready in 3 days", with `Repair`, `Schedule maintenance` and `Book a contractor` as peers.
- Primary flow: Shop > Machinery -> compare with the 75 -> order early -> on-order countdown -> delivery -> attach T2 implement -> job preview -> run -> service -> sale.

## Data and server needs

- Project the dealer catalog (id, name, tier, hp, required hp, lead, new/used/lease prices, tank, burn, capabilities) into `TurnContext`; `get_machinery_status` already assembles it (`machinery.ts:655-840`). Add a `DealerMachineView` to `protocol.ts`.
- Extend `MachineView` with `equipmentId`, catalog `name`, `powerHp`, `tier`, `fuelBurnLPerHour`, `serviceIntervalHours` and `dailyWearPct`; most exist server-side.
- Project `get_machinery_status` machine rows into a typed desk view (hours until service, lease remaining, sale quote, book value, cold-start risk) instead of regexing the machine record in `machine-dossier.ts`.
- Add a `DeliveryPlanView` (ordered day, available day, queue position, season windows overlapped, cancel terms, deposit) from the order data plus `latePlantingWindowVerdict` (`machinery.ts:519-560`).
- Add equipment and implement options to `buildEntityOptions` (`entity-options.ts:46-72`) so `equipmentId` and `implement_id` become pickers.
- Add named preview details for `buy_machine`/`lease_machine`: total cost, condition and hours at delivery, delivery date, NAV delta, monthly payment.
- Feed the job preview from the existing `start_work_order` dry run (fuel, hours, wear, trafficability) and render it as a preview sheet, not a raw details list.
- No new route: the session context already carries the data; keep seed redaction in `observation.ts#redactSeeds`.

## Accessibility

- All gauges have text values with units; the compare table has headers, a caption and a text summary.
- Warnings pair icon and text, and the mud/frost multiplier is written in words as well as a number.
- Keyboard path: Shop -> compare -> order -> delivery card -> machine card -> implement picker -> job preview.
- Reduced motion keeps values and removes needle sweeps; numbers are tabular; the delivery countdown is not conveyed by motion or color alone.

## Player mental model and learnability

- **Prerequisites:** the student has run the starter tractor for a season and knows work orders, fuel and service.
- **Likely misconception:** a bigger tractor is just faster. The compare must show the implement ceiling, tank and burn, not only horsepower.
- **First success:** order early enough, pair the tractor with a T2 implement, and finish a field plan inside its window.
- **Teaching order:** the power tier and unlocked implements -> the seven-day lead -> the operating rhythm (250 L, 14 L/h) -> pairing -> mud and frost wear -> service and calibration -> resale and NAV.
- **Safe practice:** the job preview shows fuel range, wear multiplier and expected outcome before the work order runs; the compare shows all three acquisition paths before cash moves.
- **Mode clarity:** the advisor can flag "order now for spring planting"; the copilot can draft the order for approval; the AI cockpit shows the model's order and its autonomy label, not a player tutorial.

## Usability risks

- **Ordering too late for the season** - prevention: the delivery date and affected windows are prominent at order time; recovery: the on-order card repeats the warning and shows cancel terms.
- **Pairing an over-tier implement** - prevention: the picker lists the T2 ceiling and explains the filter; recovery: the refusal names the required tier and links to the matching tractor.
- **Running a muddy or frosty field** - prevention: the job preview shows mud/frost and the wear multiplier; recovery: a rejected job rolls back without consuming fuel, hours or cash.
- **Trusting an auction estimate** - prevention: the auction card itemizes commission, transport, relist and lien; recovery: the net estimate is shown before listing and the NAV delta after.
- **Assuming the 150 is a pure addition** - prevention: the card says whether one is already owned and at what condition; recovery: the fleet row shows the inherited machine beside the new one with separate ids.

## Emotional experience and pacing

- **Before:** ambition - the step up from the utility tractor.
- **During:** capable, busy work; the bigger machine is more responsibility, not just more speed.
- **After:** the satisfaction of a season that finally fits.
- **Peak and ending:** completing the first large field plan is the peak; the auction or the year-end NAV review is the ending. Remove the feeling that the upgrade solved everything by itself.

## Juice and feedback moments

- **Tractor delivered** (level 3 on the first delivery, level 2 after): the machine rolls into the holdings rail and the on-order card closes; reduced motion: the card appears with its details; sound: opt-in engine idle.
- **Field plan completes** (level 2): the field outcome, fuel and hours post together and settle on the real values; reduced motion: the same summary; sound: none.
- **Breakdown** (level 1): the out-of-service banner appears with readiness days and the contractor fallback; reduced motion: the same static banner; sound: none.

## Open questions

- Is seven days long enough to teach planning without blocking a first season?
- Does the compare sheet make the 150 hp step feel earned, or obvious?
- How much service downtime is instructive before it is just annoying?

## Acceptance criteria

- [ ] A student can acquire the tractor and see when it arrives without reading JSON or a catalog id.
- [ ] The upgrade comparison explains what the extra horsepower and capacity unlock.
- [ ] The seven-day lead is visible at purchase and on an on-order card.
- [ ] Implement pairing enforces the power tier with a helpful message.
- [ ] Mud and frost warnings precede field work.
- [ ] Repair and sale previews show net cash and NAV.
- [ ] State persists across save and year boundary.

## Core dependencies (out of scope)

- Lead times, prices and used condition are catalog/server values (`equipment.json:32-58`).
- Wear, fuel, service and breakdown are engine mechanics.
- Auction settlement and lien rules are server-side.
- The catalog speed governing only switch travel (not field work) is a core detail the UI can only label honestly.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-08-equipment-fleet.md`):
  - dealer browser/compare
  - machine identity page
  - calibration state
- **Still open** (this report's own Gaps):
  - The "step up" is already in the shed: the starting fleet includes a `row_crop_tractor_150` at 55% condition and 5,800 h (`equipment.json:1009-1014`; `scenario.ts:590`). The Shop never frames the choice as "replace the tired one" versus "add a second", so an upgrade pitch would misrepresent the farm. - still open
  - No upgrade compare. The 75 vs 150 differences - 75/150 hp, 70/250 L tank, 7/14 L/h burn, $28,000/$70,000 new, 0/7-day lead - exist only in the catalog (`equipment.json:4-58`) and in `get_machinery_status` (`machinery.ts:655-840`). - _likely addressed - verify_ (wave: "dealer browser/compare")
  - The seven-day lead is invisible before purchase because the dealer catalog is not in the client. It becomes visible only after an order, as `availableDay`/`daysLeft` in the dossier (`equipment-desk.tsx:492-505`). - _likely addressed - verify_ (wave: "dealer browser/compare")
  - Order-time season warnings are server-side only: `latePlantingWindowVerdict` (`machinery.ts:519-560,911-926`) and `LEAD_TIME_EXCEEDS_HORIZON` (`machinery.ts:986-995`) refuse or explain after the player has filled a form, not in a planner before it. - still open
  - The Guided `buy_machine` dialog has no fields: `equipmentId` is optional in the generated schema and optional inputs are hidden (`action-catalog.ts:1188-1266`), so the player cannot name a machine at all. - still open
  - `MachineView` carries no `powerHp`, `tier` or catalog name (`protocol.ts:1015-1060`); the fleet reads `row_crop_tractor_150` (`observation.ts:890`) and the implement ceiling cannot be explained. - still open
  - `implement_id` is free text and `attachmentId` has no entity options (`entity-options.ts:46-72`), so pairing a T2 implement is a catalog-id exercise. - still open
  - There is no job preview in the work-order flow: fuel range, hours, wear multiplier and expected outcome are not presented before committing (`equipment-desk.tsx:866-899` is desk-only). - still open
  - Breakdown has no readiness countdown, no primary repair action and no contractor fallback in the panel, despite `book_contractor` being available elsewhere. - still open
  - Calibration is a table of ages without an overdue state or a consequence sentence (`equipment-desk.tsx:979-1039`). - _likely addressed - verify_ (wave: "calibration state")
  - No hint, suggestion, achievement or tutorial covers machinery (`hints.ts:4-30`; `suggestions.ts:97-330`; `achievements.ts:45-100`; `tutorial.ts:82-120`). - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
