# Utility tractor (75 hp) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-01-utility-tractor-75.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - an owned 75 hp tractor can be inspected in the Equipment desk and serviced, refuelled or sold through generic forms, but there is no dealer browser, no three-way purchase compare, no power-ceiling explainer and no job preview, and the "first tractor" moment is undercut by one already sitting in the starting fleet.

## What the prompt asks for

- Make acquiring the first tractor a confident, informed purchase: new vs used vs lease with total cost, condition, availability and NAV impact.
- Show what 75 hp can pull and enforce the power ceiling with a helpful message.
- Teach the operating rhythm: fuel, wear, service, calibration, breakdown, repair.
- Make mud, frost and trafficability matter before a job starts.
- Show resale and auction value without NAV surprises.
- Guided Farm: a Machinery Shop card with a "starter friendly" badge, a Holdings machine card and a first-tractor checklist.
- Manual: machinery list, machine detail, work-order binding, calibration, refuel, repair and auction.
- AI cockpit: purchase, configure, service and sale calls with cash, hours and condition after each.
- Keep every rejection non-destructive and every unavailable action explained.
- Offer a contractor fallback when the tractor is out of service.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Discover and acquire new / used / lease | partial | partial | partial | Shop > Equipment is one button to `buy_machine` (`shop-dialog.tsx:124-131`); `lease_machine` is a specialist form (`machinery.ts:1689`) |
| Three-option compare with total cost, condition, availability, NAV | no | no | no | No compare component; catalog data is not in `TurnContext` |
| Friendly machine identity, hp and tier | no | partial | no | `MachineView.name` is the catalog id (`observation.ts:884-891`); no power or tier in `MachineView` (`protocol.ts:1015-1060`) |
| Machine card (condition, hours, fuel, service, calibration, implement, orders) | no | partial | no | Manual Holdings shows condition and "down" only (`holdings-card.tsx:64-84,284-292`); the Equipment dossier has the rest (`equipment-desk.tsx:758-1264`) |
| Attach a matching implement / power ceiling | partial | partial | partial | `configure_machine` with a `machineId` picker and a free-text `implement_id` (`machinery-configure.ts:37-45`); `powerCheck` (`machine-dossier.ts:1057-1115`) |
| Job preview: trafficability, mud/frost, fuel range, hours, wear | no | partial | no | `fieldConditions` only runs in the Equipment desk when a field is already linked (`machine-dossier.ts:1147-1245`; `equipment-desk.tsx:866-899`) |
| Refuel with tank, litres, price and delivery lines | partial | partial | partial | `refuel` specialist form (`machinery-logistics.ts:831`); fuel gauge in the dossier (`equipment-desk.tsx:775-787`) |
| Calibrate with overdue warning and consequences | partial | partial | partial | `calibrate_equipment` (`machinery-logistics.ts:115`); calibration board lists days since with no overdue tone (`equipment-desk.tsx:979-1039`) |
| Service / repair with quote, downtime, express vs yard | partial | partial | partial | `repair_machine` action (`action-catalog.ts:520`); repair entries (`equipment-desk.tsx:1041-1074`); form defaults (`tool-form-overrides.ts:109-114`) |
| Lay up for winter | partial | partial | partial | `lay_up_machine` specialist form (`machinery-logistics.ts:1567`) |
| Sell / auction with net preview | partial | partial | partial | `sell_machine` (`action-catalog.ts:527`); auction action has no inputs (`action-catalog.ts:822`); `auctionImpact` shows dependents only (`machine-dossier.ts:639-728`) |
| Breakdown banner with recovery and contractor fallback | partial | partial | no | Out-of-service badge and repair days in the fleet row (`equipment-desk.tsx:233-274`); no banner or fallback |
| Persist machine state | yes | yes | partial | Session persistence in `manager.ts`; the cockpit shows job logs |

Legend: yes = the mode exposes the task end to end; partial = an action exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- The fantasy is already spent: the starting fleet includes a used `utility_tractor_75` at 65% condition and 3,200 h (`equipment.json:1003-1008`; instantiated in `scenario.ts:590`). The game never frames it as "your inherited tractor", so a Shop pitch for a first tractor would be dishonest.
- No dealer browser: `shop-dialog.tsx:124-131` is a single "Buy machinery" button, and the Guided `buy_machine` dialog renders no fields at all because `equipmentId` is optional in the generated schema and optional inputs are hidden (`action-catalog.ts:411-417`; `deriveInputs` at `action-catalog.ts:1188-1266`).
- Even in Manual, `equipmentId` is a free-text field: `buildEntityOptions` has machine ids but no equipment or implement options (`entity-options.ts:46-72`), so the player must already know the catalog id.
- The machine is named by catalog id. `machineView` sets `name: machine.equipmentId ?? machine.machineId` (`observation.ts:890`), so the fleet reads `utility_tractor_75`, not "Utility tractor (75 hp)".
- The power ceiling cannot be explained because the data is absent: `MachineView` has no `powerHp` or `tier`, and the implement is a text id. `powerCheck` only works when the machine record happens to report engine kW (`machine-dossier.ts:1057-1115`).
- There is no job preview in the action flow. Mud/frost/wind warnings appear only in the Equipment dossier for a field already linked to the machine (`equipment-desk.tsx:866-899`), not before a work order.
- Purchase has no NAV impact preview and no condition disclosure for used units, which mint at 58% condition and 2,000 h (`machinery.ts:1186-1199`; `USED_MACHINE_CONDITION` at `machinery.ts:692`).
- Auction is a blind action: the listing form has no machine picker in Guided (`action-catalog.ts:822-828`), and the "Auction check" shows dependent orders and fields but no hammer estimate, commission, transport, relist fee, lien or net (`equipment-desk.tsx:1281-1322`).
- Breakdown recovery is only a badge. `repairTimeDays` is shown, but there is no readiness countdown, no "Schedule maintenance" primary action and no contractor fallback in the panel.
- Calibration shows ages without judgement: the table prints days since each stamp (`equipment-desk.tsx:1010-1037`) but no overdue chip or consequence text, even though calibration is a real gate.
- Machinery has no hints (`hints.ts:4-30`), no suggestions (`suggestions.ts:97-330`), no achievements (`achievements.ts:45-100`) and no tutorial beyond the generic plant/tend/harvest/sell loop (`tutorial.ts:82-120`).

## Proposed UX

- **Shop > Machinery tab**: dealer cards with a tractor glyph, "75 hp - T1", "pulls 75-hp implements", new $28,000 / used $14,700 (about 58% condition, 2,000 h) / lease $630 per month, lead time, and a `Compare` button. A "starter friendly" badge marks the 75 hp.
- **Compare sheet**: three columns (buy new, buy used, lease) with total first-year cost, condition at delivery, availability date, monthly payment, and NAV impact; a one-line framing of the tradeoff, not a highlighted winner.
- **Your tractor card** in a Guided holdings rail: "Utility tractor - 75 hp, inherited, 65% condition, 3,200 h" with an honest `Replace or add one` call to action, condition ring, engine hours, fuel gauge, service countdown, calibration chip, attached implement and bound work orders.
- **First tractor checklist**: attach an implement, run one field job, refuel once, complete one service - each step deep-linking to the right dialog and none repeating if the inherited machine already satisfies it.
- **Implement picker** filtered by the tractor's hp, with the filter explained ("75 hp pulls implements rated up to 75 hp") and an over-tier refusal that names the matching tractor.
- **Job preview sheet** before a work order: field trafficability, mud/frost warning with a wear multiplier in words, fuel range from tank and burn, expected hours and expected outcome, and a `Needs 2 more rounds` note when relevant.
- **Workshop dialogs**: refuel (yard tank, litres, price, delivery and bulk lines), repair (cash quote, downtime, parts, express vs yard), calibrate (kind, last stamp, consequence of waiting), lay up (covered storage, one-time cost).
- **Auction card**: hammer estimate, 3% commission, transport, relist fee, lien state and net estimate before listing; the settlement reconciles every deduction.
- **Breakdown banner** at the top of the Equipment desk: "M-0002 is out of service - ready in 3 days", with `Repair`, `Schedule maintenance` and `Book a contractor` actions.
- Primary flow: Shop > Machinery -> compare -> buy or lease -> machine card -> attach implement -> job preview -> run -> refuel/service -> auction.

## Data and server needs

- Project the dealer catalog into the client: `equipmentId`, name, kind, tier, hp, required hp, lead time, new/used/lease prices, capabilities, working width and speed. `get_machinery_status` already returns exactly this list (`machinery.ts:655-840`); add a typed `DealerMachineView` to `protocol.ts`.
- Extend `MachineView` with `equipmentId`, catalog `name`, `powerHp`, `tier`, `fuelBurnLPerHour`, `serviceIntervalHours` and `dailyWearPct`; most already exist server-side in `get_machinery_status`.
- Project `get_machinery_status` machine rows (hours until service, km until service, lease remaining days, sale quote, book value, cold-start risk, mud work hours) into a typed machinery desk view instead of reconstructing them in `machine-dossier.ts`.
- Add equipment, implement and attachment options to `buildEntityOptions` (`entity-options.ts:46-72`) so `equipmentId`, `implement_id` and `attachmentId` become pickers.
- Add named preview details for `buy_machine` and `lease_machine`: total cost, condition/hours at delivery, delivery date, NAV delta, and monthly payments.
- Add auction preview fields (hammer basis, commission, transport, relist, lien, net) from `equipmentDealerQuote`/auction settlement, and show them before listing.
- Feed the job preview from the existing dry-run of `start_work_order`, surfacing fuel needed, hours, wear and trafficability as named lines.
- No new route: `GET /api/sessions/:sessionId` already carries the context; keep seed redaction in `observation.ts#redactSeeds`.

## Accessibility

- Condition, fuel and hours are text values with units as well as gauges; warnings pair icon and text.
- Keyboard path: Shop -> compare -> purchase -> machine card -> implement picker -> job preview -> confirm, with focus returned to the machine card.
- Numbers are tabular so condition and cash count-ups do not shift layout; reduced motion removes needle sweeps but keeps every value.
- The compare table has real headers and a caption; the auction card's net line is not color-only.

## Player mental model and learnability

- **Prerequisites:** the student knows machinery costs money and that a tractor pulls implements.
- **Likely misconception:** more horsepower is always better, or a used machine is just a cheaper new one. The compare sheet and the condition/hours line must show the pairing and the tradeoff.
- **First success:** attach a 75 hp implement to the inherited tractor and complete one field job.
- **Teaching order:** what you already own -> acquisition options -> implement matching -> fuel and service rhythm -> breakdown and repair -> resale and auction.
- **Safe practice:** the compare sheet shows all three options before any cash moves, and the first guided job uses a forgiving field with a preview.
- **Mode clarity:** the advisor can warn about service and the copilot can draft a purchase for approval; in the AI cockpit the same calls are the model's, labelled with its autonomy, not the player's.

## Usability risks

- **Underestimating a used machine** - prevention: condition and hours are plain, with a "what this means" line and the repair quote available before purchase; recovery: the repair dialog and resale value are one click from the machine card.
- **Buying an over-tier implement** - prevention: the implement picker filters by hp and says why; recovery: the refusal names the required hp and links to the matching tractor.
- **Missing a service interval** - prevention: the card shows a countdown and a calibration chip; recovery: the warning names the consequences (overlap waste, uneven work) and opens the service form.
- **Trusting the auction hammer** - prevention: commission, transport, relist and lien are itemized before listing; recovery: the settlement reconciles every deduction against the net.
- **Trusting the purchase preview as a full cost** - prevention: the preview labels capital, decommission or lease payments separately and never sums a one-time cost with annual revenue in one running total; recovery: the Finance Desk shows cash and NAV after the fact.

## Emotional experience and pacing

- **Before:** anticipation of the first big purchase, tempered by the fact that a worn tractor is already yours.
- **During:** pride of ownership, then the small responsibilities of fuel, service and care.
- **After:** competence when a job finishes and the machine earns its keep.
- **Peak and ending:** the first successful field job is the peak; the resale or auction is the ending. Ownership should feel earned, not cute.

## Juice and feedback moments

- **Purchase confirm** (level 3 on the first purchase, level 2 after): the machine card slides into the holdings rail with its condition ring and hours while the cash line updates; reduced motion: card appears with final values; sound: opt-in low engine thrum.
- **Attach implement** (level 2): the implement settles into the hitch slot; reduced motion: instant swap; sound: opt-in mechanical clunk.
- **Breakdown** (level 1): a calm out-of-service banner with readiness days and a repair button; reduced motion: static banner; sound: none.

## Open questions

- Does the inherited tractor make a first purchase feel like an upgrade, a replacement or a second machine, and which framing is honest and satisfying?
- How much mechanical detail (hours, calibration, wear) can a student hold before ownership becomes maintenance?
- Should breakdowns be random events or consequences of visible wear and missed service?

## Acceptance criteria

- [ ] A student can acquire or lease a tractor and attach an implement without reading JSON or a catalog id.
- [ ] All three acquisition options show total cost, condition, availability and NAV before confirmation.
- [ ] The power ceiling is explained and enforced in the UI.
- [ ] Mud and frost warnings appear before a job starts, not only in a desk.
- [ ] A breakdown shows a recovery path and pauses work orders.
- [ ] Repair and auction previews show net cash and NAV before commitment.
- [ ] The machine's state survives save and year boundary.

## Core dependencies (out of scope)

- Used-machine condition, lead times and starting-fleet composition are server catalog values (`equipment.json:1003-1008`).
- Wear, breakdown hazard, fuel burn and service intervals are engine mechanics; the UI only shows them.
- Auction commission, transport and lien release are server-side settlement rules.
- Field-work pace being implement-governed rather than tractor-governed is a core simulation detail the UI can only reflect.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-08-equipment-fleet.md`):
  - dealer browser/compare
  - machine identity page
  - calibration state
- **Still open** (this report's own Gaps):
  - The fantasy is already spent: the starting fleet includes a used `utility_tractor_75` at 65% condition and 3,200 h (`equipment.json:1003-1008`; instantiated in `scenario.ts:590`). The game never frames it as "your inherited tractor", so a Shop pitch for a first tractor would be dishonest. - still open
  - No dealer browser: `shop-dialog.tsx:124-131` is a single "Buy machinery" button, and the Guided `buy_machine` dialog renders no fields at all because `equipmentId` is optional in the generated schema and optional inputs are hidden (`action-catalog.ts:411-417`; `deriveInputs` at `action-catalog.ts:1188-1266`). - _likely addressed - verify_ (wave: "dealer browser/compare")
  - Even in Manual, `equipmentId` is a free-text field: `buildEntityOptions` has machine ids but no equipment or implement options (`entity-options.ts:46-72`), so the player must already know the catalog id. - still open
  - The machine is named by catalog id. `machineView` sets `name: machine.equipmentId ?? machine.machineId` (`observation.ts:890`), so the fleet reads `utility_tractor_75`, not "Utility tractor (75 hp)". - still open
  - The power ceiling cannot be explained because the data is absent: `MachineView` has no `powerHp` or `tier`, and the implement is a text id. `powerCheck` only works when the machine record happens to report engine kW (`machine-dossier.ts:1057-1115`). - still open
  - There is no job preview in the action flow. Mud/frost/wind warnings appear only in the Equipment dossier for a field already linked to the machine (`equipment-desk.tsx:866-899`), not before a work order. - still open
  - Purchase has no NAV impact preview and no condition disclosure for used units, which mint at 58% condition and 2,000 h (`machinery.ts:1186-1199`; `USED_MACHINE_CONDITION` at `machinery.ts:692`). - still open
  - Auction is a blind action: the listing form has no machine picker in Guided (`action-catalog.ts:822-828`), and the "Auction check" shows dependent orders and fields but no hammer estimate, commission, transport, relist fee, lien or net (`equipment-desk.tsx:1281-1322`). - still open
  - Breakdown recovery is only a badge. `repairTimeDays` is shown, but there is no readiness countdown, no "Schedule maintenance" primary action and no contractor fallback in the panel. - still open
  - Calibration shows ages without judgement: the table prints days since each stamp (`equipment-desk.tsx:1010-1037`) but no overdue chip or consequence text, even though calibration is a real gate. - _likely addressed - verify_ (wave: "calibration state")
  - Machinery has no hints (`hints.ts:4-30`), no suggestions (`suggestions.ts:97-330`), no achievements (`achievements.ts:45-100`) and no tutorial beyond the generic plant/tend/harvest/sell loop (`tutorial.ts:82-120`). - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
