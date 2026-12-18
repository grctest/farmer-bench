# Maintenance debt and capacity cascade - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/cross-system/09-maintenance-debt-and-capacity-cascade.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Equipment desk already has a fleet list with condition gauges and down/laid-up/repair badges, a machine dossier with hours, service markers, fuel, resale and a calibration board, aggregated repair quotes, a shop-compare table, a parts table, a booking calendar, a strong auction dependency check, a guided machine-care wizard and a fuel panel. But the fleet row still hides hours, service, fuel and gated orders; the capacity board still counts slots without naming the starved enterprise; the shop compare is vendor/total/days only; there is no hazard band; and the engine's new repair settlement data (once-key, net NAV effect, value gain) and its upkeep projection are not surfaced at all.

## Since the last report

The previous Playwright pass (2026-12-16) is not re-run this time: the user's compute constraint allows static reading only. Each prior finding is classified from the current source; live-only checks are marked.

- **Partly fixed - fleet truth at a glance.** `MachineView` now carries condition, engine hours, last-service hours, service due, resale and full-condition value, fuel tank and percent, parts status, workshop job id, calibration entries, power and width (`protocol.ts:3449-3504`, `:3506-3512`). The fleet row still shows only condition plus Down/Laid up/Repair badges (`equipment-desk.tsx:247-290`), and hours, service and resale appear only in the dossier (`:725-780`).
- **Remains - no breakdown hazard band.** Neither `MachineView` (`protocol.ts:3449-3504`) nor the fleet row (`equipment-desk.tsx:247-290`) publishes a wear hazard band; the only weather warnings are for linked fields (`equipment-desk.tsx:1543-1566`).
- **Remains - capacity is real but not attributed.** `CapacityView` is five counts (`protocol.ts:4348-4355`); the board draws them (`work-orders-desk.tsx:152-219`); fairness chips read queued orders per enterprise (`:235-250`, `:356-385`), not the enterprise starved by a missing machine, crew or truck slot.
- **Partly fixed - repair is priced.** The engine now prices one repair authority and returns the charged quote, the audit quote, parts, labour, downtime, value gain and net NAV effect (`src/farmbench/tools/registry/machinery-repair.ts:311-317`, `:460-490`). The desk shows parts, labour, total and downtime (`equipment-desk.tsx:755-780`) but not the NAV effect or the condition after.
- **Partly fixed - repair is not renewal.** Post-repair condition is posted by the engine (`machinery-repair.ts:370`, `:478-484`) and the wizard warns when condition is already high (`machine-plan.ts:92-98`), but no card shows the residual that will still price at resale.
- **Remains - debt is bounded.** No upkeep card exists. `defer_upkeep`/`complete_upkeep` have no guided surface, and the only "Upkeep" text on the Equipment desk is a generic plan field (`equipment-desk.tsx:2199-2232`). The engine caps deferred accrual at 53 weeks a year (`src/farmbench/engine/finance-upkeep.ts:28`, `:60-72`).
- **Newly found - the upkeep projection exists but is not rendered.** The wire contract has `infrastructure.upkeep?: UpkeepDeskView` with item count, due, deferred, a debt proxy and an enabling tool (`protocol.ts:2345-2357`), projected from the engine at `observation.ts:2546`, `:2591`, `:3619-3627`. No player component reads it (grep over `src/_astro/src` finds only the generic plan value).
- **Partly fixed - replacement is a decision.** The auction check now names dependent orders, dependent fields and other machines with the same capability (`machine-dossier.ts:679-748`, `equipment-desk.tsx:1990-2032`). It still shows no machine quote, lien state or net after fees, and no repair-versus-replace comparison.
- **Partly fixed - exactly once.** The engine derives a settlement once-key from machine, workshop job id, condition and applied gain, and returns `ALREADY_SETTLED` on a replay (`machinery-repair.ts:322-335`); the client has a plain-language line for that code (`language.ts:419`). The UI never shows the key, and `workshopJobId` on `MachineView` (`protocol.ts:3484`) is not rendered.
- **Remains - compare quotes honestly.** The shop table is still vendor, total and days (`equipment-desk.tsx:1902-1975`); no condition before/after, residual resale, net NAV effect or downtime difference between shop and dealer.
- **Remains - order a part within the job.** The parts table lists linked records (`machine-dossier.ts:313-340`, rendered `equipment-desk.tsx:1785-1830`) with no part picker, quantity bound or back-order days. `partsStatus` and the delivery rolling window exist on the view (`protocol.ts:3483`, `machine-dossier.ts:1009-1014`) but are not connected.
- **Partly fixed - paused order names its blocker.** The work-order row now shows the paused reason, an unqualified operator, no daylight and machine service due (`work-orders-desk.tsx:137-146`); the paused rail adds a machine hold countdown (`:443-448`). Neither links to the machine or offers a repair verb.
- **Remains - guided machine care is shallow.** The wizard previews machine id, name, condition, out-of-service state, repair time and warnings (`machine-plan.ts:43-113`, `machine-care-wizard.tsx:57-101`) but no parts, labour, downtime, condition after or residual.
- **Remains - no repair receipt reconciliation.** The generic receipt stage (`action-dialog.tsx:1043`) does not freeze the quote or report whether the order resumed.
- **Remains - the axe finding on the fleet list and quote card.** Not re-run this pass. The previous pass reported colour-contrast violations; the fleet row still depends on small muted badges and a gauge tone (`equipment-desk.tsx:247-290`), so the risk is unchanged.

## What the prompt asks for

- Fleet truth at a glance: condition, engine hours, distance, service due, calibration, fuel and breakdown risk per machine.
- Capacity is real: a down machine removes a real slot, and the panel shows which orders starve because of it.
- Repair is priced: shop and dealer quotes show parts, labour, downtime and the condition gain.
- Repair is not renewal: residual wear and history remain after the repair, and the sale value reflects them.
- Debt is bounded: deferred-upkeep accrual posts under its yearly cap and survives the boundary.
- Replacement is a decision: repair versus replace uses the engine's own values, not a caller's claim.
- Exactly once: a repeated repair or scheduler completion does not double-charge or double-heal.
- Screens: fleet list, machine card, repair quote card, parts card, work-order queue, capacity panel, auction card, upkeep debt card, teaching empty state.
- Feedback: pre-commit quote, parts delay, downtime, expected gain and window check; post-commit receipt with the new condition (not full), the order state and the journal line; never hide residual wear, a missed window, a debt accrual or a lien.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Fleet truth at a glance | partial | partial | no | row condition + down/laid-up/repair (`equipment-desk.tsx:247-290`); dossier hours, service, fuel, resale (`:725-780`); calibration array (`protocol.ts:3503-3512`); no hazard band |
| Capacity is real and attributed | partial | partial | no | counts only (`protocol.ts:4348-4355`, `work-orders-desk.tsx:152-219`); fairness per enterprise from queued orders (`:235-250`, `:356-385`); no starved enterprise per missing slot |
| Repair is priced | partial | partial | no | UI parts/labour/total/downtime (`equipment-desk.tsx:755-780`); engine value gain and net NAV (`machinery-repair.ts:460-490`); no condition after in the UI |
| Repair is not renewal | partial | partial | no | high-condition warning (`machine-plan.ts:92-98`); engine posts repaired condition (`machinery-repair.ts:370`); no residual-at-resale line |
| Debt is bounded | no | no | no | `UpkeepDeskView` exists (`protocol.ts:2345-2357`) but is unrendered; no cap or posting list; engine cap (`finance-upkeep.ts:28`, `:60-72`) |
| Replacement is a decision | partial | partial | no | auction dependents (`machine-dossier.ts:679-748`, `equipment-desk.tsx:1990-2032`); no quote/lien/net or repair-vs-replace |
| Exactly once | partial | partial | no | engine once-key and `ALREADY_SETTLED` (`machinery-repair.ts:322-335`); code line (`language.ts:419`); no UI duplicate message |
| Compare quotes honestly | partial | partial | no | vendor/total/days table (`equipment-desk.tsx:1902-1975`); no condition after, residual, NAV or downtime difference |
| Order a part within the job | partial | partial | no | parts table of linked records (`machine-dossier.ts:313-340`, `equipment-desk.tsx:1785-1830`); no picker or back-order days |
| Paused order names its blocker | partial | partial | no | reason/operator/daylight/service (`work-orders-desk.tsx:137-146`); machine hold (`:443-448`); no machine link or repair verb |
| Guided machine care | yes | - | - | wizard with estimate preview (`machine-care-wizard.tsx:57-101`, `machine-plan.ts:43-113`) |

Legend: **yes** = a player-facing surface exists with the requirement's content; **partial** = some fields appear but not the decision or the honest framing; **no** = nothing reaches the player.

## Gaps

- The fleet row hides engine hours, service state, fuel, calibration and the orders a machine gates; they sit one selection away (`equipment-desk.tsx:247-290` vs `:725-780`).
- The machine-care preview shows condition and generic warnings but not the parts, labour, downtime, condition after or residual (`machine-plan.ts:43-113`).
- The shop-compare table has no condition before/after, residual resale price, net NAV effect or downtime difference (`equipment-desk.tsx:1902-1975`).
- The engine's repair payload already carries `netNavCents`, `valueGainCents`, `chargedQuoteCents` and a settlement key (`machinery-repair.ts:322-335`, `:460-490`), but no protocol field or UI line exposes them.
- The repair form asks the player to type `conditionGain` (1-100 points, default 20) and a vendor (`action-fields.ts:857-874`) instead of choosing between priced quotes.
- The parts table has no order state, back-order days or waiting orders (`machine-dossier.ts:313-340`); delivery state exists elsewhere (`equipment-desk.tsx:699-711`).
- The capacity board never names which enterprise is starving (`work-orders-desk.tsx:152-219`).
- The paused rail shows a machine hold but not the machine id or a repair action (`work-orders-desk.tsx:443-448`).
- The upkeep backlog projection is served and unrendered (`protocol.ts:2345-2357`, `observation.ts:3619-3627`); no yearly cap, carryover or weekly posting list appears.
- No hazard band and no breakdown-risk number on any machine surface (`protocol.ts:3449-3504`).
- The auction check omits the quote, lien state and net after fees, and the dealer catalog is a separate browser (`equipment-desk.tsx:1990-2032`, `:3362-3389`).
- No quote-versus-posted reconciliation and no resumed/stayed-paused state on a repair receipt.

## Proposed UX

- **Equipment desk header:** fleet chips by severity - "3 need service", "1 down", "2 orders gated" - instead of the flat counts (`equipment-desk.tsx:806-830`), with one "work blocked by machines" chip that opens the capacity panel.
- **Fleet table:** one row per machine with condition, engine hours, service due, fuel, calibration, hazard band and the orders it gates. Rows sort by "what blocks work" first; selecting a row opens the drawer.
- **Machine drawer with tabs:** Care (condition, service, calibration, fuel), Quotes (shop vs dealer), Parts, Bookings, Sale. One tab visible; the others show a count.
- **Repair dialog:** shop and dealer side by side with condition before, parts, labour, downtime, condition after (labelled estimate), the residual that will still price at resale, the net NAV effect and a window check ("will the order still make its window?"). The quote freezes when the dialog opens, and the condition gain is a quote choice, not a typed field.
- **Repair receipt:** the posted lines against the frozen quote, the settled condition (not full), whether the order resumed or stayed paused, and "Do another machine"; it stays until dismissed. A replayed job reads "already settled; nothing posted".
- **Parts card:** a part picker limited to the open job, a quantity bounded to what the job needs, the back-order days and the orders that will wait, all before confirm.
- **Capacity panel:** crew, machine and truck slots; each unavailable slot names the machine and the enterprise it starves, with a "repair it" link. The fairness chips move here so capacity and fairness are read together.
- **Upkeep debt card:** render the existing `UpkeepDeskView` (`protocol.ts:2345-2357`) with item, due and deferred counts, the debt proxy, the yearly cap and its carryover marker, plus the weekly posting list; a pay-down action if the engine offers one.
- **Auction preview:** condition, history, quote, lien state, fees, net, the dependent orders and the other machines that share the capability; "cancel the sale" stays available until confirm.
- **Primary flow:** Equipment desk -> a machine with a red hazard band -> the drawer opens on Care -> see the service due and the gated orders -> open Quotes -> compare shop and dealer with condition after and residual -> choose -> the frozen quote previews -> confirm -> the receipt shows the settled condition and the order resumed -> the capacity panel updates its slot.
- **Empty state:** "No machines yet. Buy a tractor and an implement from the Shop to start a fleet."

## Data and server needs

- Extend the machine view with a hazard band, service interval, next service hours, condition-at-resale basis and the list of work orders it gates (`protocol.ts:3449-3504` already has hours, service due, fuel and calibration).
- Add frozen quote ids and per-quote lines (shop or dealer, parts, labour, downtime, expected condition gain, condition after, net NAV) so the receipt can reconcile; the engine payload already has these values (`machinery-repair.ts:460-490`).
- Expose the repair settlement key and its state so a repeated completion is shown as a no-op (`machinery-repair.ts:322-335`).
- Add parts order rows (part id, quantity ordered, back-order days, jobs waiting) to the equipment slice.
- Render the existing upkeep view and extend it with accrual, yearly cap, carryover and the posting list (`protocol.ts:2345-2357`; engine `finance-upkeep.ts:60-114`).
- Name the starved enterprise per capacity slot, or expose the slot-to-order mapping that would let the UI derive it (`protocol.ts:4348-4355`).
- Replace the caller-typed `conditionGain` with a quote picker (`action-fields.ts:857-874`).
- Keep `redactSeeds` (`observation.ts:269`): machine holds and quote amounts must survive redaction.

## Accessibility

- Keyboard path: Equipment desk -> fleet row -> drawer tab -> action -> confirm; the fleet keeps a stable order.
- Hazard, grounded and overdue states are icon plus text plus a number, never colour alone.
- Units are engine hours, kilometres, litres, percent and dollars, with tabular figures.
- Reduced motion: the condition bar updates as a number, with no shaking on a breakdown.
- Plain words for calibration, residual, collateral and upkeep with first-use tooltips (`glossary.ts:553-560` has engine hours; the others need adding or checking).
- At 360 px the fleet list becomes one machine card per row and the quote comparison stacks shop above dealer; no horizontal scroll.
- Service, calibrate and repair are at least 44 px, and axe reports no serious or critical violations with the repair quote and auction preview open.

## Player mental model and learnability

- **Prerequisites:** machines have capacity, need fuel and service, and can break down.
- **Likely misconception:** "A machine works until it breaks, and a repair makes it new." The correction: wear, hours and calibration are a slow budget, and a repair restores only part of the value.
- **First success:** repairing a grounded tractor and watching its paused order go back to queued.
- **Teaching order:** fuel -> service -> calibration -> breakdown -> shop versus dealer -> parts delay -> shared capacity -> replacement -> upkeep debt.
- **Safe practice:** practice mode with one machine, a full tank and a repair quote before any auction.

## Usability risks

- **A capacity is believed that the machine cannot do** - prevention: the governing constraint is shown on the order card; recovery: the refusal names the limit and the machine.
- **A repair quote is trusted but the posting differs** - prevention: the quote is frozen before and reconciled after; recovery: the receipt is in the journal with the delta.
- **A machine is sold while an order needs it** - prevention: the auction preview lists the dependent orders and the other capable machines; recovery: cancel the sale before confirm.
- **Trust risk: the repair looks like a full restore** - prevention: the condition after and the residual resale line are in the quote; recovery: the history shows the wear.
- **A paused order looks like an idle one** - prevention: the queue row names its blocker and links to it; recovery: the machine card lists the orders it gates.
- **The yearly upkeep cap is read as the total debt** - prevention: the upkeep card shows accrued, posted, the cap and what carries together; recovery: the finance desk lists each weekly posting.
- **The player types a bigger condition gain than the repair can deliver** - prevention: the gain comes from a priced quote; recovery: the receipt shows the applied gain.

## Emotional experience and pacing

- **Before:** ownership with a touch of worry about the fleet.
- **During:** focused triage - which breakdown matters most, which repair pays.
- **After:** relief when the order resumes; resolve when a window is lost.
- **Peak and ending:** the peak is the paused order resuming after a repair; the ending is the season's maintenance total and the residual fleet value. Remove the feeling of being nickel-and-dimed by hidden wear.

## Juice and feedback moments

- **Repair completes** (level 2): the condition bar settles on the new value and the paused order chip flips to queued; reduced motion: final values only; sound: one warm mechanical click, opt-in.
- **Breakdown** (level 2): the machine tile shows the down badge and the blocked order; reduced motion: static badge; sound: one low note, opt-in.
- **Order resumes** (level 2): the queue row moves from paused to queued with its new start; reduced motion: instant row change; sound: a short engine catch, opt-in.
- **Auction settlement** (level 3): the ticket counts to the net and the depreciation line dims; reduced motion: final ticket; sound: a quiet gavel, opt-in.

## Open questions

- How much fleet detail is fun before it becomes spreadsheet management?
- Should the player be able to lease instead of buy at the start, and does the lease line belong on the same card as the repair?
- Is the repair-or-replace lesson clearer on the machine card or at the auction?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Every machine shows condition, hours, service state, calibration and fuel.
- [ ] A breakdown pauses the affected order and gates both units with no phantom slot.
- [ ] Repair is once-only and shows its residual condition loss.
- [ ] Deferred-upkeep debt respects its cap and carries across the year boundary.
- [ ] Repair, resale and collateral all read the same condition and history.
- [ ] The capacity panel names which enterprise is starved by a missing slot.
- [ ] Machine and part fields are pickers over the fleet and the open job; no machine or part id is typed.
- [ ] The repair quote shows condition before and after, parts, labour, downtime and net NAV effect for shop and dealer on one card.
- [ ] The receipt reconciles to the quote or shows the delta with its record id, and the order's resumed or paused state is on it.
- [ ] The upkeep amount is bounded by the yearly cap and the card states what carries into next year.
- [ ] The fleet list and quote card fit 360 px without horizontal overflow; axe reports no serious or critical violations.

## Core dependencies (out of scope)

- Wear, breakdown hazard, service intervals and cold-exposure loss are engine models.
- Parts delays, repair downtime and quotes are engine and catalog truth.
- Crew, machine and truck capacity are scheduler truth; the panel displays them.
- Resale, auction, collateral and lien rules are engine systems; settlement and NAV are engine postings.
