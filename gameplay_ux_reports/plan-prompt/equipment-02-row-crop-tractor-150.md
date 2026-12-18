# Row-crop tractor (150 hp) - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/equipment-02-row-crop-tractor-150.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

Partially supported. The 150-hp row-crop tractor is a real dealer row with its $70,000 new / $36,750 used / $1,575 lease prices, 250 L tank, 14 L/h burn and 7-day lead printed in the dealer list, the compare table and the purchase summary (`equipment.json:32-56`; `shop-dialog.tsx:121-188,453-574`; `action-summary.ts:276-318`) - but the 75-versus-150 upgrade comparison, the season-overlap warning at order time, an on-order card, and the T2 implement ceiling are still not presented as a decision. What moved since the previous report: the engine now refuses a new-machine order that cannot arrive before the crop's final planting day (`registry/machinery.ts:506-541,894-901`), but the dashboard neither predicts nor explains that code, so it is a refusal rather than the planning surface the prompt asks for. Two new facts matter: the starter fleet already owns this tractor (`equipment.json:1008-1013`), and T2 acquisition is gated behind an equipment-training certification that the shop never mentions (`registry/machinery.ts:853-865`; `language.ts:955-956`).

## What the prompt asks for

- A Machinery Shop card ("Row-crop tractor - 150 hp") with an "unlocks 150/200-hp implements" badge and a Holdings card, plus an upgrade checklist.
- An upgrade comparison: 75 vs 150 hp in power, tank, burn, implement ceiling and price, so the step is a reasoned choice.
- Buy new / used / lease with total cost, delivery date and condition on each option.
- The 7-day lead as a planning fact ("Order now, arrives in 7 days"), with the crop windows it overlaps warned at order time.
- An on-order card in Holdings: delivery date, deposit, cancel terms.
- A refuel dialog bounded by the 250 L tank and defaulting to a full tank.
- Implement pairing that lists T2 items first and marks over-tier ones with the reason.
- Mud/frost wear-multiplier warnings and a job preview with fuel range and hours estimate.
- Repair and auction previews with net cash and NAV before commitment.
- Receipts for order, delivery, refuel and auction that stay in the dialog with NAV deltas.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Shop card with power tier and lead | partial | partial | no | `shop-dialog.tsx:121-188` prints tier, hp, price, used, lease, capabilities and `${leadTimeDays} day lead` from `DealerMachineView.leadTimeDays` (`protocol.ts:3386`); 7 days is `equipment.json:55` |
| "Unlocks 150/200-hp implements" badge | no | no | no | No implement-ceiling text; `requiredPowerHp` is published on implements (`protocol.ts:3376`, e.g. `equipment.json:92,120`) but not paired with the tractor |
| Upgrade compare 75 vs 150 | no | no | no | No compare component; the dealer compare table is one machine at a time (`shop-dialog.tsx:453-574`); both catalog rows are served (`equipment.json:5-56`) |
| Three options with price, condition and delivery | partial | partial | no | Compare table `shop-dialog.tsx:453-574`; used row hardcodes "now" (`:512`) and shows no condition or hours |
| 7-day lead at purchase | partial | partial | no | Delivery column `7 d` (`shop-dialog.tsx:493-495`); `buyMachineLines` prints `7 day lead` (`action-summary.ts:309-316`) |
| Season-overlap warning at order | no | no | no | No order planner in `_astro`; the engine refuses late orders with `LEAD_TIME_AFTER_PLANTING_WINDOW` (`registry/machinery.ts:506-541,894-901`), which has no dashboard explanation |
| On-order card with deposit and cancel terms | no | partial | no | Delivery window in the dossier (`equipment-desk.tsx:1578-1608` via `machine-dossier.ts:1338-1363`); no card, deposit or cancel terms; `MachineView` has no ordered day or deposit (`protocol.ts:3449-3504`) |
| Refuel bounded by 250 L, default full | partial | partial | partial | Default = missing to full (`action-catalog.ts:2865-2881`); field min 1, no max, quick values 100/500/1000 (`action-fields.ts:1069-1080`); clamp in `machinery.ts:612-643` |
| T2 implements listed first, over-tier marked | partial | partial | partial | Implement picker is the generic option list (`entity-options.ts:197-202,415-442`); power check after attachment (`equipment-desk.tsx:1486-1525`) |
| Mud/frost warnings with multiplier | partial | partial | no | `fieldConditions` (`machine-dossier.ts:1238-1336`) in dossier (`equipment-desk.tsx:1543-1576`); no wear multiplier, no job preview |
| Repair/auction net cash and NAV previews | partial | partial | partial | Repair quote from records (`machine-dossier.ts:279-310`); auction check is dependency-only (`equipment-desk.tsx:1990-2031`; `machine-dossier.ts:679-736`); NAV witness `outcome-banner.tsx:287-352` |
| Receipts with NAV delta | partial | partial | partial | Receipt stage `action-dialog.tsx:1043-1134`; cash span only when both keys exist (`:1014-1026`) |
| Machine on the map / on-order marker | no | no | no | `view-model.ts:302-321` maps only housings; `farm-board.tsx:481-577` has no machines |

Legend: `yes` = present on that surface; `partial` = reachable but incomplete; `no` = absent. Guided Farm is the `/game` dashboard (`GameScreen.tsx`); Manual is the same dashboard plus the full tool form (`action-dialog.tsx`, "Open full tool form"); AI cockpit is the agent run view (`AIScreen.tsx`, `RunDetail.tsx` decision trace).

## Gaps

- The upgrade is not a comparison: nothing puts 75 hp and 150 hp side by side in power, tank (70 vs 250 L), burn (7 vs 14 L/h), implement ceiling and price ($28,000 vs $70,000), although both catalog rows are served (`equipment.json:5-56`; `protocol.ts:3370-3389`).
- The 7-day lead is a column cell. The order confirm does not repeat it, does not show the date, and does not show the crop windows it overlaps; the delivery window appears only after purchase, inside the dossier (`shop-dialog.tsx:493-495`; `equipment-desk.tsx:1578-1608`).
- There is no on-order surface in Holdings: `MachineRow` shows Down, Laid up and Repair badges only (`equipment-desk.tsx:247-290`), so an ordered tractor is invisible until it arrives.
- Cancel terms and deposit are not shown anywhere (`protocol.ts:3449-3504` carries no deposit or cancel terms).
- The used row claims "now" delivery and hides its 58% delivery condition (`shop-dialog.tsx:501-517`; `machinery.ts:653-654`).
- The implement list is not ordered by compatibility and does not mark over-tier implements; the refusal only appears after a power check (`entity-options.ts:197-202,415-442`; `equipment-desk.tsx:1486-1525`).
- The refuel form does not know the 250 L tank as a maximum, so the clamp is discovered after submit (`action-fields.ts:1069-1080`).
- The job preview with fuel range (`250 L at 14 L/h`) and hours estimate does not exist.
- The auction preview is a dependency list, not money: no hammer estimate, commission, transport or lien (`equipment-desk.tsx:1990-2031`; `machinery.ts:1819-1837`).
- There is no machine presence on the farm map, ordered or delivered (`view-model.ts:302-321`).
- (new) The starter fleet already owns this tractor (`equipment.json:1008-1013`) beside the 75 hp, so the "upgrade" framing competes with a shed that already has both; a duplicate purchase is refused (`registry/machinery.ts:963-969`).
- (new) T2 acquisition is gated behind an equipment-training certification (`registry/machinery.ts:853-865` for buy, `:703-714` for lease), but the shop card never says so and the explanation is only `You do not yet qualify for that tier` (`language.ts:955-956`).
- (new) A late order is now refused by the engine rather than warned (`LEAD_TIME_AFTER_PLANTING_WINDOW`, `registry/machinery.ts:528-540`), and the code has no entry in `language.ts`, so the player reads a humanised code (`language.ts:1064-1078`).
- (new) The shop header says "orders arrive next morning" (`shop-dialog.tsx:310-313`) while this row carries a 7-day lead, and the buy receipt flavour says the machine is "on your fleet" (`action-dialog.tsx:1037`).
- (partly fixed) Delivery is now a dated window with days left and an on-order hint (`equipment-desk.tsx:1578-1608`), and calibration is a consequence board with due day and CTA (`:1656-1748`) - but neither is an on-order card.

## Proposed UX

- The Shop Machinery tab leads with a "Next step" card when a T1 tractor exists: `Row-crop tractor 150 hp` with `T2 · pulls up to 150 hp implements`, `$70,000 new · $36,750 used · $1,575/mo lease`, `Special order: arrives in 7 days`, and `Requires equipment training` with a training link when the tier is locked.
- The card's compare drawer is a two-column table with 75 hp on the left and 150 hp on the right, identical rows: engine hp, implement ceiling, fuel tank, rated burn, new price, used price, lease. Each row's difference is emphasised with a delta chip (`+75 hp`, `+180 L`, `+7 L/h`), and the recommendation line states the tradeoff rather than a winner.
- Acquisition sheet: three radio rows (New $70,000 · arrives day 132 · 100% condition / Used $36,750 · arrives now · 58% condition, hours unknown / Lease $1,575/mo x 12 · arrives day 132). Cash after and NAV impact per row.
- Order confirm is the planning screen: an order date picker on a calendar strip that marks planting and harvest windows, the computed delivery date, and a first-class warning `Arrives after spring planting closes` when it overlaps badly. Total cost, deposit and NAV delta sit beside it.
- After ordering, an On-order card appears at the top of the Machinery desk and in Holdings: `Row-crop tractor · ordered day 125 · arrives day 132 · deposit $7,000 paid · cancel before arrival for a full refund`, with a countdown and a single confirming Cancel action.
- On delivery the card becomes a normal machine card and a receipt posts: deposit, balance, NAV delta, `Back to Holdings`.
- The machine header states the ceiling - `150 hp · pulls ≤ 150 hp implements` - and the implement picker groups `Compatible` first and `Needs more horsepower` after, each with its requirement.
- Refuel dialog: `Tank 90 / 250 L`, stepper bounded 0-160 L, unit chip, yard level and delivery fee.
- Job preview: field trafficability, mud/frost with the wear multiplier, `Fuel range ≈ 17.9 h at 14 L/h`, expected hours and outcome.

## Data and server needs

- `DealerMachineView` (`protocol.ts:3370-3389`) already carries lead time, hp, required hp, width, fuel rate and tank? No - `fuelCapacityL` is missing; add it for the upgrade compare and the refuel bound.
- Publish the implement ceiling per tractor (the maximum `required_power_hp` across compatible implements) or let the UI derive it from the served dealer catalog, which already includes implements (`protocol.ts:3376`).
- Expose the crop planting/harvest windows as a bounded calendar slice for the order planner; the crop catalog has windows but the dashboard receives no window strip.
- `MachineView` carries `leadTimeDays`, `availableDay` and `availableYearIndex` (`protocol.ts:3480-3482`); the on-order card needs `orderedDay`, deposit cents and cancel terms added to the view.
- Add `language.ts` entries for `LEAD_TIME_AFTER_PLANTING_WINDOW` (`registry/machinery.ts:528-540`), `LEAD_TIME_EXCEEDS_HORIZON` (`language.ts:703-704`) with a date, and `TIER_NOT_QUALIFIED` with the certification and training path (`language.ts:955-956`).
- The refuel field maximum should come from `MachineView.fuelCapacityL` (`protocol.ts:3487`), the way the suggested litres already do (`action-catalog.ts:2865-2881`).

## Accessibility

- The compare table has column headers and a caption-like machine title (`shop-dialog.tsx:454-480`); any delta chips must be text, not colour only.
- The order planner's calendar cells need accessible names with the date and window ("12 April, planting opens"), matching the visible label.
- The 7-day lead line's accessible name should include the date ("arrives 12 April, 7 days"), not just the number.
- Keyboard path: Shop -> compare -> acquisition radios -> order confirm -> on-order card -> cancel; focus is trapped in dialogs (`action-dialog.tsx:166`; `shop-dialog.tsx:224`) and Escape raises the discard prompt (`action-dialog.tsx:262-271`).
- Numbers are tabular with units (`shop-dialog.tsx:455`; `action-summary.ts:760-781`); reduced motion keeps the countdown static with its value (`global.css:216-222`).
- At 360 px the compare table should stack per attribute; the current table is a plain four-column table (`shop-dialog.tsx:455-538`), and no 360 px overflow result is evidenced in this static audit.
- Touch targets: the shared number input is `min-h-10` = 40 px on small screens (`action-inputs.tsx:398,646,749,856`), below the 44 px target.

## Player mental model and learnability

- **Prerequisites:** the student has run the starter tractors for a season and knows work orders, fuel and service; on this farm both the 75 hp and 150 hp are already owned at start (`equipment.json:1001-1013`).
- **Likely misconception:** a bigger tractor is just faster. The compare must show the implement ceiling, tank and burn, not only horsepower.
- **First success:** pair the 150 hp with a T2 implement and finish a field plan inside its window - the "order early" lesson only matters when buying a second or bigger machine.
- **Teaching order:** the power tier and unlocked implements -> the 7-day lead -> the operating rhythm (250 L tank, 14 L/h) -> pairing -> mud and frost wear -> service and calibration -> resale and NAV.
- **Safe practice:** the job preview shows fuel range, wear multiplier and expected outcome before the work order runs.

## Usability risks

- **Ordering too late for the season** - prevention: the delivery date is prominent at purchase and the season overlap is warned; recovery: the on-order card shows the countdown and cancel terms.
- **Pairing an over-tier implement** - prevention: the machine card lists the T2 ceiling and the picker groups by compatibility; recovery: the refusal names the needed tier with a Shop link.
- **Running a muddy or frosty field** - prevention: warnings with the wear multiplier precede the job; recovery: a rejected job rolls back without consuming fuel, hours or cash.
- **Trusting an auction estimate** - prevention: the auction card itemises commission, transport, relist and lien; recovery: net is shown before listing and NAV delta after.
- **The 7-day lead read as instant** - prevention: the delivery date sits beside the price on every option and the confirm repeats it; recovery: the on-order card counts down and cancel terms are shown.
- **A refuel field that accepts more than the tank** - prevention: litres are bounded to 250 L and clamp on blur with a message; recovery: the value resets to tank capacity.
- (new) **Discovering the tier certification after choosing the tractor** - prevention: the shop card shows the training gate; recovery: the refusal links to `manage_workforce` certification (`registry/machinery.ts:853-865`).

## Emotional experience and pacing

- **Before:** ambition - the step up from the utility tractor, tempered by already owning one.
- **During:** capable, busy work; the bigger machine should feel like more responsibility, not just more speed.
- **After:** the satisfaction of a season that finally fits.
- **Peak and ending:** the first completed large field plan is the peak; the auction or year-end NAV review is the ending. Remove the feeling that the upgrade solved everything by itself.

## Juice and feedback moments

- **Tractor delivered** (level 3): the machine rolls into Holdings and the on-order card closes; reduced motion: the card appears with its details; sound: opt-in engine idle.
- **Field plan completes** (level 2): the field outcome, fuel and hours post together; reduced motion: the same summary; sound: none.
- **Breakdown** (level 1): the out-of-service banner appears with readiness days and the contractor fallback; reduced motion: same; sound: none.

## Open questions

- Is the 7-day lead long enough to teach planning without blocking a first season - especially when the farm already owns the machine?
- Does the compare sheet make the 150-hp step feel earned, or obvious?
- How much service downtime is instructive before it is just annoying?

## Acceptance criteria

- [ ] A student can acquire the tractor and see when it arrives without reading JSON or a tool name.
- [ ] The upgrade comparison explains what the extra horsepower, tank and burn unlock.
- [ ] The 7-day lead is visible at purchase, on the confirm and in Holdings.
- [ ] Implement pairing enforces the power tier with a helpful message.
- [ ] Mud and frost warnings precede field work.
- [ ] Repair and sale previews show net cash and NAV.
- [ ] State persists across save and the year boundary.
- [ ] The acquisition options each show price, condition and delivery date, and the 7-day lead is repeated in Holdings.
- [ ] Refuel litres are bounded by the 250 L tank, unit-labelled and default to a full tank.
- [ ] The order confirm shows the season-overlap warning before the deposit is paid.
- [ ] The order and auction receipts stay in the dialog with NAV deltas.
- [ ] The order planner at 360 px has no overflow and no serious axe violations.
- [ ] The tier training gate is visible before the purchase form opens.

## Core dependencies (out of scope)

- Lead times, prices and used condition are catalog/server values (`equipment.json:32-56`).
- Wear, fuel, service and breakdown are engine mechanics.
- Auction settlement and lien rules are server-side (`machinery.ts:1819-1837,2106-2125`).
- The catalog speed governing only switch travel (not field work) is a core detail the UI can only label honestly.
