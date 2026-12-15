# Row-crop tractor (150 hp) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-02-row-crop-tractor-150.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The 150-hp row-crop tractor is in the dealer catalog with its price, used price, lease, 250 L tank, 14 L/h burn and a 7-day lead that the compare sheet and dossier delivery window both print - but the 75-versus-150 upgrade comparison, the season-overlap warning at order time, an on-order card, and the T2 implement ceiling are not presented as a decision.

## What the prompt asks for

- A Machinery Shop card ("Row-crop tractor - 150 hp") with an "unlocks 150/200-hp implements" badge and a Holdings card.
- An upgrade checklist framing the step up from the utility tractor.
- Buy new / used / lease with total cost, delivery date and condition on each option.
- The 7-day lead made a planning fact: "Order now, arrives in 7 days", and the season windows it overlaps warned at order time.
- An on-order card in Holdings: delivery date, deposit, cancel terms.
- A refuel dialog bounded by the 250 L tank, defaulting to a full tank.
- Implement pairing that lists T2 items first and marks over-tier ones with the reason.
- Mud/frost wear-multiplier warnings and a job preview with fuel range and hours estimate.
- Repair and auction previews with net cash and NAV before commitment.
- Receipts for order, delivery, refuel and auction that stay in the dialog with NAV deltas.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Shop card with power tier and lead | partial | partial | no | `shop-dialog.tsx:234-311` prints tier, hp, price, used, lease and `7 day lead` from `DealerMachineView.leadTimeDays` (`protocol.ts:2895-2915`) |
| "Unlocks 150/200-hp implements" badge | no | no | no | No implement-ceiling text anywhere; `requiredPowerHp` exists on implements (`protocol.ts:2902`) |
| Upgrade compare 75 vs 150 | no | no | no | No compare component; both rows exist in `equipment.json:4-56` |
| Three options with price, condition and delivery | partial | partial | no | Compare table `shop-dialog.tsx:325-398`; used row hardcodes "now" and shows no condition or hours |
| 7-day lead at purchase | partial | partial | no | Delivery column `7 d` (`shop-dialog.tsx:352-355`); `buyMachineLines` prints "7 day lead" (`action-summary.ts:309-318`) |
| Season-overlap warning at order | no | no | no | No order planner; `DateWindow` exists (`game-ui.tsx:385-426`) but is fed only delivery and bloom windows |
| On-order card with cancel terms | no | partial | no | Delivery window in the dossier (`equipment-desk.tsx:1584-1610`) shows the on-order window; no card, deposit or cancel terms |
| Refuel bounded by 250 L, default full | partial | partial | partial | Default = missing to full (`action-catalog.ts:2840-2856`); field has min 1, no max (`action-fields.ts:1033-1046`); overfill clamped by `refuelTank` (`machinery.ts:646-694`) |
| T2 implements listed first, over-tier marked | partial | partial | partial | Implement picker is the generic equipment option list (`entity-options.ts:197-202`); power check after attachment (`equipment-desk.tsx:1492-1530`) |
| Mud/frost warnings with multiplier | partial | partial | no | `fieldConditions` (`machine-dossier.ts:1253-1350`) in dossier `1545-1575`; no wear multiplier, no job preview |
| Repair/auction net cash and NAV previews | partial | partial | partial | Repair quote from records (`machine-dossier.ts:277-308`); auction check is dependency-only (`machine-dossier.ts:691-748`); NAV witness in `outcome-banner.tsx:307-395` |
| Receipts with NAV delta | partial | partial | partial | Generic receipt cents rows (`action-dialog.tsx:883-940`) |
| Machine on the map / on-order marker | no | no | no | `buildingTiles` maps only housings (`view-model.ts:300-318`) |

Legend: `yes` = present on that surface; `partial` = reachable but incomplete; `no` = absent. Guided Farm is the `/game` dashboard (`GameScreen.tsx`); Manual is the same dashboard plus the full tool form (`action-dialog.tsx`, "Open full tool form"); AI cockpit is the agent run view (`AIScreen.tsx`, `RunDetail.tsx` decision trace).

## Gaps

- The upgrade is not a comparison: nothing puts 75 hp and 150 hp side by side in power, tank (70 vs 250 L), burn (7 vs 14 L/h), implement ceiling and price ($28,000 vs $70,000), although both catalog rows are served to the client (`protocol.ts:2888-2915`).
- The 7-day lead is a column cell. The order confirm does not repeat it, does not show the date, and does not show the crop windows it overlaps; the delivery `DateWindow` appears only after purchase, buried in the dossier.
- There is no on-order surface in Holdings: `MachineRow` shows Down, Laid up and Repair badges only (`equipment-desk.tsx:246-287`), so an ordered tractor is invisible until it arrives.
- Cancel terms and deposit are not shown anywhere.
- The used row claims "now" delivery and hides its 58% delivery condition (`machinery.ts:714`).
- The implement list is not ordered by compatibility and does not mark over-tier implements; the refusal only appears after a power check.
- The refuel form does not know the 250 L tank as a maximum, so the clamp is discovered after submit.
- The job preview with fuel range (`250 L at 14 L/h`) and hours estimate does not exist.
- The auction preview is a dependency list, not money: no hammer estimate, commission, transport or lien.
- There is no machine presence on the farm map, ordered or delivered.

## Proposed UX

- The Shop Machinery tab leads with a "Next step" card when a T1 tractor exists: `Row-crop tractor 150 hp` with `T2 · pulls up to 150 hp implements`, `$70,000 new · $36,750 used · $1,575/mo lease`, `Special order: arrives in 7 days`.
- The card's compare drawer is a two-column table with 75 hp on the left and 150 hp on the right, identical rows: engine hp, implement ceiling, fuel tank, rated burn, new price, used price, lease. Each row's difference is emphasised with a delta chip (`+75 hp`, `+180 L`, `+7 L/h`), and the recommendation line states the tradeoff rather than a winner.
- Acquisition sheet: three radio rows (New $70,000 · arrives day 132 · 100% condition / Used $36,750 · arrives now · 58% condition, hours unknown / Lease $1,575/mo × 12 · arrives day 132). Cash after and NAV impact per row.
- Order confirm is the planning screen: an order date picker on a calendar strip that marks planting and harvest windows, the computed delivery date, and a first-class warning `Arrives after spring planting closes` when it overlaps badly. Total cost, deposit and NAV delta sit beside it.
- After ordering, an On-order card appears at the top of the Machinery desk and in Holdings: `Row-crop tractor · ordered day 125 · arrives day 132 · deposit $7,000 paid · cancel before arrival for a full refund`. A countdown and a single confirming Cancel action.
- On delivery the card becomes a normal machine card and a receipt posts: deposit, balance, NAV delta, `Back to Holdings`.
- The machine header states the ceiling: `150 hp · pulls ≤ 150 hp implements`, and the implement picker groups `Compatible` first, `Needs more horsepower` after, each with its requirement.
- Refuel dialog: `Tank 90 / 250 L`, stepper bounded 0-160 L, unit chip, yard level and delivery fee.
- Job preview: field trafficability, mud/frost with the wear multiplier, `Fuel range ≈ 17.9 h at 14 L/h`, expected hours and outcome.

## Data and server needs

- `DealerMachineView` already carries tank? No - add `fuelCapacityL` and `fuelLPerHour` is present; `fuelCapacityL` must be added to the dealer row (`protocol.ts:2895-2915`) for the upgrade compare and refuel bound.
- Publish the implement ceiling per tractor (the maximum `required_power_hp` across compatible implements) or let the UI derive it from the served dealer catalog, which already includes implements.
- Expose the crop planting/harvest windows as a bounded calendar slice for the order planner; the crop catalog has windows (`catalog/crops.ts:274-300`) but the dashboard receives no window strip.
- `MachineView` carries `leadTimeDays`, `availableDay`, `availableYearIndex` (`protocol.ts:3011-3018`); the on-order card needs `orderedDay`, deposit and cancel terms added to the view.
- Add `language.ts` entries for `LEAD_TIME_EXCEEDS_HORIZON`, `TIER_NOT_QUALIFIED` and `DUPLICATE_EQUIPMENT`.
- The refuel field maximum should come from `MachineView.fuelCapacityL`, and `action-fields.ts` can accept a context-derived max the way the suggested litres are already context-derived (`action-catalog.ts:2840-2856`).

## Accessibility

- The compare table has a caption and column headers; the delta chips are text, not colour only.
- The order planner's calendar cells have accessible names with the date and window ("12 April, planting opens"), matching the visible label.
- The 7-day lead line's accessible name includes the date ("arrives 12 April, 7 days").
- Keyboard path: Shop → compare → acquisition radios → order confirm → on-order card → cancel; focus trapped and returned (`action-dialog.tsx:130`).
- Numbers are tabular with units; reduced motion freezes the countdown but keeps the numbers.
- At 360 px the compare table becomes stacked rows per attribute, and the order planner scrolls its calendar strip rather than overflowing.
- Axe: no serious violations in the order dialog; the cancel action is a single labelled button.

## Player mental model and learnability

- **Prerequisites:** the student has run the starter tractor for a season and knows work orders, fuel and service.
- **Likely misconception:** a bigger tractor is just faster. The compare must show the implement ceiling, tank and burn, not only horsepower.
- **First success:** order the 150 hp early enough, pair it with a T2 implement, and finish a field plan inside its window.
- **Teaching order:** the power tier and unlocked implements → the 7-day lead → the operating rhythm (250 L tank, 14 L/h) → pairing → mud and frost wear → service and calibration → resale and NAV.
- **Safe practice:** the job preview shows fuel range, wear multiplier and expected outcome before the work order runs.

## Usability risks

- **Ordering too late for the season** - prevention: the delivery date is prominent at purchase and the season overlap is warned; recovery: the on-order card shows the countdown and cancel terms.
- **Pairing an over-tier implement** - prevention: the machine card lists the T2 ceiling and the picker groups by compatibility; recovery: the refusal names the needed tier with a Shop link.
- **Running a muddy or frosty field** - prevention: warnings with the wear multiplier precede the job; recovery: a rejected job rolls back without consuming fuel, hours or cash.
- **Trusting an auction estimate** - prevention: the auction card itemises commission, transport, relist and lien; recovery: net is shown before listing and NAV delta after.
- **The 7-day lead read as instant** - prevention: the delivery date sits beside the price on every option and the confirm repeats it; recovery: the on-order card counts down and cancel terms are shown.
- **A refuel field that accepts more than the tank** - prevention: litres are bounded to 250 L and clamp on blur with a message; recovery: the value resets to tank capacity.

## Emotional experience and pacing

- **Before:** ambition - the step up from the utility tractor.
- **During:** capable, busy work; the bigger machine should feel like more responsibility, not just more speed.
- **After:** the satisfaction of a season that finally fits.
- **Peak and ending:** the first completed large field plan is the peak; the auction or year-end NAV review is the ending. Remove the feeling that the upgrade solved everything by itself.

## Juice and feedback moments

- **Tractor delivered** (level 3): the machine rolls into Holdings and the on-order card closes; reduced motion: the card appears with its details; sound: opt-in engine idle.
- **Field plan completes** (level 2): the field outcome, fuel and hours post together; reduced motion: the same summary; sound: none.
- **Breakdown** (level 1): the out-of-service banner appears with readiness days and the contractor fallback; reduced motion: same; sound: none.

## Open questions

- Is the 7-day lead long enough to teach planning without blocking a first season?
- Does the compare sheet make the 150-hp step feel earned, or obvious?
- How much service downtime is instructive before it is just annoying?

## Acceptance criteria

- [ ] A student can acquire the tractor and see when it arrives without reading JSON.
- [ ] The upgrade comparison explains what the extra horsepower, tank and burn unlock.
- [ ] The 7-day lead is visible at purchase, on the confirm and in Holdings.
- [ ] Implement pairing enforces the power tier with a helpful message.
- [ ] Mud and frost warnings precede field work.
- [ ] Repair and sale previews show net cash and NAV.
- [ ] State persists across save and year boundary.
- [ ] Refuel litres are bounded by the 250 L tank, unit-labelled and default to a full tank.
- [ ] The order confirm shows the season-overlap warning before the deposit is paid.
- [ ] The order and auction receipts stay in the dialog with NAV deltas.
- [ ] The order planner at 360 px has no overflow and no serious axe violations.

## Core dependencies (out of scope)

- Lead times, prices and used condition are catalog/server values.
- Wear, fuel, service and breakdown are engine mechanics.
- Auction settlement and lien rules are server-side.
- The catalog speed governing only switch travel (not field work) is a core detail the UI can only label honestly.
