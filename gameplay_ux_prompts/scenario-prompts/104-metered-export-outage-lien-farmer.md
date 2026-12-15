# Metered-export-outage-lien farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/104-metered-export-outage-lien-farmer.md`. Focus: the Guided Farm experience of keeping a farm alive through a multi-day grid outage while the power-export asset is pledged as loan collateral.

## Player fantasy

You are the one who keeps the farm running when the grid goes dark. The meter is honest, the generator carries the critical load, and the bank's lien cannot quietly swallow your export money. You want to feel the tension of a storm arriving, the calm of a checklist that works, and the relief of a settlement that posts exactly once.

## Goals

- **Read the meter honestly**: see surplus kWh as the engine measures them, with no editable price or quantity.
- **Prepare before the outage**: know the generator's kW, fuel hours, transfer switch and which critical loads depend on it.
- **Keep critical load alive**: pumps, ventilation, milking and cold storage must not stop on an outage night.
- **Understand the lien**: see which asset is pledged, to which loan, and exactly what releases it.
- **Settle once**: one metered export settlement posts cash after the outage.
- **Value the asset once**: the same asset appears once in the ordinary NAV and once in the forced-liquidation basis - not twice.

## Where it appears

- **Guided Farm:** a Power desk on the farmstead map with a grid status header, an export meter, an outage incident card, a critical-load list, a generator card, a lien chip on the export asset and a settlement receipt; suggestion cards before a forecast outage; journal and inbox lines for every outage, refusal and settlement.
- **Manual:** the operations, infrastructure and finance tool groups - report an outage, refuel, settle export, pay down the loan, release the lien - with asset pickers instead of free-text ids; brief here.
- **AI cockpit:** a power view listing outage calls, generator starts, settlement attempts and every rejected call with its code; brief here.

## Core loop

1. **Notice** the header: grid up or down, days remaining, generator reserve hours, export meter and any lien chip.
2. **Choose** the next honest action: refuel, start the transfer, shed a non-critical load, settle export, or pay the loan.
3. **Confirm** a preview that names fuel cost, hours gained, load covered and revenue at stake.
4. **See** the outage card count down, the reserve drain, the meter pause seeds and the settlement receipt post.
5. **Plan** the next outage: more fuel, a transfer switch, a smaller critical load, or a paid-off lien.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read power status | Power desk > Header | - | Grid state, outage days, generator kW, fuel hours, critical load and lien |
| Read the export meter | Power desk > Meter | - | Surplus kWh measured by the engine; price and quantity are not editable |
| Acknowledge an outage | Outage card > Open | - | Opens the incident with cause, expected days and affected systems |
| Start auto-transfer | Generator card > Transfer | - | Moves critical load to the generator if the transfer asset exists |
| Refuel the generator | Generator card > Refuel | Litres | Posts fuel cost and raises reserve hours at the current load |
| Shed a load | Critical-load list > Shed | Load | Lowers draw to extend reserve; the consequence is named first |
| Settle export | Power desk > Settle | - | Posts one metered settlement, or refuses with the lien reason |
| Pay down the loan | Lien card > Pay | Amount | Reduces principal; the lien releases only when the loan is settled |
| Release the lien | Lien card > Release | Loan id | Clears the pledge after payoff; the settlement becomes available |
| Inspect the asset basis | Lien card > NAV basis | - | Ordinary value and forced-liquidation value for the same asset |

- **Refuel, shed and payoff controls:** litres is a whole number bounded by the tank and by the cash on hand, defaulting to what restores 12 hours of reserve at the current load; the shed list is a picker sorted by consequence; the loan is a picker ("Loan L-12 - solar site"), never a typed id, and the payoff amount defaults to the full balance with a partial option that shows the interest saved.

## Screens and panels

- **Power header (always visible):** grid icon with "Grid up" or "Outage - day 2 of 4", reserve hours at current load, export meter reading and a lien chip when pledged.
- **Outage card:** cause, expected duration, affected systems, the next enabling action and a calm countdown; it never disappears into a toast.
- **Export meter:** surplus kWh, the settled rate, the last settlement date and a clear note "metered by the engine - you cannot set the price".
- **Critical-load list:** each load with its kW, whether it is covered, and what stops if it is shed; sorted by consequence.
- **Generator card:** kW rating, fuel litres, hours at current load, transfer-switch status (installed or not), condition and refuel action.
- **Lien card:** loan id, principal, asset pledged, release conditions, and a link to the payoff action.
- **Settlement receipt:** meter start and end, surplus kWh, rate, gross, any fee, net cash and the meter reset.
- **Empty state:** "No export asset yet. A solar or wind site and an interconnection are needed before the meter can run."

## Feedback and consequences

- **Before commitment:** fuel cost and hours gained, load coverage after the change, export revenue at stake (an estimate while the outage lasts), and the exact lien condition.
- **After commitment:** fuel and cash postings, reserve hours, the outage card state and a settlement receipt with the settled kWh and cash.
- **Warnings:** reserve below 12 hours, a critical load uncovered, fuel delivery lead time, the lien blocking settlement, an outage longer than expected.
- **Never hide:** why a settlement was refused, which asset is pledged, or that an export figure is an estimate until the meter settles.
- **Always separate:** the projected export revenue during the outage from the settled receipt afterwards.

- **Deal before commitment:** the refuel preview shows litres x price, hours gained at current load, and cash before -> after beside the reserve line; the settlement button reads "Settle 1,240 kWh at $0.11 - net $136.40" or is disabled with the lien reason on its face.
- **In-dialog receipt:** the settlement receipt stays in the dialog - meter start and end, surplus kWh, rate, gross, fee, net and the meter reset - with a "View the journal entry" link; it is the only settled number on the desk.

## Progression and unlocks

- **New player:** the grid, one critical load and the outage card.
- **First upgrade:** a generator, then the automatic transfer switch.
- **Mid game:** an export asset and its meter; the first settlement.
- **Late game:** a loan secured on the export asset, the lien lesson, payoff and release.
- **Resilience grows by coverage, not by complexity:** each new asset answers a named failure.

## Failure and recovery

- "Export settlement is blocked: the export asset is pledged as collateral for loan L-12. Pay it off or release the lien." -> lien card.
- "The generator has no automatic transfer switch. Critical loads will stop unless you start it manually." -> buy or install the transfer.
- "Fuel reserve is 4 hours at current load, and this outage may last 3 days." -> refuel or shed a load.
- "The outage notice is stale and no longer matches the grid state." -> refresh the power status.
- "This settlement already posted for this meter period." -> the receipt is in the journal.
- Every refusal stays in the journal with a plain-language code and the next valid action.

## Workers and automation

- Generator checks and refuels are work orders: the Power desk shows who is assigned, the hours needed and what is skipped when nobody is free.
- The automatic transfer switch is an automation asset with condition and a manual fallback; a failed switch is visible before the next outage.
- Fuel delivery is a standing order with a lead time; a low reserve warning appears before the delivery date, not after.

## Accessibility and comfort

- Full keyboard path: header -> outage card -> generator -> refuel -> confirm, with focus trapped and restored.
- No color-only state: grid, outage, covered load and lien each carry an icon and a word.
- Units everywhere: kW, kWh, hours, litres and dollars, with tabular figures.
- The outage countdown also reads as text ("2 days remaining, about 18 hours of reserve").
- Reduced motion removes the gauge drain animation; the reserve number is final.
- 8th-grade copy; "lien", "surplus", "critical load" and "forced liquidation" are explained on first use.

- At 360 px the power header, critical-load list and settlement receipt are single column with no horizontal overflow; the refuel stepper and the shed controls are 44 px targets.
- Axe reports no serious or critical violations with the Power desk and the refuel dialog open; the meter reading and reserve hours have accessible names that include their units, and the lien chip is an icon plus a word.

## Player mental model and learnability

- **Prerequisites:** the student knows machines need power and that a backup needs fuel.
- **Likely misconception:** that an outage only stops lights, or that the export meter pays whatever the player asks. The critical-load list and the read-only meter correct both.
- **First success:** carrying the critical load through one outage night.
- **Teaching order:** read the header, refuel, survive a short outage, settle export, then meet the lien and release it.
- **Safe practice:** practice mode with a simulated outage and a short meter period; refuels are reversible only by the fuel already burned, which the preview states.

## Usability risks

- **The meter is assumed to accept a price** - prevention: the meter shows a fixed settled rate and no price field; recovery: the receipt explains the rate basis.
- **The lien block reads as a bug** - prevention: the settlement button says "blocked by lien L-12" and links to release; recovery: the lien card names the payoff action.
- **Generator reserve is assumed infinite** - prevention: reserve hours for the current load are always visible with a low-fuel state; recovery: refuel or shed is one click away.
- **Trust risk - an outage-time export estimate is remembered as cash** - prevention: estimates are tagged and the receipt is the only settled number; recovery: the journal compares estimate and settlement.

- **The settlement button is disabled with no visible reason** - prevention: it reads "Blocked by lien L-12 - pay off or release" and links to the lien card; recovery: the lien card keeps the release path after the dialog closes.
- **The projected export revenue is remembered as settled cash** - prevention: the estimate is labelled with its period and styled apart from the receipt, which is the only solid number; recovery: the journal shows the estimate and the settlement side by side.

## Emotional experience and pacing

- **Before:** quiet confidence in a system you have checked.
- **During:** controlled alertness as the grid drops and the reserve drains.
- **After:** relief when the load holds; urgency when it does not.
- **Peak and ending:** the peak is the outage ending with the meter settling; the ending is the lien released and the asset fully yours. Remove panic: every number has a cause and an action.

## Juice and feedback moments

- **Grid drops** (level 2): the header turns to outage with cause and expected days; reduced motion: static header; sound: one low tone, opt-in.
- **Transfer switch engages** (level 2): the critical-load rows turn covered one by one; reduced motion: rows change at once; sound: a single relay click, opt-in.
- **Settlement posts** (level 3): the meter rows settle and the net cash counts to its final value; reduced motion: final receipt; sound: a soft meter stop, opt-in.
- **Lien releases** (level 3): the chip leaves the asset and the loan line reads zero; reduced motion: static final state; sound: quiet completion, opt-in.

## Open questions

- Should outages be random, seasonal or forecast-driven - and how much warning is fair?
- How much electrical detail is teachable before the Power desk becomes a wiring diagram?
- Should the lien be avoidable entirely, or is it the central lesson of this persona?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The export meter shows engine-measured kWh and offers no price or quantity input.
- [ ] The outage card shows cause, expected days, covered load and the next enabling action.
- [ ] A pledged export asset blocks settlement and names the release path.
- [ ] Generator reserve hours and critical-load coverage are visible before an outage night.
- [ ] One settlement posts per meter period, and the receipt is inspectable.
- [ ] The pledged asset is valued once in each NAV basis, with no double count.
- [ ] Any value the engine does not publish shows "unavailable", never a guess.

- [ ] No tool name, JSON or meter id on a player surface; the lien reads "Loan L-12 on the solar site", not an internal identifier.
- [ ] Every number is bounded and unit-labelled: litres within the tank and the cash, kW, kWh, hours and dollars, with the 12-hour reserve default and no editable price.
- [ ] The deal is visible before commitment: fuel cost and hours gained, or kWh x settled rate and net cash, before confirming.
- [ ] Settlement ends in an in-dialog receipt and cannot post twice for one meter period.
- [ ] 360 px has no horizontal overflow and axe is clean on the Power desk; a test names the lien block and the single settlement.

## Core dependencies (out of scope)

- Power generation, load, fuel burn and outage events are engine rules; the UI displays their state and never recomputes them.
- Metered export quantity, rate and settlement are engine authority; the UI shows the receipt.
- The lien guard, payoff and release are engine and finance authority; the UI explains the block and the release path.
- NAV, forced-liquidation haircuts and asset valuation are engine authority; the UI shows both bases.
