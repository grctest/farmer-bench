# Maintenance debt and capacity cascade - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/cross-system/09-maintenance-debt-and-capacity-cascade.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Equipment desk already has a fleet list with condition gauges, a machine dossier with hours, service, fuel and resale, repair quotes, parts, a booking calendar, calibration stamps, auction impact and a guided machine-care wizard, and Work Orders shows paused orders with a TTL; but there is no upkeep-debt card, no parts back-order panel, no capacity panel that names the starved enterprise and no repair-or-replace comparison showing the condition after.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/consequences/cross-system/09-maintenance-debt-and-capacity-cascade.e2e.ts` · 13 expected · 1 unexpected · 0 flaky · 224 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| Every machine shows condition, hours, service state, calibration and fuel | gap holds | gap: the fleet row shows condition and down/repair badges only - hours, service state, calibration and fuel appear after selecting a machine, and there is no hazard band [assertion: Error: expect(locator).toBeVisible() failed] |
| A breakdown pauses the affected order and gates both units with no phantom slot | gap holds | gap: the work-order queue never names the gating machine pair or shows the slot reconciled as gone - the paused rail has no link to the machine that blocks it; source confirms both pair halves gate the order and capacity derives from serviceable machines only [assertion: Error: expect(locator).toBeVisible() failed] |
| Repair is once-only and shows its residual condition loss | gap holds | gap: F09-01 - repairQuote sums linked quote records with no completion key, so a second completion has no stated effect and no residual condition is shown; the direct repair also prices from the pre-repair resale basis, collapsing toward 1 cent at low condition [assertion: Error: expect(locator).toBeVisible() failed] |
| Deferred-upkeep debt respects its cap and carries across the year boundary | gap holds | gap: there is no upkeep-debt card: nothing shows weeks accrued, the posted amount, the yearly cap, the carryover marker or the weekly postings - the engine caps accrual at 53 weeks a year and keeps the postings in the ledger [assertion: Error: expect(locator).toBeVisible() failed] |
| Repair, resale and collateral all read the same condition and history | gap holds | gap: the repair quote, auction preview and collateral view are not shown against one condition figure with a residual-at-resale line - F09-02 also lets Night service restore condition to 100 for a flat fee [assertion: Error: expect(locator).toBeVisible() failed] |
| The capacity panel names which enterprise is starved by a missing slot | gap holds | gap: the capacity board counts slots only - the fairness chips read queued orders, not the enterprise starved by a missing machine, crew or truck slot [assertion: Error: expect(locator).toBeVisible() failed] |
| Machine and part fields are pickers over the fleet and the open job; no machine or part… | gap holds | gap: the parts card lists linked part records with no picker bounded to the open job and no back-order days [assertion: Error: expect(locator).toBeVisible() failed] |
| The repair quote shows condition before and after, parts, labour, downtime and net NAV… | gap holds | gap: the shop-compare table is vendor, total and days only - no condition before/after, residual resale, net NAV effect or downtime difference [assertion: Error: expect(locator).toBeVisible() failed] |
| The receipt reconciles to the quote or shows the delta with its record id, and the… | gap holds | gap: no repair receipt reconciles against its frozen quote or reports whether the order resumed [assertion: Error: expect(locator).toBeVisible() failed] |
| The upkeep amount is bounded by the yearly cap and the card states what carries into… | gap holds | gap: no upkeep card states its yearly cap or the amount that carries - the only Upkeep text is a generic plan field from a record [assertion: Error: expect(locator).toBeVisible() failed] |
| The fleet list and quote card fit 360 px without horizontal overflow; axe reports no… | UNEXPECTED FAIL | Error: no serious or critical axe violations · expect(received).toEqual(expected) // deep equality · - Expected - 1 · + Received + 3 (artifact: ux_playwright/.campaign/artifacts/chunk-010/consequences-cross-system--f10c8-ous-or-critical-violations-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-010/consequences-cross-system--f10c8-ous-or-critical-violations-/error-context.md) |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `The fleet list and quote card fit 360 px without horizontal overflow; axe reports no…` fails before its gap marker: Error: no serious or critical axe violations · expect(received).toEqual(expected) // deep equality · - Expected - 1 · + Received + 3.



### Notes

- Axe reports `color-contrast` violations on the fleet list / quote card.
<!-- test-run-evidence:end -->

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
| Fleet truth at a glance | partial | partial | no | machine row shows condition plus down/laid-up/repair badges (`equipment-desk.tsx:240-288`); dossier hours, service, fuel, resale (`:677-720`, `:1268-1465`); calibration board (`machine-dossier.ts:795-870`, `equipment-desk.tsx:1471-1560`); no hazard band |
| Capacity is real and attributed | partial | partial | no | capacity board counts slots and active/queued/paused (`work-orders-desk.tsx:152-219`); per-machine booking calendar (`machine-dossier.ts:956-1000`, `equipment-desk.tsx:1669-1715`); fairness chips per enterprise (`work-orders-desk.tsx:361-385`); no starved enterprise at the capacity panel |
| Repair is priced | partial | partial | no | quote parts/labour/total/downtime (`machine-dossier.ts:277-308`, `equipment-desk.tsx:721-738`, `:1565-1573`); shop compare (`machine-dossier.ts:376-598`, `equipment-desk.tsx:1717-1770`); no condition after or net NAV effect |
| Repair is not renewal | partial | partial | no | post-repair condition appears only as a warning threshold (`machine-plan.ts:78-98`); no residual-at-resale line |
| Debt is bounded | no | no | no | no upkeep debt card; the "Upkeep" text at `equipment-desk.tsx:2055-2057` is a generic plan field from a record |
| Replacement is a decision | partial | partial | no | auction impact names dependent orders and machines sharing the capability (`machine-dossier.ts:691-748`, `equipment-desk.tsx:592-595`); no repair-versus-replace net |
| Exactly once | partial | partial | no | generic receipt stage (`action-dialog.tsx:443-456`); no duplicate-repair message |
| Compare quotes honestly | partial | partial | no | shop table has vendor, total and days only (`equipment-desk.tsx:1744-1770`); no downtime difference or condition after each |
| Order a part within the job | partial | partial | no | parts table of linked records (`machine-dossier.ts:311-337`, `equipment-desk.tsx:1600-1667`); no part picker or back-order days |
| Paused order names its blocker | partial | partial | no | resume plan next step (`machine-dossier.ts:599-630`, `equipment-desk.tsx:1565-1598`); paused rail with auto-cancel TTL and window (`work-orders-desk.tsx:26-74`, `:387-455`); no link to the machine |
| Guided machine care | yes | - | - | wizard with a plan preview (`machine-care-wizard.tsx:55-163`, `machine-plan.ts:42-112`) |

Legend: **yes** = a player-facing surface exists with the requirement's content; **partial** = some fields appear but not the decision or the honest framing; **no** = nothing reaches the player.

## Gaps

- The machine-care wizard previews the machine id, name, condition, out-of-service state, repair time and generic warnings (`machine-plan.ts:42-112`) but never the parts, labour, downtime, expected condition after or residual; the deciding numbers sit on a different card (`equipment-desk.tsx:721-738`).
- The shop-compare table is vendor, total and days (`equipment-desk.tsx:1744-1770`): no condition before/after, no residual resale price, no net NAV effect, and no downtime difference between shop and dealer.
- `repairQuote` sums linked quote records with no completion key (`machine-dossier.ts:277-308`), so a second completion has no stated effect anywhere in the UI.
- `partsTable` lists linked part records but no order state or back-order days (`machine-dossier.ts:311-337`); there is no part picker bounded to the open job and no list of the orders that will wait.
- The capacity board shows slot counts (`work-orders-desk.tsx:152-219`) but never names which enterprise is starving; only the separate fairness chips (`:361-385`) attribute waits, and they read queued orders, not missing machine slots.
- The paused rail shows the auto-cancel countdown and resume window (`work-orders-desk.tsx:387-455`) but has no link to the machine or field that blocks it and no repair verb.
- No upkeep debt card: nothing shows weeks accrued, posted amount, the yearly cap, the carryover marker or the weekly postings.
- The fleet list has condition, down, laid up and repair days (`equipment-desk.tsx:240-288`) but not hours, fuel, service state or the count of orders a machine gates; those appear only after selecting the machine.
- No breakdown-hazard band. Field conditions warn about weather for a linked field (`machine-dossier.ts:1253-1352`, `equipment-desk.tsx:1350-1395`) but nothing warns about wear.
- The auction warning is strong (`machine-dossier.ts:669-683`) but the auction quote, lien state and net after fees are not in the same block, and the dealer catalog (`protocol.ts:2855-2880`) is a separate browser.
- Delivery state from `rollingWindow` is shown (`equipment-desk.tsx:1393-1410`) but is not connected to parts back-orders or to the orders waiting on them.
- The repair section has no quote-versus-posted reconciliation; the generic receipt does not freeze the quote it settles against.

## Proposed UX

- **Equipment desk header:** fleet chips by severity - "3 need service", "1 down", "2 orders gated" - instead of six flat counts (`equipment-desk.tsx:763-772`), with one "work blocked by machines" chip that opens the capacity panel.
- **Fleet table:** one row per machine with condition, engine hours, service due, fuel, calibration, hazard band and the orders it gates. Rows sort by "what blocks work" first; selecting a row opens the drawer.
- **Machine drawer with tabs:** Care (condition, service, calibration, fuel), Quotes (shop vs dealer), Parts, Bookings, Sale. One tab visible; the others show a count.
- **Repair dialog:** shop and dealer side by side with condition before, parts, labour, downtime, condition after (labelled estimate), the residual that will still price at resale, the net NAV effect and a window check ("will the order still make its window?"). The quote freezes when the dialog opens.
- **Repair receipt:** the posted lines against the frozen quote, the settled condition (not full), whether the order resumed or stayed paused, and "Do another machine"; it stays until dismissed.
- **Parts card:** a part picker limited to the open job, a quantity bounded to what the job needs, the back-order days and the orders that will wait, all before confirm.
- **Capacity panel:** crew, machine and truck slots; each unavailable slot names the machine and the enterprise it starves, with a "repair it" link. The fairness chips move here so capacity and fairness are read together.
- **Upkeep debt card:** weeks accrued, posted amount, the yearly cap, the carryover marker and the weekly posting list; a pay-down action if the engine offers one.
- **Auction preview:** condition, history, quote, lien state, fees, net, the dependent orders and the other machines that share the capability; "cancel the sale" stays available until confirm.
- **Primary flow:** Equipment desk -> a machine with a red hazard band -> the drawer opens on Care -> see the service due and the gated orders -> open Quotes -> compare shop and dealer with condition after and residual -> choose -> the frozen quote previews -> confirm -> the receipt shows the settled condition and the order resumed -> the capacity panel updates its slot.
- **Empty state:** "No machines yet. Buy a tractor and an implement from the Shop to start a fleet."

## Data and server needs

- Extend the machine view with a hazard band, service interval, next service hours, fuel per machine, condition-at-resale basis and the list of work orders it gates.
- Add frozen quote ids and per-quote lines (shop or dealer, parts, labour, downtime, expected condition gain, condition after) so the receipt can reconcile to the preview.
- Add a repair completion key and its state so a repeated completion can be shown as a no-op.
- Add parts order rows (part id, quantity ordered, back-order days, jobs waiting) to the equipment slice.
- Add upkeep accrual, yearly cap, carryover and posting list to the finance or equipment projection.
- Name the starved enterprise per capacity slot, or expose the slot-to-order mapping that would let the UI derive it.
- Keep `redactSeeds` (`observation.ts`): machine holds and quote amounts must survive redaction.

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
