# Maintenance debt and capacity cascade - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/cross-system/09-maintenance-debt-and-capacity-cascade.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Equipment desk has a strong fleet, dossier, quote and auction-check surface, but there is no capacity panel naming a starved enterprise, no upkeep-debt card and no repair receipt that proves the residual wear.

## What the prompt asks for

- Fleet truth at a glance: condition, engine hours, distance, service due, calibration, fuel and breakdown risk per machine.
- Real capacity: a down machine removes a slot, and the panel shows which orders starve.
- Priced repair: shop and dealer quotes with parts, labour, downtime and condition gain.
- Repair is not renewal: residual wear and history remain, and the sale value reflects them.
- Bounded debt: deferred-upkeep accrual posts under its yearly cap and survives the boundary.
- Replacement as a decision on the engine's own values.
- Exactly once: a repeated repair or scheduler completion does not double-charge or double-heal.
- Surfaces: Equipment desk fleet list, machine care wizard, parts and shop card, work-order queue, capacity panel, Finance upkeep marker.
- Feedback: pre-commit quote, parts delay, downtime, expected gain and window check; never hide residual wear, a missed window, a debt accrual, a lien or a lost slot; duplicate and unavailable-number honesty.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Fleet truth per machine | partial | partial | no | `MachineView` carries condition, engine hours, service due, fuel, parts status (`protocol.ts:1018`); `machineDossier` reads them from records (`machine-dossier.ts:210`) |
| Capacity panel naming starved enterprise | no | no | no | `Observation.capacity` has machine/crew slots (`observe.ts:2294`) but `TurnContext` (`protocol.ts:1191`) never carries it |
| Shop versus dealer quote side by side | partial | partial | no | `repairQuote` merges linked quote records (`machine-dossier.ts:264`); `repairVendor` exists on the machine (`protocol.ts:1033`) but there is no comparison view |
| Residual wear after repair | partial | no | no | Condition gauge and history fields exist (`equipment-desk.tsx:728`); the quote never states the post-repair condition |
| Upkeep debt card with cap and carryover | no | no | no | The deferred accrual posts in the engine (`finance-upkeep.ts:61`); the only UI trace is an "Upkeep" value inside the automation plan (`equipment-desk.tsx:1354`) |
| Repair versus replace on engine values | partial | partial | no | `machinePlan` warns "repair may not be the best spend" (`machine-plan.ts:91`); no side-by-side numbers |
| Exactly-once repair | partial | partial | no | `REPAIR_ALREADY_PENDING` is explained after the failure (`language.ts:24`); no pre-emptive state |
| Work-order queue with blockers | partial | no | no | `resumePlan` lists orders per machine with a next step (`machine-dossier.ts:547`); `context.workOrders` is `unknown[]` |
| Parts delay and waiting jobs | partial | no | no | `leadTimeDays`, `availableDay`, `partsStatus`, `expressRequested` exist (`protocol.ts:1037`); no jobs-waiting list |
| Auction preview of dependent orders | yes | partial | no | `auctionImpact` lists dependent orders, fields and alternative machines (`equipment-desk.tsx:1280`) |
| Calibration state | partial | no | no | `calibrationBoard` maps `MachineCalibrationView` (`protocol.ts:1055`) into rows with days since (`machine-dossier.ts:730`) |

Legend: **yes** = a player-facing surface exists with the requirement's content; **partial** = some fields appear but not the decision or the honest framing; **no** = nothing reaches the player.

## Gaps

- Capacity is not projected. `Observation.capacity` (`observe.ts:2294`) publishes active, queued, paused, machine slots and crew slots, but nothing in `TurnContext` or `DeskViews` carries it, so no panel can say "the planter enterprise is starving because two machines are down".
- `capacityDays` (`machine-dossier.ts:850`) is a 14-day strip of booking due dates, not a capacity model; it shows when jobs are due, not which slots exist or who competes for them.
- There is no upkeep-debt card. Deferred-upkeep accrual, its crop-year cap (`finance-upkeep.ts:13`, `finance-upkeep.ts:23`) and its carryover marker never reach the UI; the single "Upkeep" line in the automation panel is unrelated operating cost.
- The repair quote does not state the post-repair condition or the residual wear. `machineDossier` reads condition before the repair, and `repairQuote` sums money and downtime, but no preview says "62% after repair; resale reflects it".
- Shop and dealer are not compared: the machine has `repairVendor` (`protocol.ts:1033`), yet the dossier shows one merged quote with no vendor, speed or price contrast.
- Parts delay is a machine field, not a queue: no list of waiting jobs, no back-order days, no "hire a contractor or switch the order" alternative.
- `desks.infrastructure` is `unknown` (`protocol.ts:934`); `infrastructure.assetWatch` (`observe.ts:2633`), `grounded`, `coldStartRiskPct`, `mudWorkHours` and `freezing` never reach the fleet card, even though `MachineView` has `laidUp` and `outOfService`.
- The machine care wizard (`machine-care-wizard.tsx:12`) previews `machinePlan` lines but not a quote, a window check or a duplicate-repair check; `REPAIR_ALREADY_PENDING` only appears after the attempt.
- The fleet list has no sort or filter by "service due", "grounded" or "parts waiting"; `shownMachines` follows record order.

## Proposed UX

- **Equipment desk header:** four chips - Fleet condition (median with worst machine named), Service due (count), Grounded (count), Capacity (crew and machine slots used, e.g. "3/4 machines · 2/2 crew"). Each chip filters the list.
- **Capacity panel (new, beside the fleet):** a small two-column board of enterprises (planting, harvest, hauling, spraying) with their needs and the slots they have; a starved enterprise is amber with the blocking machine or crew id and the order ids it holds. A down machine removes its slot visibly.
- **Machine card:** condition bar with the number, engine hours and hours to service, calibration chips with days since, fuel reserve, hazard band (cold start, freezing, mud) when projected, and the orders it gates.
- **Repair quote card:** two columns, Shop and Dealer, with parts, labour, downtime, expected condition after, net NAV effect and "window still makeable?" yes/no. A footer note: "This repair restores part of the wear; the history remains."
- **Parts card:** ordered parts, back-order days and the jobs waiting, each with "hire contractor" or "switch order" as alternatives.
- **Work-order queue:** each order with its blocker (machine, operator, parts, weather), its window countdown and the resume plan.
- **Upkeep debt card (Finance desk):** weeks accrued, posted amount, the yearly cap as a labelled meter, and a carryover marker; "pay down" and "accept the marker" are the two verbs.
- **Auction card:** condition, history, quote, lien state, net after fees, and the dependent orders already used by `auctionImpact`.
- **Primary flow:** notice an amber machine or a paused order -> open the machine -> read condition, hours and the blocking order -> choose service, calibration, shop or dealer -> read the quote and the post-repair condition -> confirm -> the receipt settles and the order chip flips or stays paused with the reason.
- **Empty state:** "No machines yet. Buy a tractor and an implement from the Shop to start a fleet."

## Data and server needs

- Add `capacity` to `TurnContext` (`protocol.ts:1191`) from `Observation.capacity` (`observe.ts:2294`) with slots and the enterprise each slot serves.
- Type `desks.infrastructure` (`protocol.ts:934`) with `assetWatch`, `grounded`, `laidUp`, `coldStartRiskPct`, `freezing`, `mudWorkHours` and enabling tools; keep `MachineView` as the fleet truth.
- Add an `upkeepDebt` block to the finance projection: accrued cents, cap cents, weeks accrued, carryover flag and settle action, reading `finance-upkeep.ts`.
- Add `postRepairCondition`, `residualWearPct`, `shopQuote` and `dealerQuote` with days and cents to the machine detail rather than the merged quote.
- Add `waitingOrderIds` and `backOrderDays` per part, and `windowMakeable` per repair quote.
- Type `workOrders` rows (`protocol.ts:1201`) with status, blocker, window, machine id, operator id and resume conditions.
- Add `repairPending` and `jobKey` so the UI can disable a repeat repair before the attempt.
- Keep `redactSeeds` (`observation.ts:69`); condition, quotes and capacities must survive redaction.

## Accessibility

- Keyboard path: Office -> Equipment -> machine (stable order) -> action -> confirm; the fleet keeps its order across filters and focus returns to the machine row.
- Hazard, grounded and overdue states are icon plus text plus number, never colour alone.
- Units: engine hours, kilometres, litres, percent and dollars, with tabular figures on every bar.
- Reduced motion: the condition bar updates as a number with no shaking on a breakdown; the order chip changes in place.
- Plain words for calibration, residual, collateral and upkeep with first-use glossary tooltips (`glossary.ts:373`).

## Player mental model and learnability

- **Prerequisites:** machines have capacity, need fuel and service, and can break down.
- **Likely misconception:** "A machine works until it breaks, and a repair makes it new." The quote must state the post-repair condition so the player sees the budget model.
- **First success:** repairing a grounded tractor and watching its paused order return to queued.
- **Teaching order:** fuel -> service -> calibration -> breakdown -> shop versus dealer -> parts delay -> shared capacity -> replacement -> upkeep debt.
- **Safe practice:** practice mode with one machine, a full tank and a repair quote before any auction.

## Usability risks

- **A capacity is believed that the machine cannot do** - prevention: the governing constraint is named on the order card; recovery: the refusal names the limit and the slot count.
- **A repair quote is trusted but the posting differs** - prevention: the quote is shown before and reconciled after; recovery: the receipt is in the journal with the job id.
- **A machine is sold while an order needs it** - prevention: the auction preview lists dependent orders and alternative machines; recovery: cancel the sale before confirm.
- **Trust risk: the repair looks like a full restore** - prevention: the post-repair condition is stated in the quote and on the card; recovery: the machine history shows the wear.

## Emotional experience and pacing

- **Before:** ownership with a touch of worry as a machine card turns amber.
- **During:** focused triage - which breakdown matters most, which repair pays.
- **After:** relief when the order resumes; resolve when a window is lost.
- **Peak and ending:** the peak is the paused order resuming after a repair; the ending is the season's maintenance total and the residual fleet value. Remove the feeling of being nickel-and-dimed by hidden wear.

## Juice and feedback moments

- **Repair completes** (level 2): the condition bar settles on the new value and the paused order chip flips to queued; reduced motion: final values only; sound: one warm mechanical click, opt-in.
- **Breakdown** (level 2): the machine row shows the down badge and the blocked order; reduced motion: static badge; sound: one low note, opt-in.
- **Order resumes** (level 2): the queue row moves from paused to queued with its new start; reduced motion: instant row change; sound: a short engine catch, opt-in.
- **Auction settlement** (level 3, milestone): the ticket counts to the net and the depreciation line dims; reduced motion: final ticket; sound: a quiet gavel, opt-in.

## Open questions

- How much fleet detail is fun before it becomes spreadsheet management - is the capacity board better as four chips or a timeline?
- Should the player be able to lease instead of buy at the start?
- Is the repair-or-replace lesson clearer on the machine card or at the auction?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Every machine shows condition, hours, service state, calibration and fuel.
- [ ] A breakdown pauses the affected order and gates both units with no phantom slot.
- [ ] Repair is once-only, reconciled to its quote, and shows its residual condition loss.
- [ ] Deferred-upkeep debt respects its cap and carries across the year boundary.
- [ ] Repair, resale and collateral read the same condition and history.
- [ ] The capacity panel names which enterprise is starved by a missing slot.

## Core dependencies (out of scope)

- Wear, breakdown hazard, service intervals and cold-exposure loss are engine models.
- Parts delays, repair downtime and quotes are engine and catalog truth.
- Crew, machine and truck capacity are scheduler truth; the panel displays them.
- Resale, auction, collateral and lien rules are engine systems; settlement and NAV are engine postings.
- Deferred-upkeep accrual rates, caps and carryover rules are engine finance rules; the card shows them.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-01-consequence-chains.md`.
- **Delivered since the report** (wave run, per the area plan): work-window strip with wrap-around, alert ranking/dedupe/critical floor, HUD deadline pin, herd care-due card.
- **Still open:**
  - Capacity is not projected. `Observation.capacity` (`observe.ts:2294`) publishes active, queued, paused, machine slots and crew slots, but nothing in `TurnContext` or `DeskViews` carries it, so no panel can say "the planter enterprise is starving because two machines are down".
  - `capacityDays` (`machine-dossier.ts:850`) is a 14-day strip of booking due dates, not a capacity model; it shows when jobs are due, not which slots exist or who competes for them.
  - There is no upkeep-debt card. Deferred-upkeep accrual, its crop-year cap (`finance-upkeep.ts:13`, `finance-upkeep.ts:23`) and its carryover marker never reach the UI; the single "Upkeep" line in the automation panel is unrelated operating cost.
  - The repair quote does not state the post-repair condition or the residual wear. `machineDossier` reads condition before the repair, and `repairQuote` sums money and downtime, but no preview says "62% after repair; resale reflects it".
  - Shop and dealer are not compared: the machine has `repairVendor` (`protocol.ts:1033`), yet the dossier shows one merged quote with no vendor, speed or price contrast.
  - Parts delay is a machine field, not a queue: no list of waiting jobs, no back-order days, no "hire a contractor or switch the order" alternative.
  - `desks.infrastructure` is `unknown` (`protocol.ts:934`); `infrastructure.assetWatch` (`observe.ts:2633`), `grounded`, `coldStartRiskPct`, `mudWorkHours` and `freezing` never reach the fleet card, even though `MachineView` has `laidUp` and `outOfService`.
  - The machine care wizard (`machine-care-wizard.tsx:12`) previews `machinePlan` lines but not a quote, a window check or a duplicate-repair check; `REPAIR_ALREADY_PENDING` only appears after the attempt.
  - The fleet list has no sort or filter by "service due", "grounded" or "parts waiting"; `shownMachines` follows record order.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
