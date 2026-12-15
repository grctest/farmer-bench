# Utility tractor (75 hp) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-01-utility-tractor-75.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The dealer browser, a new/used compare sheet, a machine dossier with power check, fuel, service, calibration, repair and booking boards are real - but the three-way acquisition decision, used-machine condition disclosure, implement matching by horsepower, wear-multiplier job preview and auction net preview that the prompt asks for are missing or one layer too deep.

## What the prompt asks for

- A Shop machinery card ("Utility tractor - 75 hp") with a starter-friendly badge, a Holdings machine card and a "First tractor" guided checklist.
- Three acquisition routes - buy new, buy used, lease - with total cost, condition at delivery and availability date on the same rows.
- A cost preview before confirmation: lead time, condition, monthly lease, NAV impact.
- A machine card that teaches the operating rhythm: fuel, hours, condition, service due, calibration.
- Implement matching: what 75 hp can pull, with the power ceiling explained and enforced.
- Field-condition warnings before a job (mud, frost, trafficability) with a wear-multiplier explanation.
- Refuel with litres bounded by tank capacity and defaulted to a full tank, with yard tank and delivery fee shown.
- Repair with a quote, downtime, parts availability, express and yard options and their tradeoffs.
- Resale and auction: net after commission, transport, relist and lien shown before listing, with the hammer value labelled an estimate.
- Receipts for purchase, refuel, repair and auction that stay in the dialog with cash and NAV deltas.
- Non-destructive rejections: no hours, fuel or cash consumed.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Machinery Shop card | partial | partial | no | `shop-dialog.tsx:234-311` dealer list shows tier, hp, width, new/used/lease, lead time, capabilities |
| Three acquisition options on identical rows | partial | partial | no | Compare table `shop-dialog.tsx:325-398` has new/used/lease rows with price, delivery and cash-after; lease has no button ("Lease opens in the machinery specialist form") |
| Condition at delivery disclosed | partial | partial | no | `MachineView.condition` exists (`protocol.ts:2974-3030`); used units arrive at `USED_MACHINE_CONDITION = 58` (`machinery.ts:714`) and the compare sheet never says so |
| Purchase preview with NAV impact | partial | partial | no | `buyMachineLines` shows price and cash-after estimate (`action-summary.ts:278-325`); NAV is deferred to the engine preview by an explicit note in `shop-dialog.tsx:399-404` |
| Lease from the shop | no | partial | no | Only the `lease_machine` specialist tool (`machinery.ts:1691-1699`), a fixed 12-month term |
| Machine card with fuel, hours, service, calibration | yes | yes | partial | `equipment-desk.tsx:1331-1420` selected asset; dossier `1428-2060`; `machine-dossier.ts:221-275,795-925,1380-1410` |
| Power ceiling explained and enforced | partial | partial | partial | Power check section `equipment-desk.tsx:1492-1530` via `powerCheck` (`machine-dossier.ts:1163-1215`); the implement picker is not grouped by hp |
| Mud/frost warnings with wear multiplier | partial | partial | no | `fieldConditions` (`machine-dossier.ts:1253-1350`) shows moisture/frost/wind; no wear multiplier and no job preview |
| Fuel bounded by tank, defaulted to full | partial | partial | partial | Suggested litres = missing to full (`action-catalog.ts:2840-2856`); field min 1 with no max (`action-fields.ts:1033-1046`); overfill is clamped by `refuelTank` (`machinery.ts:646-694`) |
| Repair quote, downtime, express/yard | partial | partial | partial | `repairQuote` reads quote records only (`machine-dossier.ts:277-308`); form has vendor, gain, express (`action-fields.ts:821-841`); engine calculates cost in `machinery-repair.ts:56-180` |
| Auction net preview (hammer estimate, commission, transport, lien) | partial | no | no | `auctionImpact` returns only dependent orders and fields (`machine-dossier.ts:691-748`); engine rates exist (`machinery.ts:1902-1924`) |
| Receipt with cash and NAV deltas | partial | partial | partial | Generic receipt renders cents keys (`action-dialog.tsx:883-940`) plus NAV witness strip (`outcome-banner.tsx:307-395`) |
| Machine on the farm map | no | no | no | `farm-board.tsx` draws fields, herds, buildings; `buildingTiles` maps only housings (`view-model.ts:300-318`) |
| First-tractor guided checklist | no | no | no | `tutorial.ts:100-170` has no machinery objective |

Legend: `yes` = present on that surface; `partial` = reachable but incomplete; `no` = absent. Guided Farm is the `/game` dashboard (`GameScreen.tsx`); Manual is the same dashboard plus the full tool form (`action-dialog.tsx`, "Open full tool form"); AI cockpit is the agent run view (`AIScreen.tsx`, `RunDetail.tsx` decision trace).

## Gaps

- The acquisition compare is a table inside a modal, not a decision surface: it has no condition column for used units, no hours, no "what this means" line, and the lease row dead-ends in a sentence (`shop-dialog.tsx:374-418`).
- The dealer list is a flat searchable list; implements and tractors are not grouped by compatibility, so a 75-hp tractor and a 200-hp implement look equally buyable.
- The machine card is a long dossier of sections - delivery, service, calibration, repair, parts, bookings, shop compare, auction - with no hierarchy between "everyday ownership" and "workshop detail".
- The power check only appears after attaching or selecting an implement; there is no "this tractor pulls up to 75 hp" line on the tractor itself.
- Field warnings name moisture, frost and wind, but not the wear cost of working a wet or frozen field; the job preview does not exist.
- The refuel field has no visible maximum, so the 70 L tank is only learned from the clamp message.
- The auction section is a dependency check, not an economics preview: commission 3%, transport $150, relist $75 and market noise ±10% (`machinery.ts:1908-1916`) are never shown.
- The used-machine condition and the used-sale haircut are engine facts with no player-facing sentence.
- No starter badge, no first-tractor objective, no suggestion, and no machinery glossary entry.

## Proposed UX

- A Machinery tab in the Shop that opens on a single "Starter tractor" card: the 75 hp with a starter chip, `$28,000 new · $14,700 used · $630/mo lease`, `available now`, and a one-line `Pulls T1 implements up to 75 hp`.
- The card's primary button opens one acquisition sheet with three radio rows - New, Used, Lease - each showing total cost, condition at delivery (`100%` / `58% and unknown hours` / `leased, 12 months`), availability, and cash after. Recommended framing stays neutral: each row gets a one-line tradeoff, not a "best" badge.
- The confirm stage repeats the chosen row, the NAV impact line (`NAV -$10,400 one-season, estimate`), and the delivery date - then a receipt with cash before/after, NAV before/after and the machine id.
- After purchase the machine card is redesigned into three layers: a header (name, hp, condition ring, fuel, service chip), an ownership strip (hours, next service, calibration chip, lease expiry, resale value) and a workshop disclosure that hides the sections the player has not needed yet.
- The tractor header carries the ceiling: `75 hp engine · pulls ≤ 75 hp implements`, and the implement picker groups `Compatible` and `Needs more horsepower` with the requirement on each row.
- Job preview before any field work: field trafficability, mud/frost warning, `wear x2.5 in mud` style multiplier, fuel range from tank and rated L/h (7 L/h from the catalog), expected hours and the work outcome.
- Refuel dialog shows `Tank 45 / 70 L`, a stepper bounded 0-25 L with the unit chip, the yard tank level and the delivery fee, and the resulting cash estimate.
- Auction card for the selected tractor: `Hammer estimate $9,800 (estimate) · commission $294 · transport $150 · relist $75 · lien none · net $9,281`, with the dependent work orders listed below and one confirm.
- Receipt stage for purchase, refuel, repair and auction, each ending with `Back to the machine`.

## Data and server needs

- `DealerMachineView` (`protocol.ts:2895-2915`) already carries price, used, lease, lead time, hp, required hp, width, fuel rate and capabilities - expose used condition and hours per row so the compare sheet can print them (`USED_MACHINE_CONDITION`, `machinery.ts:714`).
- Publish the lease term from the engine (12 months, `machinery.ts:1691-1699`) instead of letting the UI imply a choice.
- The auction estimate needs the engine's realised-gross inputs (`machinery.ts:2022-2100`): book value, condition, hours, age, market noise, commission, transport, relist and lien state.
- The repair quote in the dialog needs the same calculation the tool runs (`machinery-repair.ts`), not a quote record that may not exist.
- The refuel form needs the per-machine tank capacity as a field maximum; `FuelMachineView` already carries the reserve, and `MachineView.fuelCapacityL` exists (`protocol.ts:3011-3013`).
- The job preview needs the field's trafficability and the wear rate from the engine; the field record already carries `trafficable` and `trafficabilityReason` (`machine-dossier.ts:1277-1288`).
- `language.ts` needs entries for `TANK_OVERFILL`, `MACHINE_AT_FULL_CONDITION`, `REPAIR_ALREADY_PENDING` and `TIER_NOT_QUALIFIED` with the matching-machine link.
- A machinery objective in `tutorial.ts` and a suggestion in `suggestions.ts` need a published "no tractor yet" signal from the fleet.

## Accessibility

- All gauges have text values: condition, fuel and hours are numbers with units beside every ring or bar.
- Warnings pair icon and text; the mud/frost line is not colour-coded only.
- Keyboard path: Shop → tractor card → acquisition sheet (radio group) → confirm → receipt; and machine card → job preview. Focus is trapped in dialogs and returned on close (`action-dialog.tsx:130`).
- Numbers use tabular figures; the condition ring's accessible name is "condition 72 percent, fair", matching the visible band.
- Reduced motion disables gauge needle animation but keeps values.
- The compare sheet and machine card fit 360 px; the acquisition radios and refuel stepper are at least 44 px targets.
- Axe: the acquisition sheet is a `radiogroup` with a label, the receipt is a `dl`, and no heading levels are skipped in the dossier.

## Player mental model and learnability

- **Prerequisites:** the student knows machinery costs money and that a tractor pulls implements.
- **Likely misconception:** more horsepower is always better. The power ceiling and the implement match must be shown as a pair, not as a bigger-is-better ladder.
- **First success:** buy or lease the 75-hp tractor, attach a matching implement, and complete one field job.
- **Teaching order:** acquisition (new/used/lease) → implement matching → fuel and service rhythm → breakdown and repair → resale and auction.
- **Safe practice:** the compare sheet shows all three options side by side, and a first guided job uses a forgiving field with the wear multiplier visible.

## Usability risks

- **Underestimating used-machine condition** - prevention: condition and hours are plain, with a "what this means" line; recovery: the repair quote is reachable before purchase.
- **Buying an over-tier implement** - prevention: the implement picker filters by the tractor's hp and explains the filter; recovery: the refusal links to a matching tractor.
- **Missing a service interval** - prevention: the machine card shows a countdown and a calibration chip; recovery: a warning names the consequences (overlap waste, uneven work).
- **Expecting the auction net to equal the hammer price** - prevention: commission, transport, relist and lien lines are shown before listing; recovery: the settlement reconciles every deduction.
- **The used-machine condition read as a grade only** - prevention: condition is a number with a plain band and engine hours beside it; recovery: the repair quote is reachable before purchase.
- **A disabled Attach with an invisible reason** - prevention: the picker groups compatible and over-tier with "needs more horsepower"; recovery: the rejection links to a matching tractor.

## Emotional experience and pacing

- **Before:** anticipation of the first big purchase, with three honest ways to get there.
- **During:** pride of ownership, then the small responsibilities of fuel, service and care.
- **After:** competence when a job finishes and the machine earns its keep.
- **Peak and ending:** the first successful field job is the peak; the resale or auction is the ending. Ownership should feel earned, not cute - so the repair and auction math must be exact when the moment comes.

## Juice and feedback moments

- **Purchase confirm** (level 3): the machine card slides into Holdings with its condition ring and hours, and the cash line updates; reduced motion: card appears with final values; sound: a low engine thrum, opt-in.
- **Attach implement** (level 2): the implement snaps into the hitch slot with a short settle; reduced motion: instant swap; sound: mechanical clunk, opt-in.
- **Breakdown** (level 2): an out-of-service banner with readiness days and the repair button; reduced motion: static banner; sound: one muted stutter, opt-in.
- **Auction settlement** (level 3): the net line reveals after the hammer; reduced motion: all values visible; sound: a gavel tap, opt-in.

## Open questions

- Does a first tractor feel better as a purchase, a lease, or a guided choice between them?
- How much mechanical detail (hours, calibration, wear) can a student hold before ownership becomes maintenance?
- Should breakdowns be random events or consequences of visible wear?

## Acceptance criteria

- [ ] A student can buy or lease a tractor and attach an implement without reading JSON or a tool name.
- [ ] All three acquisition options show total cost, condition at delivery and availability before confirmation.
- [ ] The power ceiling is explained on the tractor and enforced in the implement picker.
- [ ] Mud and frost warnings with a wear multiplier appear before a job starts.
- [ ] A breakdown shows a recovery path and pauses work orders.
- [ ] Repair and auction previews show net cash and NAV before commitment, with the hammer labelled an estimate.
- [ ] The machine's state survives save and year boundary.
- [ ] Litres are bounded by the tank, unit-labelled and defaulted to a full tank.
- [ ] Purchase and repair receipts stay in the dialog and show cash and NAV deltas.
- [ ] The compare sheet at 360 px has no horizontal overflow and no serious axe violations.

## Core dependencies (out of scope)

- Used-machine condition, lead times and starting-fleet composition are server catalog values.
- Wear, breakdown hazard, fuel burn and service intervals are engine mechanics the UI can only show.
- Auction commission, transport, relist and lien release are server-side settlement rules.
- Field-work pace being implement-governed rather than tractor-governed is a core simulation detail the UI can only reflect.
