# Equipment dealer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/contractors-22-equipment-dealer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Equipment desk already reads condition, delivery windows, repair quotes, shop comparison and auction dependents, but there is no dealer advice card, quote builder, new-versus-used comparison, financing calculator or work-window-aware order tracker.

## What the prompt asks for

- Dealer advice with accuracy band, bias, seller-conflict badge, owner-hours cost and a route to a second opinion.
- A quote builder for a new or used machine with factory options, calibration kit, delivery estimate, auction/relist terms and a live total.
- A new-versus-used comparison across price, delivery, condition, engine hours, warranty and expected repair cost.
- A financing calculator: down payment, rate, term, payment schedule, remaining balance and total interest before ordering.
- Order placement with a cash/loan settlement preview, then an order tracker with delivery date and work-window overlap.
- Cancel/relist terms and refund preview, plus an auction tab with expected range, fees and net proceeds.
- A repair bay with machine health, faults, repair quote, downtime and a repair-versus-replace hint.
- Ledger and NAV visibility for every purchase, with the equipment loan shown as a liability.
- Empty states and failure recovery: no cash, late delivery, wrong machine, repeat fault, duplicate order, cancellation.
- Progression unlocks: dealer after a breakdown or missing machine, used after the first new purchase, financing at credit standing, options with the precision-ag lesson, auction after the first sale.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Dealer advice with accuracy, bias, conflict badge, owner-hours | partial | partial | no | Advice reads show source, value ± band, expiry and a conflict line (`info-desk.tsx:646-689`); the market signal adds accuracy/bias/stale (`market-depth.tsx:494-530`); `get_advice` is one generic action (`action-catalog.ts:597-602`); no second-opinion control |
| Machine fleet with condition and downtime | no | yes | no | Equipment desk fleet list, average condition and out-of-service count (`equipment-desk.tsx:643-695`) |
| Delivery window and lead time | no | partial | no | `DateWindow` per selected machine (`equipment-desk.tsx:901-931`) fed by `orderedDay`/`leadTimeDays` (`equipment-desk.tsx:479-505`) |
| Repair quote and resume plan | no | partial | no | Repair & resume section (`equipment-desk.tsx:1041-1069`); warnings only as prose (`machine-plan.ts:79-101`) |
| Shop compare for repair quotes | no | yes | no | Vendor / total / days table (`equipment-desk.tsx:1193-1261`) |
| Auction check | no | partial | no | Dependent orders and fields, no range or fees (`equipment-desk.tsx:1281-1322`) |
| Buy machine (new/used, options, financing) | partial | yes | partial | Shop equipment tab is one button (`shop-dialog.tsx:124-133`); `buy_machine` carries used, options, lead time and financing (`machinery.ts:848-960`); quote computed (`quote.ts:56-118`); rendered as a generic schema form (`action-dialog.tsx`) |
| Quote builder with live total | no | no | no | No quote entity in `protocol.ts`; `equipmentDealerQuote` only feeds tool data (`quote.ts:92-117`) |
| New versus used comparison | no | no | no | `used` is a single form boolean in `buy_machine` (`machinery.ts:875-876`) |
| Financing calculator with total interest | no | partial | no | `financing.rateBps`/`termDays` computed but never shown (`quote.ts:107-116`); only debt in HUD (`farm-summary.tsx:80-82`) |
| Work-window overlap warning | no | no | no | Booking board lists due days (`equipment-desk.tsx:1146-1190`); no work-window overlay |
| Ledger/NAV for purchases and loan liability | partial | partial | partial | Cash/debt line in HUD (`farm-summary.tsx:80-82`); journal entries; no purchase-specific NAV breakdown |
| Empty states | partial | partial | no | "No work orders bound to this machine" (`equipment-desk.tsx:1149-1153`); no empty-fleet teaching state |
| Guided teaching for the purchase decision | no | partial | no | `machinePlan` next step is one line (`machine-plan.ts:103-110`); `hints.ts` has no dealer or machinery entry |

Legend: `yes` = the surface exists and is usable; `partial` = some evidence or only a generic form; `no` = not represented in that surface.

## Gaps

- The Shop's Equipment tab promises "Dealer inventory, financing, and delivery" but only opens the generic buy form (`shop-dialog.tsx:124-133`).
- The dealer's advice is never framed as a dealer: the Info desk shows a monospace `sourceId` and an error band, not accuracy, lag, owner-hours or a second-opinion link (`info-desk.tsx:653-685`).
- `buy_machine` publishes new/used prices, repair quote, relist fee and financing terms (`quote.ts:92-117`), but the dashboard only shows whatever `PreviewResult.details` happens to carry (`action-dialog.tsx:249-336`).
- Delivery is a per-machine date window with no reference to the work orders it must serve (`equipment-desk.tsx:901-931` versus `1146-1190`).
- Used machines are a checkbox, not a trade-off the student can see (`machinery.ts:875-876`).
- The auction check names dependents but not the expected sale range, fee or net proceeds (`equipment-desk.tsx:1281-1322`).
- Repair and replace are never compared, even though repair quote, resale value and full-condition value are all available (`machine-dossier.ts`).
- A late-delivery refusal (`LEAD_TIME_EXCEEDS_HORIZON`, `machinery.ts:1002-1013`) arrives only after submit, not at the quote step.
- No empty state teaches where the dealer comes from when the fleet is empty.

## Proposed UX

- Keep one dealer surface: add a "Dealer counter" card inside the Equipment desk that appears when a machine is selected or a purchase action opens, so no new always-open panel is added.
- Advice card: source named "Equipment dealer", accuracy in words ("usually right, sometimes optimistic"), bias as "leans toward what it sells", `0.25 owner-hours`, and a conflict badge with icon + text. A "Ask the crop consultant too" button pre-fills the same topic through `get_advice`.
- Quote builder as the first step of the buy dialog, not a separate screen: machine, new/used, factory options, calibration kit, delivery, relist terms and loan as removable lines with a live subtotal marked `estimate`.
- New versus used as a two-column compare inside the quote: delivery date, condition %, engine hours, expected repair, warranty and price, with the cheaper option badged but not auto-selected.
- Financing drawer: exact down-payment input, term select, per-season payment, total interest and a remaining-balance table; the rate is named as the dealer financing rate for the current credit rating.
- Confirm step: a preview ticket with cash after purchase, loan liability, delivery window against the earliest bound work-order window, cancellation fee, and an explicit confirm.
- Order tracker: a timeline from order day to available day, with each bound work order and its window; an amber row when delivery is late, offering "hire a contractor" and "cancel".
- Repair bay: repair quote beside resale value and a replace hint ("this repair is 40% of resale").
- Auction tab: expected range, fee, net and dependent orders before listing.
- Empty states: "No machines yet - the dealer appears after your first breakdown or an order that needs a machine you lack."

## Data and server needs

- `EquipmentDeskView` already carries `forageLots` and `dryer` (`protocol.ts:1017-1021`); add the dealer quote (`equipmentDealerQuote`, `quote.ts:56-118`) and order rows (`orderedDay`, `leadTimeDays`, `availableDay`, already machine fields read at `machine-dossier.ts:1252-1268`).
- `AdviceRead` (`info-advice.ts:614-626`) already carries `sourceId`, `value`, `errorBand`, `expiresAt` and `recommendation`; add `lagDays`, `ownerHours`, `costCents`, `accuracy`, `bias` and the waived fee from `advisedVisitCostCents` (`info-advice.ts:445-450`).
- Work-window overlap needs each bound work order's due window; `context.workOrders` is already on the wire (`protocol.ts:1201`) and `workWindowForDay` exists (`work-windows.ts:94`).
- No new settlement route: `buy_machine`, `repair_machine`, `sell_machine` and `list_machine_auction` already exist (`machinery.ts:848`, `1477`, `1689`).
- Redaction: never expose the advice noise draw or hidden machine condition truth, only the published band (`info-network.ts:406-484`).

## Accessibility

- Full keyboard path: fleet list -> quote lines -> financing fields -> confirm, with focus trapped in the dialog and restored to the originating button.
- Quote and financing tables with captions, right-aligned tabular figures and a table alternative for the payment chart.
- Conflict and accuracy badges always icon + text; the late-delivery warning says "may miss the window" in words, not only amber.
- Money is grouped and unit-bearing, percentages labeled, and delivery as "Day 34 (in 12 days)".
- Reduced motion: totals settle instantly and the delivery timeline stays static.

## Player mental model and learnability

- **Prerequisites:** the student knows a work order needs a machine and that machines cost cash.
- **Likely misconception:** the dealer's advice is neutral. The card must say the dealer is paid when the student buys.
- **First success:** request a quote, flip new versus used, and see the delivery day against the work-order window before buying.
- **Teaching order:** advice and conflict, quote lines, new versus used, financing, delivery, then repair and auction.
- **Safe practice:** the quote builder is a preview that orders nothing until confirm, so students can rebuild it freely.

## Usability risks

- **Trusting the dealer's pick as neutral** - prevention: conflict badge and accuracy band on the advice card; recovery: "Get a second opinion" opens another advisor with the same topic.
- **Buying a machine that arrives after the window** - prevention: the confirm step overlays delivery on the earliest bound work-order window; recovery: contractor alternative and cancel with terms shown.
- **Reading the payment as the price** - prevention: the financing drawer always shows total interest and total of payments beside the price; recovery: the quote total line includes the loan and can be recalculated.
- **Surprise relist or auction fee** - prevention: the fee sits in the quote and the manage dialog; recovery: net proceeds are previewed before listing.

## Emotional experience and pacing

- **Before:** a concrete need - a machine is down or a window is approaching.
- **During:** deliberate comparison, with a friendly sales pitch and an honest badge in tension.
- **After:** justified confidence when the machine arrives in time, or a legible lesson when it does not.
- **Peak and ending:** the new-versus-used choice resolving is the peak; the delivered machine appearing on the booking board is the ending. Remove the feeling that the dealer is either a villain or a friend.

## Juice and feedback moments

- **Quote total updates** (level 1): lines add and remove while the total settles; reduced motion: instant total; sound: none.
- **Loan terms settle** (level 1): payment and total interest move to final values; reduced motion: final values only; sound: none.
- **Order delivered** (level 3, Guided milestone only): the machine lands in the fleet and binds to a work order; reduced motion: final list entry; sound: opt-in engine start.
- **Work-window warning** (level 2): the tracker row turns amber with the contractor alternative; reduced motion: static flag; sound: none.

## Open questions

- Do students trust a "sells what it recommends" badge, or read it as flavour text?
- Is the used-machine trade-off (here now, unknown condition) clearer than the new-machine lead time for a first purchase?
- Should financing be the default when cash is short, or always an explicit choice?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] A student can request advice, build a quote, compare new versus used and see delivery time before buying.
- [ ] The seller conflict is visible on every advice card, with a path to a second opinion.
- [ ] The loan preview shows payment, term and total interest before commitment.
- [ ] A delivery that misses the work window is warned about, with an alternative.
- [ ] Auction, relist and repair fees are shown before they are charged.
- [ ] Every purchase appears in the ledger and NAV, with the loan as a liability.
- [ ] A cancelled or duplicate order never mints money.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal or inbox and inspectable.

## Core dependencies (out of scope)

- The machine catalog, tier lead times, used-machine condition/hours and repair cost model.
- The advice accuracy/bias draw and the conflict representation (`info-network.ts:54-135`).
- The equipment-loan pricing and settlement engine (`dealer_financing`, `credit.ts`).
- Auction/relist fee rules and the scheduler's work-order binding.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-10-people-and-contractors.md`):
  - consult reply card
- **Still open** (this report's own Gaps):
  - The Shop's Equipment tab promises "Dealer inventory, financing, and delivery" but only opens the generic buy form (`shop-dialog.tsx:124-133`). - still open
  - The dealer's advice is never framed as a dealer: the Info desk shows a monospace `sourceId` and an error band, not accuracy, lag, owner-hours or a second-opinion link (`info-desk.tsx:653-685`). - still open
  - `buy_machine` publishes new/used prices, repair quote, relist fee and financing terms (`quote.ts:92-117`), but the dashboard only shows whatever `PreviewResult.details` happens to carry (`action-dialog.tsx:249-336`). - still open
  - Delivery is a per-machine date window with no reference to the work orders it must serve (`equipment-desk.tsx:901-931` versus `1146-1190`). - still open
  - Used machines are a checkbox, not a trade-off the student can see (`machinery.ts:875-876`). - still open
  - The auction check names dependents but not the expected sale range, fee or net proceeds (`equipment-desk.tsx:1281-1322`). - still open
  - Repair and replace are never compared, even though repair quote, resale value and full-condition value are all available (`machine-dossier.ts`). - still open
  - A late-delivery refusal (`LEAD_TIME_EXCEEDS_HORIZON`, `machinery.ts:1002-1013`) arrives only after submit, not at the quote step. - still open
  - No empty state teaches where the dealer comes from when the fleet is empty. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
