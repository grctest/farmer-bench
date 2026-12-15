# Weather damage to panels farmer - gameplay UX prompt

> Adapted from `prompts/environmental-prompts/43-weather-damage-to-panels-farmer.md`. Focus: the Guided Farm experience of a storm hitting structures you own - panels, buildings and the cold store - and the repair-or-replace decision that follows.

## Player fantasy

You built the array and the cold store with money you earned, and now the sky sends hail, a derecho, a blizzard. You want to walk the damage afterwards, see exactly what each structure lost in capacity and value, and decide with numbers whether to repair now, replace later, or leave it and carry the risk into the next storm.

## Goals

- **See the estate at a glance:** panel and building condition, energy capacity and asset value.
- **Believe the storm:** hail, derecho and blizzard occur with real intensity and are named when they hit.
- **Trace the damage:** a damaging event names the structure, the cause and what it lost.
- **Feel the NAV consequence:** structure damage lowers asset value, and the ledger shows the write-down instead of hiding it in a total.
- **Make a real decision:** repair quote against remaining value and capacity, with the replacement alternative beside it.
- **Recover visibly:** a repair restores capacity and value, and the receipt reconciles the quote.
- **Learn resilience:** the season recap compares repaired, replaced and neglected assets.

## Where it appears

- **Guided Farm:** the Structures desk - an asset list with condition bars, capacity and value; a storm outlook strip; a hail swath overlay on the farm map; a damage report card per event; the repair dialog; and the NAV ledger. The damage report and repair dialog carry the depth.
- **Manual:** `get_enterprise_status` and the structure forms; condition, capacity and value are fields with units.
- **AI cockpit:** the damaging event call, the structure state delta, the repair order and the NAV write-down.

## Core loop

1. **Notice** the storm outlook band and the structures most exposed on the map.
2. **Choose** what to inspect first when the event lands - the asset list sorts by damage.
3. **Confirm** a repair after a preview of cost, downtime, capacity restored and value restored.
4. **See** the receipt post and the NAV ledger update with the repair and the remaining damage.
5. **Plan** the next storm season: replace, insure where the engine supports it, or accept the risk.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Inspect structures | Structures desk | Asset filter | Condition, capacity and value per asset |
| Read the storm outlook | Weather strip | - | Hazard band with its uncertainty |
| Assess a damage event | Damage card | Event | Cause, asset, capacity lost, value lost |
| Compare repair and replace | Repair dialog | Asset | Quote, remaining value, replacement line |
| Order a repair | Repair dialog > Confirm | Asset, crew | Work order with downtime and resume list |
| Read the NAV ledger | Ledger tab | - | Damage write-downs and repair postings |
| Review the season | Season recap | - | Resilience of the estate over the year |

- The asset field is a picker listing each structure with condition, capacity and value, grouped Repairable / At full condition, and the crew field shows shifts and availability with disabled reasons.
- The repair dialog shows quote, downtime, capacity restored and value restored as one bounded summary; a quote that has expired disables Confirm with the reason and a Re-quote button instead of a silent failure.
- The asset filter is a select (all, damaged, in swath, most valuable), so eight or more structures never become a wall of cards.

## Screens and panels

- **Asset list:** one card per panel array, building or cold store with condition, capacity, value and a damage pin; sortable by "most damaged" and "most valuable".
- **Hail swath overlay:** the storm footprint on the map with the assets inside it highlighted, plus a text list of the same assets for anyone who cannot read the map.
- **Damage report card:** the event, the asset, the cause, capacity lost, value lost, and a plain line for what was and was not damaged.
- **Repair dialog:** quote, downtime, capacity restored, value restored, the crew that will do it, and the replacement price for comparison.
- **NAV ledger:** each write-down and repair posting as its own line with a link back to the asset.
- **Empty state:** "No structural damage this season. The next storm's outlook is on the weather strip - check the assets inside the swath first."

## Feedback and consequences

- **Before commitment:** the storm outlook as a band, the repair quote, what the repair restores and what it does not, and the replacement alternative.
- **After commitment:** the repair receipt, the capacity change and the NAV line; a journal entry naming asset and cause.
- **Warnings:** an asset below a condition threshold, a storm swath crossing a high-value structure, a repair quote that has expired.
- **Never hide:** that the outlook is uncertain, that a hail event may have damaged crops without registering structural damage, or that a repair quote is an estimate until it posts.
- **The deal is visible before commitment:** the repair dialog lines up the quote, the downtime, the capacity and value it restores, and the replacement price side by side before Confirm.
- **In-dialog receipt:** the repair receipt is a stage in the same dialog - quote versus posted, capacity and NAV lines - with a link to the journal entry, so the reconciliation happens where the decision was made.

## Progression and unlocks

- **New player:** one panel array and one shed; a single storm and one repair teach the loop.
- **Mid game:** the cold store joins, with flood protection and service factors that change the risk.
- **Later:** a portfolio of assets, a NAV ledger with history, and a season recap that prices resilience.

## Failure and recovery

- "The damage assessment is not available until the storm passes." -> The card waits with the reason and the expected time.
- "This repair quote expired while the crew was busy." -> Re-quote from the dialog, with the old price shown for comparison.
- "The engine has no resale value for this asset." -> Show "Value unavailable" and the capacity figure only, never a guessed NAV.
- "Hail was registered on the field but no structure damage was recorded." -> Say exactly that; never draw a dent the engine did not settle.

## Workers and automation

- A repair is a work order with a crew, a duration and a resume list; the asset card shows who is assigned and what waits behind the repair.
- Storm standby can pause non-critical work, and the pause names the storm and the assets at risk.
- The crew panel never lets two repairs silently claim the same crew.

## Accessibility and comfort

- Keyboard path: asset list -> damage card -> repair dialog -> confirm, with focus restored to the asset on close.
- Damage is icon, text and number, never a red pin alone; the map has a list equivalent.
- Currency and capacity carry units and tabular figures; estimates are styled differently from posted values.
- Reduced motion: the storm overlay appears statically with a short highlight; no screen shake.
- Plain copy: "capacity", "NAV" and "write-down" are explained on first use.
- Escape closes the repair dialog before Confirm, focus returns to the asset card, and the receipt is announced as a live region after posting.
- At 360 px the asset list is one column with the condition, capacity and value stacked under the name, no horizontal overflow, and each asset's accessible name includes its condition word matching the visible badge (axe serious/critical clean).

## Player mental model and learnability

- **Prerequisites:** Structures produce capacity and hold value, and storms can damage both.
- **Likely misconception:** "NAV only changes when I buy or sell." The damage card exists to show that a storm can quietly lower value, and the ledger shows the write-down as its own line.
- **First success:** repairing one hail-dented array and watching both the capacity bar and the NAV line recover.
- **Teaching order:** condition -> storm -> damage -> capacity -> NAV -> repair.
- **Safe practice:** a practice storm on a small asset; the repair is previewed and cancelable.

## Usability risks

- **A NAV drop is mistaken for a market move** - prevention: each write-down is attributed to an event on the ledger; recovery: the season recap separates storm losses from price changes.
- **The repair quote is trusted but the posting differs** - prevention: quote before, receipt after, same line items; recovery: open the receipt from the journal.
- **The hail swath is unreadable on the map** - prevention: a text list of affected assets beside the overlay; recovery: the asset list filter "in swath".
- **Capacity and value are confused** - prevention: two labelled figures with units on every asset card; recovery: the repair dialog shows what each fix restores.
- **An absent value reads as zero** - prevention: "Value unavailable" with the reason is shown where the engine has no resale value, and NAV totals mark the asset as excluded; recovery: the capacity figure still stands.
- **A storm damages crops and the estate is assumed hit** - prevention: the damage card lists only structures with a registered loss and says plainly when none was recorded; recovery: the asset list filter confirms what is actually damaged.

## Emotional experience and pacing

- **Before:** pride in a built estate and mild storm-season watchfulness.
- **During:** the storm passes, then focused inspection - sorting, reading, comparing.
- **After:** resolve: repaired, replaced, or accepted with the risk named.
- **Peak and ending:** the peak is the repair receipt restoring capacity and NAV together; the ending is the season resilience summary. Remove mystery deductions - every loss names its storm.

## Juice and feedback moments

- **Storm hits the estate** (level 2): the damage pins appear with a single grounded rumble and the asset list re-sorts; reduced motion: static pins and list; sound: a distant storm bed, opt-in.
- **Repair completes** (level 3): the condition bar fills to the settled value and the NAV line ticks up; reduced motion: final values; sound: one warm mechanical finish, opt-in.
- **NAV write-down posts** (level 2): the ledger line lands with the event tag and the new total counting down; reduced motion: final total; sound: none.

## Open questions

- Is insurance a player-facing choice, and if so how is a claim shown without implying the engine has one?
- How granular should asset condition be before the estate becomes a spreadsheet?
- Should a storm ever be survivable with zero damage, to keep hope in the loop?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Asset condition, capacity and value are visible before the next storm.
- [ ] A damage event names its cause, asset, capacity lost and value lost.
- [ ] A repair previews cost, downtime and what it restores, and its receipt reconciles.
- [ ] The hail swath can be read as a list, not only a map.
- [ ] An event with no registered structural damage says so plainly.
- [ ] No raw tool name, JSON or asset id appears on a player surface; the repair dialog shows quote, downtime and restored capacity/value before commitment and ends in a reconciling receipt.
- [ ] Capacity, value and currency are unit-labelled with tabular figures, the storm outlook carries its uncertainty, and an unpublished value is "unavailable", never a guess.
- [ ] The asset and crew pickers carry context and disabled reasons, and an expired quote is explained with a re-quote path.
- [ ] The asset list and repair dialog have no horizontal overflow at 360 px and pass axe with no serious/critical violations.
- [ ] A test names the behaviour: a repair raises capacity and NAV by the posted amounts, and the hail swath's text list matches the highlighted map assets.

## Core dependencies (out of scope)

- Extreme calibration and storm event generation are engine-owned; the UI shows the band and the named event.
- Hail damage, event settlement, structure condition and NAV write-downs are engine authority; the UI attributes and displays them.
- Whether a hail swath reaches panels as well as crops is engine work; until it does, the UI must not imply a panel was hit.
- Repair pricing and posting are engine-owned; the UI reconciles the quote against the receipt.
- Any value the engine does not publish keeps an honest unavailable state with a reason.
