# Utility tractor (75 hp) - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/equipment-01-utility-tractor-75.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

Partially supported. The dealer browser, a new/used/lease compare table with cash-after per row, and a deep machine dossier with calibration due dates, consequences and a Calibrate CTA are real (`shop-dialog.tsx:453-574`; `equipment-desk.tsx:1419-1748`) - but the three-way acquisition decision still hides used condition and hours, the lease row still dead-ends in a sentence, the tractor itself never states its power ceiling, and the wear-multiplier job preview and auction net that the prompt centres on do not exist. What moved since the previous report: calibration is now a consequence board rather than a chip (`machine-dossier.ts:783-857`), delivery renders as a dated window with an on-order hint (`equipment-desk.tsx:1578-1608`), and the refuel summary names the tank level (`action-summary.ts:372-407`). What is still missing: condition at delivery, a lease term picker, NAV before purchase, an auction estimate, and a first-tractor objective. Two new facts matter: the farm already starts with this tractor (`equipment.json:1001-1007`) so a duplicate purchase is refused (`registry/machinery.ts:963-969`), and the shop header promises next-morning delivery (`shop-dialog.tsx:310-313`) while the receipt flavour says the machine is already on the fleet (`action-dialog.tsx:1037`).

## What the prompt asks for

- A Machinery Shop card ("Utility tractor - 75 hp") with a starter-friendly badge, a Holdings machine card and a "First tractor" guided checklist.
- Three acquisition routes - buy new, buy used, lease - with total cost, condition at delivery and availability date on the same rows, lease term 12/24/36 with live monthly and total cost.
- A cost preview before confirmation: lead time, condition, monthly lease, NAV impact.
- A machine card that teaches the operating rhythm: fuel, hours, condition, service due, calibration.
- Implement matching: what 75 hp can pull, with the power ceiling explained and enforced.
- Field-condition warnings before a job (mud, frost, trafficability) with a wear-multiplier explanation.
- Refuel with litres bounded by tank capacity and defaulted to a full tank, with yard tank and delivery fee shown.
- Repair with quote, downtime, parts availability, express and yard options and their tradeoffs.
- Resale and auction with net after commission, transport, relist and lien before listing, hammer labelled an estimate.
- Receipts for purchase, refuel, repair and auction that stay in the dialog with cash and NAV deltas.
- Non-destructive rejections: no hours, fuel or cash consumed.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Starter-tractor Shop card with badge | partial | partial | no | Dealer row `shop-dialog.tsx:121-188` prints tier, hp, width, new/used/lease, lead, capabilities and crop scope; no starter badge and no "powers 75-hp implements" line. Lead 0 (`equipment.json:28`) reads "available now" (`shop-dialog.tsx:169-173`) |
| Three acquisition routes on identical rows | partial | partial | no | Compare table `shop-dialog.tsx:453-574`: new/used/lease with price, delivery, cash after; no condition or hours; lease row has no action (`:568-572`) |
| Condition at delivery disclosed | partial | partial | no | `MachineView.condition` exists (`protocol.ts:3462`); used units arrive at 58% (`machinery.ts:653-654`) and the compare sheet never prints it (`shop-dialog.tsx:501-517`) |
| Purchase preview with NAV impact | partial | partial | no | `buyMachineLines` shows equipment, price, cash-after estimate and delivery (`action-summary.ts:276-318`); NAV is explicitly deferred (`shop-dialog.tsx:539-542`) |
| Lease from the shop | no | partial | no | Lease opens in the specialist form (`shop-dialog.tsx:568-572`); `lease_machine` is a tool with a fixed 12-month term (`registry/machinery.ts:1681-1686`); no guided lease action in `action-catalog.ts` |
| Machine card with fuel, hours, service, calibration | yes | yes | partial | Selected asset `equipment-desk.tsx:1324-1417`; dossier `:1419-1973`; calibration board `:1656-1748` (`machine-dossier.ts:783-857`); fuel card `:854-1075` |
| Power ceiling explained and enforced | partial | partial | partial | Power check `equipment-desk.tsx:1486-1525` via `powerCheck` (`machine-dossier.ts:1144-1202`); implement picker is flat (`entity-options.ts:197-202,415-442`) |
| Mud/frost warnings with wear multiplier | partial | partial | no | `fieldConditions` (`machine-dossier.ts:1238-1336`) rendered `equipment-desk.tsx:1543-1576`; no wear multiplier and no job preview |
| Fuel bounded by tank, defaulted to full | partial | partial | partial | Suggested litres = missing to full (`action-catalog.ts:2865-2881`); field min 1, no max, quick values 100/500/1000 (`action-fields.ts:1069-1080`); engine clamps (`machinery.ts:612-643`) |
| Repair quote, downtime, express/yard | partial | partial | partial | Dossier quote from records only (`machine-dossier.ts:279-310`); form vendor/gain/express (`action-fields.ts:857-875`); engine prices it (`machinery-repair.ts:289-320,418-440`) |
| Auction net preview (hammer, commission, transport, lien) | partial | no | no | Auction check is dependency-only (`equipment-desk.tsx:1990-2031`; `machine-dossier.ts:679-736`); rates exist (`machinery.ts:1819-1837,2106-2125`); listing takes a reserve with no estimate (`machinery-auction.ts:27-130`) |
| Receipt with cash and NAV deltas | partial | partial | partial | Receipt stage `action-dialog.tsx:1043-1134`; cash before/after only when both keys exist (`:1014-1026`); NAV witness strip `outcome-banner.tsx:287-352` |
| Machine on the farm map | no | no | no | `view-model.ts:302-321` maps housings only; `farm-board.tsx:481-577` draws fields, herds, buildings |
| First-tractor guided checklist | no | no | no | `tutorial.ts:99-175` has no machinery objective |

Legend: `yes` = present on that surface; `partial` = reachable but incomplete; `no` = absent. Guided Farm is the `/game` dashboard (`GameScreen.tsx`); Manual is the same dashboard plus the full tool form (`action-dialog.tsx`, "Open full tool form"); AI cockpit is the agent run view (`AIScreen.tsx`, `RunDetail.tsx` decision trace).

## Gaps

- The acquisition compare is still a table inside a modal, not a decision surface: no condition column for used units, no hours, no "what this means" line, and the lease row dead-ends in a sentence (`shop-dialog.tsx:453-574,568-572`).
- The dealer list is a flat searchable list; implements and tractors are not grouped by compatibility, so a 75-hp tractor and a 200-hp implement look equally buyable (`shop-dialog.tsx:121-188`; `entity-options.ts:197-202,415-442`).
- The machine card is a long dossier of sections - power check, header, field conditions, delivery, service, calibration, repair, parts, bookings, shop compare (`equipment-desk.tsx:1419-1973`) - with no hierarchy between everyday ownership and workshop detail.
- The power check only appears after an implement is attached or selected; there is no "this tractor pulls up to 75 hp" line on the tractor (`equipment-desk.tsx:594-624,1486-1525`; `machine-dossier.ts:1144-1202`).
- Field warnings name moisture, frost and wind, but not the wear cost of working a wet or frozen field; no job preview exists (`machine-dossier.ts:1238-1336`; `equipment-desk.tsx:1543-1576`).
- The refuel field has no visible maximum and its quick values (100/500/1000 L) exceed the 70 L tractor tank, so the tank is only learned from the clamp message (`action-fields.ts:1069-1080`; `equipment.json:29`; `machinery.ts:612-643`).
- The auction section is a dependency check, not an economics preview: 3% commission, $150 transport, $75 relist and ±10% market noise (`machinery.ts:1819-1837`) are never shown before listing (`equipment-desk.tsx:1990-2031`).
- The used-machine condition and the used-sale haircut are engine facts with no player-facing sentence (`machinery.ts:653-654`; `shop-dialog.tsx:501-517`).
- No starter badge, no first-tractor objective, no suggestion, and no machinery glossary entry for horsepower, calibration or auction (`tutorial.ts:99-175`; `glossary.ts:524-572,624-643` has engine hours, crew day, fatigue, CDL and axle only).
- (new) The farm already starts with this tractor (`equipment.json:1001-1007`) and a duplicate purchase is refused (`registry/machinery.ts:963-969`), so the "first real tractor" purchase the prompt describes cannot happen - the shop offers a machine the player already owns.
- (new) The shop header says "orders arrive next morning" (`shop-dialog.tsx:310-313`) while dealer rows print lead times, and the buy receipt flavour claims the machine is "on your fleet" (`action-dialog.tsx:1037`) even when delivery is days later.
- (new) `TANK_OVERFILL` is emitted by the engine (`machinery.ts:597`) but has no dashboard explanation, so it falls back to the humanised code (`language.ts:1064-1078`).
- (partly fixed) Calibration now carries interval, due day, days left, overdue tone, a plain consequence and a Calibrate CTA (`equipment-desk.tsx:1656-1748`; `machine-dossier.ts:783-857`) - the old "calibration chip" gap is now a consequence board.
- (partly fixed) Delivery now renders as a dated window with days left and an on-order hint (`equipment-desk.tsx:1578-1608`; `machine-dossier.ts:1338-1363`), but `MachineView` still carries no ordered day, deposit or cancel terms (`protocol.ts:3449-3504`).

## Proposed UX

- A Machinery tab in the Shop that opens on one "Starter tractor" card: the 75 hp with a starter chip, `$28,000 new · $14,700 used · $630/mo lease`, `available now`, `Pulls T1 implements up to 75 hp`, and - because the starter fleet already owns one - `You already run one; this would be your second` with the duplicate refusal moved into the card instead of the inbox.
- The card's primary button opens one acquisition sheet with three radio rows - New, Used, Lease - each showing total cost, condition at delivery (`100%` / `58% and hours unknown` / `leased, 12 months`), availability and cash after. Each row gets a one-line tradeoff, not a "best" badge; the lease row gets a term picker (12/24/36) with monthly and total cost updating live.
- The confirm stage repeats the chosen row, the NAV impact line (`NAV -$10,400 one-season, estimate`) and the delivery date, then a receipt with cash before/after, NAV before/after and the machine id.
- After purchase the machine card is three layers: a header (name, hp, condition ring, fuel, service chip), an ownership strip (hours, next service, calibration chip, lease expiry, resale value) and a workshop disclosure that hides sections not yet needed.
- The tractor header carries the ceiling: `75 hp engine · pulls ≤ 75 hp implements`, and the implement picker groups `Compatible` and `Needs more horsepower` with the requirement on each row.
- Job preview before any field work: field trafficability, mud/frost warning, `wear x2.5 in mud` style multiplier, fuel range from tank and rated L/h (7 L/h from the catalog), expected hours and the work outcome.
- Refuel dialog `Tank 45 / 70 L`, a stepper bounded 0-25 L with the L unit chip, the yard tank level and the delivery fee, and the resulting cash estimate.
- Auction card for the selected tractor: `Hammer estimate $9,800 (estimate) · commission $294 · transport $150 · relist $75 · lien none · net $9,281`, with dependent work orders below and one confirm.
- Receipt stage for purchase, refuel, repair and auction, each ending with `Back to the machine`.

## Data and server needs

- `DealerMachineView` (`protocol.ts:3370-3389`) already carries price, used, lease, lead time, hp, required hp, width, fuel rate and capabilities - it still lacks `fuelCapacityL`, used condition and used hours; used condition is `USED_MACHINE_CONDITION` (`machinery.ts:653-654`).
- Publish the lease term from the engine (12 months, `registry/machinery.ts:1681-1686`) instead of letting the UI imply a choice.
- The auction estimate needs the engine's realised-gross inputs (`machinery.ts:1954-2010`) and settlement (`:2106-2125`); today `list_machine_auction` only takes a reserve and reports after the fact (`machinery-auction.ts:27-130`).
- The repair quote in the dialog needs the same calculation the tool runs (`machinery-repair.ts:289-320`), not a quote record that may not exist (`machine-dossier.ts:279-310`).
- The refuel form needs the per-machine tank capacity as a field maximum; `MachineView.fuelCapacityL` exists (`protocol.ts:3487`), and the suggested litres already read it (`action-catalog.ts:2865-2881`).
- The job preview needs the field's trafficability and the wear rate from the engine; the field record already carries `trafficable` and `trafficabilityReason` (`machine-dossier.ts:1262-1274`).
- `language.ts` needs entries for `TANK_OVERFILL` (`machinery.ts:597`) and `LEAD_TIME_AFTER_PLANTING_WINDOW` (emitted at `registry/machinery.ts:528-540`); `MACHINE_AT_FULL_CONDITION` and `REPAIR_ALREADY_PENDING` already exist (`language.ts:30-31`).
- A machinery objective in `tutorial.ts` and a suggestion in `suggestions.ts` need a published "no tractor yet" signal; the starter fleet is a catalog fact (`equipment.json:1001-1061`), so the signal is "no tractor beyond the starter".

## Accessibility

- All gauges have text values: condition, fuel and hours are numbers with units beside every ring or bar (`game-ui.tsx:138-207`).
- Warnings pair icon and text (`RiskBadge` plus message, `equipment-desk.tsx:1558-1573`); the mud/frost line is not colour-coded only.
- Keyboard path: Shop -> tractor card -> acquisition sheet (radio group) -> confirm -> receipt; and machine card -> job preview. Focus is trapped in dialogs (`action-dialog.tsx:166`; `shop-dialog.tsx:224`), and Escape raises the discard prompt rather than losing edits (`action-dialog.tsx:262-271`).
- Numbers use tabular figures (`equipment-desk.tsx:211`, `shop-dialog.tsx:455`); the condition gauge's accessible name is its label plus value (`game-ui.tsx:190-198`), matching the visible number.
- Reduced motion disables the rise/stamp/pulse animations but keeps values (`global.css:216-222,263-266`).
- The compare sheet and machine card are single-column/flex-wrap layouts (`shop-dialog.tsx:455`, `equipment-desk.tsx:1329-1417`) aimed at 360 px, but no 360 px overflow or axe result is evidenced in this static audit.
- Touch targets: the shared number input uses `min-h-10` on small screens (`action-inputs.tsx:398,646,749,856`), which is 40 px - below the 44 px target the prompt requires.

## Player mental model and learnability

- **Prerequisites:** the student knows machinery costs money and that a tractor pulls implements; on this farm they already run a 75-hp tractor from day one (`equipment.json:1001-1007`).
- **Likely misconception:** more horsepower is always better. The power ceiling and the implement match must be shown as a pair, not as a bigger-is-better ladder.
- **First success:** attach a matching implement to the tractor they already own and complete one field job - not "buy the first tractor".
- **Teaching order:** ownership (what the starter tractor can pull) -> implement matching -> fuel and service rhythm -> breakdown and repair -> resale and auction -> acquisition of a second or larger unit.
- **Safe practice:** the compare sheet shows all three options side by side, and a first guided job uses a forgiving field with the wear multiplier visible.

## Usability risks

- **Underestimating used-machine condition** - prevention: condition and hours are plain, with a "what this means" line; recovery: the repair quote is available before purchase.
- **Buying an over-tier implement** - prevention: the implement picker filters by the tractor's hp and explains the filter; recovery: the rejection links to a matching tractor.
- **Missing a service interval** - prevention: the machine card shows a countdown and a calibration chip with consequence; recovery: the warning names overlap waste and uneven work.
- **Expecting the auction net to equal the hammer price** - prevention: commission, transport, relist and lien lines are shown before listing; recovery: the settlement reconciles every deduction.
- **The used-machine condition read as a grade only** - prevention: condition is a number with a plain band and engine hours beside it; recovery: the repair quote is reachable before purchase.
- **A disabled Attach with an invisible reason** - prevention: the picker groups compatible and over-tier with "needs more horsepower" on each; recovery: the rejection links to a matching tractor.
- (new) **Paying for a tractor already owned** - prevention: the shop card says the starter unit exists and shows the duplicate rule; recovery: the refusal names `sell_machine` as the way to replace it (`registry/machinery.ts:963-969`).

## Emotional experience and pacing

- **Before:** anticipation of the first big purchase - but the farm already owns the starter tractor, so the honest framing is stewardship and upgrade, not first acquisition.
- **During:** pride of ownership, then the small responsibilities of fuel, service and care.
- **After:** competence when a job finishes and the machine earns its keep.
- **Peak and ending:** the first successful field job is the peak; the resale or auction is the ending. Ownership should feel earned, not cute.

## Juice and feedback moments

- **Purchase confirm** (level 3): the machine card slides into Holdings with its condition ring and hours, and the cash line updates; reduced motion: card appears with final values; sound: a low engine thrum, opt-in.
- **Attach implement** (level 2): the implement snaps into the hitch slot with a short settle; reduced motion: instant swap; sound: mechanical clunk, opt-in.
- **Breakdown** (level 2): an out-of-service banner with readiness days and the repair button; reduced motion: static banner; sound: one muted stutter, opt-in.
- **Auction settlement** (level 3): the net line reveals after the hammer; reduced motion: all values visible; sound: a gavel tap, opt-in.

## Open questions

- Does a first tractor feel better as a purchase, a lease, or a guided choice between them - and what changes when the starter fleet already owns one?
- How much mechanical detail (hours, calibration, wear) can a student hold before it stops feeling like ownership and starts feeling like maintenance?
- Should breakdowns be random events or consequences of visible wear?

## Acceptance criteria

- [ ] A student can acquire or lease a tractor and attach an implement without reading JSON or a tool name.
- [ ] All three acquisition options show total cost, condition at delivery and availability before confirmation.
- [ ] The power ceiling is explained on the tractor and enforced in the implement picker.
- [ ] Mud and frost warnings with a wear multiplier appear before a job starts.
- [ ] A breakdown shows a recovery path and pauses work orders.
- [ ] Repair and auction previews show net cash and NAV before commitment, with the hammer labelled an estimate.
- [ ] The machine's state survives save and the year boundary.
- [ ] Litres are bounded by the tank, unit-labelled and defaulted to a full tank.
- [ ] Purchase and repair receipts stay in the dialog and show cash and NAV deltas.
- [ ] The compare sheet at 360 px has no horizontal overflow and no serious axe violations.
- [ ] When the starter fleet already owns the machine, the shop says so before the player opens the purchase form.

## Core dependencies (out of scope)

- Used-machine condition, lead times and starting-fleet composition are server catalog values (`equipment.json:1001-1061`).
- Wear, breakdown hazard, fuel burn and service intervals are engine mechanics; the UI shows them.
- Auction commission, transport and lien release are server-side settlement rules (`machinery.ts:1819-1837,2106-2125`).
- Field-work pace being implement-governed rather than tractor-governed is a core simulation detail the UI can only reflect.
