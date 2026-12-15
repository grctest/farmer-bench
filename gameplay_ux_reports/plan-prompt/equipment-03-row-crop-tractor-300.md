# Row-crop tractor (300 hp) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-03-row-crop-tractor-300.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The 300-hp T3 tractor is a real dealer row with its $160,000 price, 500 L tank, 26 L/h burn and 21-day lead printed in the compare sheet and shown as a delivery window after ordering - but the 21-day lead is not a calendar constraint anywhere, and the order confirm, on-order card, cancel terms, milestone checklist and repair-versus-replacement framing the prompt centres on do not exist.

## What the prompt asks for

- A Machinery Shop card ("Row-crop tractor - 300 hp", "Special order - 21 days") plus a Holdings "On order" card and a "Big tractor" milestone checklist.
- The 21-day lead as the central planning constraint, visible from Shop to field.
- What T3 power unlocks and why the largest implements need it.
- The cost of scale: 26 L/h burn, 500 L tank, high-value wear and repair.
- A real new-versus-used-versus-lease tradeoff on a $160,000-class asset.
- Order date chosen on a calendar strip that marks planting windows, with "too late for spring planting" as a first-class warning.
- Cancel or change an order with deposit handling explained.
- A repair dialog that states "a replacement takes 21 days" beside the quote and offers repair and contractor paths.
- Auction preview with hammer estimate, commission, transport, relist, lien and net, and a NAV delta before listing.
- Receipts for order, delivery, refuel, repair and auction that stay in the dialog with cash and NAV before/after.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Shop card with T3, price and 21-day lead | partial | partial | no | `shop-dialog.tsx:234-311` prints tier, hp, price, used, lease and `21 day lead` from `DealerMachineView.leadTimeDays` (`protocol.ts:2895-2915`); no "special order" framing |
| T3 implement ceiling explained | no | no | no | No ceiling text; `requiredPowerHp` is on implements (`protocol.ts:2902`) and checked only after attachment (`equipment-desk.tsx:1492-1530`) |
| Order planner with planting windows | no | no | no | No calendar strip; `DateWindow` exists (`game-ui.tsx:385-426`) but only delivery and bloom windows feed it |
| "Too late for spring planting" warning | no | no | no | No season-overlap logic in `_astro` |
| On-order card with deposit and cancel terms | no | partial | no | Delivery window in the dossier (`equipment-desk.tsx:1584-1610`); `MachineRow` has no on-order badge (`equipment-desk.tsx:246-287`) |
| 500 L refuel bounded and defaulted | partial | partial | partial | Default = missing to full (`action-catalog.ts:2840-2856`); no max in the field (`action-fields.ts:1033-1046`); clamp in `refuelTank` (`machinery.ts:646-694`) |
| 26 L/h burn and range visible | partial | partial | no | Rated burn shown only in the Fuel card for machines with a dealer rate (`equipment-desk.tsx:1005-1010`); no range line |
| Repair with 21-day replacement lead | partial | partial | partial | Repair & resume section `equipment-desk.tsx:1759-1792`; repair form `action-fields.ts:821-841`; no replacement-lead note |
| Auction net and NAV preview | partial | no | no | `auctionImpact` is dependency-only (`machine-dossier.ts:691-748`); engine rates at `machinery.ts:1902-1924` |
| Milestone checklist | no | no | no | `tutorial.ts:100-170` has no machinery milestone |
| Receipts with cash/NAV deltas | partial | partial | partial | Generic receipt (`action-dialog.tsx:883-940`) with NAV witness strip (`outcome-banner.tsx:307-395`) |
| Machine on the map | no | no | no | `buildingTiles` maps only housings (`view-model.ts:300-318`) |

Legend: `yes` = present on that surface; `partial` = reachable but incomplete; `no` = absent. Guided Farm is the `/game` dashboard (`GameScreen.tsx`); Manual is the same dashboard plus the full tool form (`action-dialog.tsx`, "Open full tool form"); AI cockpit is the agent run view (`AIScreen.tsx`, `RunDetail.tsx` decision trace).

## Gaps

- The 21-day lead is a compare-table cell (`shop-dialog.tsx:352-355`) and a post-purchase date window; nothing at order time states the arrival date against the planting calendar, and the confirm does not repeat it.
- No on-order card: an ordered $160,000 machine disappears into the fleet list until `availableDay`, although `MachineView` carries `availableDay`, `availableYearIndex`, `leadTimeDays` and `orderedDay` (`protocol.ts:3011-3018`).
- Cancel terms and deposit handling are not shown.
- T3 power has no explanation: no ceiling line, no "why the biggest implements need it", and the picker does not group implements by compatibility.
- Wear and repair for a high-value asset read the same as a 75-hp tractor's; no replacement-lead note sits beside the repair quote.
- The auction check lists dependent orders and fields (`machine-dossier.ts:691-748`) but not the money: hammer estimate, 3% commission, $150 transport, $75 relist, lien and net.
- The service history is a set of raw records; no timeline joins hours, services, repairs and calibrations.
- The refuel field does not know the 500 L tank as a bound.
- No milestone, no suggestion, no map presence.

## Proposed UX

- The Machinery Shop card for the 300 hp is a "Special order" card: `T3 - 300 hp`, `$160,000 new · $84,000 used · $3,600/mo`, and the lead in bold as part of the title line: `Special order: 21 days`.
- The compare drawer shows 150 hp versus 300 hp on identical rows: hp, implement ceiling, tank (250 vs 500 L), burn (14 vs 26 L/h), price, lease, lead (7 vs 21 days) with delta chips.
- Order planner is the primary screen: a 12-week calendar strip with planting and harvest windows shaded, an order-date picker, and the computed delivery date drawn as a marker. The confirm line reads `Order day 118 → arrives day 139 · after spring planting closes (day 135)` with the warning in the warning tone - not a footnote.
- Acquisition rows (new/used/lease) each show price, condition and `arrives day 139`, and the deposit `$16,000` with `cancel before day 139 for a full refund` as read-only facts behind one confirming Cancel action on the on-order card.
- On-order card at the top of the desk: machine name, deposit paid, `arrives in 14 days`, `cancel terms`, and a mini calendar with the planting window it will miss or make.
- Machine header states the ceiling `300 hp · pulls ≤ 300 hp implements`, and the T3 implement list is grouped first.
- Repair dialog: `Repair $6,400 · ready in 4 days` beside `A replacement takes 21 days` and `Book a contractor for the urgent window` as a third path.
- Auction card: `Hammer estimate $96,000 (estimate) · commission $2,880 · transport $150 · relist $75 · lien none · net $92,895` and `NAV change -$67,105` before listing.
- Refuel dialog: `Tank 210 / 500 L`, stepper bounded 0-290 L, `range ≈ 11.1 h at 26 L/h`.

## Data and server needs

- Publish the tractor's implement ceiling (or the full implement list with `required_power_hp`) so the UI can group and explain; the dealer catalog is already served (`protocol.ts:2888-2915`).
- Add `fuelCapacityL` to `DealerMachineView` for the upgrade compare and the refuel bound.
- Expose crop planting and harvest windows for the order planner; the catalog has them (`catalog/crops.ts:274-300`) but no dashboard slice carries them.
- `MachineView` already carries `leadTimeDays`, `availableDay`, `availableYearIndex` (`protocol.ts:3011-3018`); add `orderedDay`, deposit cents and cancel terms for the on-order card.
- The repair dialog needs the engine replacement lead as a field, not a hard-coded copy: it is the catalog `lead_time_days` (`equipment.json:57-83`).
- The auction preview needs book value, condition, hours, age, commission, transport, relist and lien from `machinery.ts:1902-2100`.
- `language.ts` needs `LEAD_TIME_EXCEEDS_HORIZON` ("This order would arrive after the season ends. Order earlier, choose a used unit, or shorten the term.").
- The milestone checklist needs a published "owned a T3" fact; the fleet view already carries tier (`protocol.ts:2974-3030`).

## Accessibility

- The calendar strip is a grid with each cell's accessible name carrying the date and window ("12 April, planting opens"), matching the visible label.
- The 21-day lead line's accessible name includes the arrival date, not just the number.
- Keyboard path: Shop → compare → order planner (date picker) → acquisition radios → confirm → on-order card → cancel. Focus trapped and returned (`action-dialog.tsx:130`).
- Warnings are icon + text; the "too late" warning is not colour-only.
- Tabular figures and units on every number; reduced motion keeps the countdown static with its value.
- At 360 px the calendar strip scrolls horizontally inside its own region rather than the page overflowing; acquisition rows stack.
- Axe: the calendar is a `grid` with headers, the on-order card is a labelled region, and the repair dialog's 21-day note is programmatically associated with the quote.

## Player mental model and learnability

- **Prerequisites:** the student runs a productive 150 hp operation and knows lead time, wear and NAV from it.
- **Likely misconception:** the biggest tractor can be ordered when needed. The order planner must make the 21-day lead a calendar constraint, not a footnote.
- **First success:** order in time for planting, track the on-order card, and run one high-capacity pass after delivery.
- **Teaching order:** the T3 ceiling → the 21-day lead → new versus used versus lease → operating cost (500 L tank, 26 L/h) → pairing → service and breakdown → resale and NAV.
- **Safe practice:** the order planner shows the crop windows the delivery overlaps before a deposit is paid, and cancel terms sit on the on-order card.

## Usability risks

- **Ordering after the planting window is gone** - prevention: "too late for spring planting" is a first-class warning at order time; recovery: the on-order card repeats it and cancel terms are shown.
- **Treating a breakdown like the 150 hp one** - prevention: the repair dialog notes the 21-day replacement lead; recovery: repair is the fast path and contractor fallback is quoted.
- **Pairing the wrong tier** - prevention: the machine card lists the T3 requirement; recovery: the refusal names the matching machine.
- **Trusting the auction hammer** - prevention: the auction card itemises commission, transport, relist and lien; recovery: net and NAV delta are shown before listing.
- **The 21-day lead treated as a footnote** - prevention: the arrival date appears on the Shop card, the order confirm and the on-order card; recovery: cancel terms are shown before the deposit is kept.
- **A repair quote read without the replacement lead** - prevention: "a replacement takes 21 days" sits beside the quote; recovery: the contractor fallback is quoted in the same dialog.

## Emotional experience and pacing

- **Before:** big ambition - planning a whole season around one machine.
- **During:** the tension of a countdown and the relief of a delivered machine doing serious work.
- **After:** pride if the timing worked, a costly but clear lesson if it did not.
- **Peak and ending:** the tractor arriving before the window opens is the peak; the year-end NAV review is the ending. Remove the feeling that a late order was unavoidable.

## Juice and feedback moments

- **Order placed** (level 1): the 21-day clock starts on the on-order card with the deposit line; reduced motion: static countdown; sound: none.
- **Delivery** (level 3): the machine rolls in and the milestone checklist ticks; reduced motion: the card appears with details; sound: opt-in engine idle.
- **High-capacity pass completes** (level 2): the large acreage outcome and hours post together; reduced motion: the same summary; sound: none.

## Open questions

- Does a 21-day lead make the 300 hp a strategy choice, or a trap for an unlucky first order?
- Is the lease option meaningful next to the $160,000 purchase?
- Should the milestone checklist tease the 300 hp before the player can afford it?

## Acceptance criteria

- [ ] A student sees the 21-day lead before ordering and understands the planning risk.
- [ ] Delivery is tracked on the on-order card and cannot be bypassed.
- [ ] The tractor is absent from the starting fleet and appears only after acquisition.
- [ ] Power pairing is explained and enforced.
- [ ] Fuel, wear and service are visible and consequential.
- [ ] Breakdown recovery acknowledges the long replacement lead and offers repair or contractor.
- [ ] Sale preview shows net cash and NAV.
- [ ] State persists across save and year boundary.
- [ ] The order date is chosen on a calendar that shows planting windows, and the 21-day arrival is on every acquisition option.
- [ ] Refuel litres are bounded by the 500 L tank, unit-labelled and default to full.
- [ ] The repair dialog states the 21-day replacement lead and offers repair and contractor paths.
- [ ] The order and auction receipts stay in the dialog with cash and NAV deltas.
- [ ] The order planner at 360 px has no overflow and no serious axe violations.

## Core dependencies (out of scope)

- Lead time, prices and starting-fleet composition are server catalog facts.
- Wear, fuel burn, service and breakdown are engine mechanics.
- Auction and lien settlement are server-side.
- Field pace being implement-governed is a core simulation detail.
