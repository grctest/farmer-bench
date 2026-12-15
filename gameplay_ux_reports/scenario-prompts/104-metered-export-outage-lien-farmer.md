# Metered export under outage and lien - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/104-metered-export-outage-lien-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the power seam is published and rendered with grid state, outage days, generator fuel, reserve hours, transfer switch and paused automation (`power-panel.tsx:124-265`), and the export meter appears in the Water & Energy desk with a Settle export verb (`water-desk.tsx:1369-1424`), but there is no outage incident card, no critical-load list, no refuel or shed verbs in Guided Farm, no lien on the export asset, and no settlement receipt.

## What the prompt asks for

- Read the meter honestly: surplus kWh as the engine measures it, with no editable price or quantity.
- Prepare before the outage: generator kW, fuel hours, transfer switch, and which critical loads depend on it.
- Keep critical load alive: pumps, ventilation, milking and cold storage must not stop on an outage night.
- Understand the lien: which asset is pledged, to which loan, and exactly what releases it.
- Settle once: one metered export settlement posts cash after the outage.
- Value the asset once: the same asset appears once in ordinary NAV and once in the forced-liquidation basis - never twice.
- Screen furniture: a Power desk with a grid header, export meter, outage card, critical-load list, generator card, lien chip and settlement receipt.
- Accessibility: keyboard path, non-colour state, units everywhere, a text outage countdown, reduced motion and first-use explanations of lien, surplus, critical load and forced liquidation.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Power header: grid state, outage days, reserve, lien chip | partial | partial | partial | Grid badge, cause, days remaining, fuel, kW, load, reserve hours, transfer switch, paused automation (`power-panel.tsx:157-249`); a one-line summary on the farm header (`farm-summary.tsx:344-362`); no lien chip |
| Export meter, read-only | partial | partial | n/a | Metered kWh, tariff and credit with a Settle export button (`water-desk.tsx:1369-1424`); `desks.sales.energyExport` is `unknown` on the wire (`protocol.ts:1417`) and parsed defensively |
| Outage incident card with cause, expected days, affected systems, next action | partial | partial | no | Grid line plus "N day(s) remaining" and pause badges (`power-panel.tsx:159-249`); no affected-systems list and no next enabling action |
| Critical-load list with kW, covered, and what stops if shed | no | no | no | `pausedAutomation` lists automation assets only (`power-plan.ts:56-83`, `power-panel.tsx:230-249`); pumps, milking and cold storage are not in the seam |
| Generator card: kW, fuel, hours at load, transfer switch, condition | partial | partial | no | Capacity, fuel, reserve hours and switch state (`power-panel.tsx:173-194`); no condition and no refuel control in Guided Farm |
| Refuel with a preview (litres x price, hours gained) | no | partial | no | `PowerSeamBlock` looks for a `refuel_generator` action (`power-panel.tsx:145-150`) but the action catalog defines no such verb (`action-catalog.ts` has only machine `refuel` at `:1520-1525`), so the button never renders; the tool exists in the engine (`src/farmbench/tools/registry/infrastructure.ts:759-771`) |
| Shed a load to extend reserve | no | no | no | No shed verb anywhere in `src/_astro` |
| Lien card: loan, principal, asset pledged, release path | partial | partial | no | Pledged grain lots with lien state and a Pay off button (`finance-desk.tsx:283-345`); borrowing-base lien status (`:1104-1160`); no energy asset and no lien chip |
| Settlement receipt: meter start/end, kWh, rate, fee, net, reset | partial | partial | no | The generic receipt prints up to four `*Cents` lines (`action-dialog.tsx:902-934`); the engine returns kWh, tariff, credit and last export day (`src/farmbench/engine/power-system.ts:634-700`) but no receipt is kept on the desk |
| Settle once per meter period | partial | partial | no | Engine once-key and `ALREADY_SETTLED` refusal (`power-system.ts:619-700`); the UI does not show the period or the prior settlement |
| Grid-down refusal explained on the button | partial | partial | no | A note says settlement is refused until power returns (`water-desk.tsx:1402-1408`); the button is not disabled or relabelled with the reason |
| Two NAV bases for the same asset | no | no | no | Ordinary NAV buckets in the finance desk (`finance-desk.tsx:754-757`, `:1307-1310`); `navBasis` exists only on the run summary (`protocol.ts:167-168`), never in the farm UI |
| Empty state that teaches | partial | n/a | n/a | Energy sites empty state points at the Shop or specialist tools (`water-desk.tsx:1288-1292`); no export-asset empty state |

Legend: yes = reachable and complete for the requirement; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode does not have that surface.

## Gaps

- The outage is a line of text, not an incident: no card that stays until resolution with cause, expected days, affected systems and the next enabling action.
- Refuel and report-outage buttons are dead code in Guided Farm: the panel searches for actions the catalog never builds (`power-panel.tsx:145-150`), so the player cannot act from the card even though the engine tools exist.
- There is no critical-load concept in the seam: `pausedAutomation` is about automation assets, not the pump, parlour or cooler the prompt is protecting.
- No shed verb, so extending reserve by lowering draw is a Manual-tool-only idea the player never sees.
- The export meter is an untyped blob (`protocol.ts:1417`); the desk can only show what a regex happens to find, and there is no "metered by the engine - you cannot set the price" statement or a rate basis.
- Grid-down is a paragraph, not a button state: the Settle button can still be pressed into a `GRID_DOWN` refusal.
- No lien chip on the export asset, no release path beside the meter, and no card that puts the ordinary value and the forced-liquidation value side by side.
- No settlement receipt is retained on the desk; after the dialog closes, the only trace is the journal, and the meter-period identity is not visible.
- No power suggestion card before a forecast outage, and no tutorial step mentions the generator or the meter.
- The glossary explains standby generator, transfer switch and lien (`glossary.ts:455-460`, `:525-537`), but not surplus, critical load or forced liquidation.

## Proposed UX

- **Power desk header:** grid icon with "Grid up" or "Outage - day 2 of 4", reserve hours at current load, export meter reading, and a lien chip "Loan L-12" when the asset is pledged - each with icon plus word, never colour alone.
- **Outage card:** cause, expected duration, affected systems (with the critical-load list), a calm countdown, and one primary action ("Refuel generator" or "Shed a load"). It never collapses into a toast.
- **Critical-load list:** each load with kW, covered/uncovered, and what stops if shed, sorted by consequence; a shed action with the consequence named first.
- **Generator card:** kW, fuel litres, hours at load, transfer-switch state, condition, and a Refuel button whose stepper defaults to restoring 12 hours and shows litres x price, hours gained and cash before -> after.
- **Export meter:** metered kWh, settled rate, last settlement date, and the sentence "metered by the engine - you cannot set the price", with the rate basis in a details row.
- **Lien card:** loan id and label, principal, asset pledged, release conditions, payoff with the interest saved on a partial payment, and a NAV basis toggle showing ordinary value and forced-liquidation value for the same asset, each marked settled.
- **Settlement receipt:** meter start and end, surplus kWh, rate, gross, fee, net and the meter reset, retained on the desk with a journal link; it is the only settled number on the surface.
- **Primary flow:** header -> outage card -> refuel or shed -> confirm -> reserve updates -> outage ends -> settle export -> receipt -> lien card -> payoff -> release -> meter available again.

## Data and server needs

- Type `energyExport` in `DeskViews` instead of `unknown` (`protocol.ts:1417`), carrying meter kWh, tariff, credit, last settlement day and sequence.
- Add the critical-load list and shed actions to the power seam (`InfrastructurePowerView`, `protocol.ts:2039-2058`), or state that the engine does not model them.
- Add `refuel_generator` and `report_grid_outage` to the game action catalog so the existing panel buttons resolve (`action-catalog.ts` DEFINITIONS; engine tools at `infrastructure.ts:759` and `operations.ts:901`).
- Publish the lien link for an export asset (asset id, loan id, principal, release condition) and both NAV bases for that asset.
- Return a settlement receipt row from `settle_power_export` that the desk can persist and re-read (`power-system.ts:634-700` already returns the fields).
- Keep `redactSeeds`; kWh, litres, hours and cents must survive redaction.

## Accessibility

- Keyboard path: map/header -> Power card -> outage card -> refuel -> confirm -> receipt, with focus trapped and restored.
- No colour-only state: grid, outage, covered load and lien each carry an icon and a word; `RiskBadge` at `power-panel.tsx:160` is already paired with text.
- Units everywhere with tabular figures: kW, kWh, hours, litres, dollars; the reserve gauge already prints its number (`power-panel.tsx:214-228`).
- The outage countdown also reads as text: "2 days remaining, about 18 hours of reserve".
- Reduced motion removes the gauge drain; the reserve number is final.
- 360 px: header, critical-load list and receipt in one column, with the refuel stepper and shed controls as 44 px targets.
- 8th-grade copy; lien, surplus, critical load and forced liquidation are explained on first use.

## Player mental model and learnability

- **Prerequisites:** machines need power, a backup needs fuel, and a diesel generator does not reconnect an islanded grid.
- **Likely misconception:** an outage only stops lights, or the export meter pays whatever the player asks. The critical-load list and the read-only meter correct both.
- **First success:** carrying the critical load through one outage night.
- **Teaching order:** read the header -> refuel -> survive a short outage -> settle export -> meet the lien -> release it.
- **Safe practice:** practice mode with a simulated outage and a short meter period; a refuel is only reversible by the fuel already burned, which the preview states.

## Usability risks

- **The meter is assumed to accept a price** - prevention: fixed settled rate, no price field, and the sentence about engine metering; recovery: the receipt explains the rate basis.
- **The lien block reads as a bug** - prevention: the settlement button says "Blocked by lien L-12 - pay off or release" and links to the lien card; recovery: the lien card keeps the release path.
- **Generator reserve is assumed infinite** - prevention: hours at current load always visible with a low-fuel state; recovery: refuel or shed is one click away.
- **Trust risk: an outage-time export estimate is remembered as cash** - prevention: the estimate is tagged with its period and styled apart from the receipt; recovery: the journal shows the estimate and the settlement side by side.
- **The settlement button is disabled with no visible reason** - prevention: it carries the reason on its face and links to the fix; recovery: the reason stays on the card after the dialog closes.
- **A missing reading is read as zero** - prevention: "not published" with the reason instead of 0 kW or 0 L; recovery: the header names which value is unavailable and what to check.

## Emotional experience and pacing

- **Before:** quiet confidence in a system you have checked.
- **During:** controlled alertness as the grid drops and the reserve drains.
- **After:** relief when the load holds; urgency when it does not.
- **Peak and ending:** the outage ending with the meter settling is the peak; the lien released and the asset fully yours is the ending. Remove panic - every number has a cause and an action.

## Juice and feedback moments

- **Grid drops** (level 2): the header flips to outage with cause and expected days, and the critical-load rows dim in sequence; reduced motion: static header; sound: one low tone, opt-in.
- **Transfer switch engages** (level 2): the covered rows turn covered one by one; reduced motion: rows change at once; sound: a single relay click, opt-in.
- **Settlement posts** (level 3): the meter rows settle and the net counts to its final value; reduced motion: final receipt; sound: a soft meter stop, opt-in.
- **Lien releases** (level 3): the chip leaves the asset and the loan line reads zero; reduced motion: static final state; sound: quiet completion, opt-in.

## Open questions

- Should outages be random, seasonal or forecast-driven - and how much warning is fair?
- How much electrical detail is teachable before the Power desk becomes a wiring diagram?
- Should the lien be avoidable entirely, or is it the central lesson of this persona?
- Is the export meter's settled rate the right place to teach net metering, or does it belong in the market desk?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The export meter shows engine-measured kWh and offers no price or quantity input.
- [ ] The outage card shows cause, expected days, covered load and the next enabling action.
- [ ] Refuel and shed are reachable in Guided Farm and their buttons are never dead.
- [ ] A pledged export asset blocks settlement and names the release path.
- [ ] Generator reserve hours and critical-load coverage are visible before an outage night.
- [ ] One settlement posts per meter period, and the receipt is inspectable afterwards.
- [ ] The pledged asset is valued once in each NAV basis, with no double count.
- [ ] Any value the engine does not publish shows "unavailable", never a guess.
- [ ] No tool name, JSON or meter id on a player surface; the lien reads "Loan L-12 on the solar site".
- [ ] Every number is bounded and unit-labelled, with the 12-hour reserve default and no editable price.
- [ ] 360 px has no horizontal overflow and axe is clean on the Power desk.
- [ ] A test names the lien block and the single settlement.

## Core dependencies (out of scope)

- Power generation, load, fuel burn and outage events are engine rules (`src/farmbench/engine/power-system.ts`); the UI displays their state and never recomputes them.
- Metered export quantity, rate and settlement are engine authority; the UI shows the receipt.
- The lien guard, payoff and release are engine and finance authority; the UI explains the block and the release path.
- NAV, forced-liquidation haircuts and asset valuation are engine authority; the UI shows both bases.
