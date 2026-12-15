# Storage, drying and sale-grade chain - gameplay UX prompt

> Adapted from `prompts/plan-prompt/seams-05-storage-drying-sale-grade-single-gate.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

"Harvest came in wet, but I can handle it." The player fills a bin, watches moisture and temperature, runs the dryer, sees the grade improve, and knows that every buyer will price the lot exactly as the bin says - because a heating lot is quarantined everywhere until it is fixed.

## Goals

- Make the postharvest chain legible: harvest moisture → bin → aeration/drying → persisted grade → every sale outlet.
- Show one truth per lot: moisture, temperature, grade and estimated value come from the lot, not from a buyer's optimistic label.
- Teach bin mixing honestly: adding a wet lot to a dry bin spreads moisture across the resident grain, and the preview shows the resulting blend before committing.
- Charge drying fuel and time once, with a bounded moisture reduction and a clear cost preview.
- Gate a heating or unsafe lot at every outlet - spot, elevator, contract - with the same message and the same fix.
- Reconcile the lot with NAV once, through decay and drying costs.

## Where it appears

- **Guided Farm:** a Storage card in Holdings with bin fill and risk; a Harvest hand-off card ("12% too wet for safe storage"); a "Dry this lot" suggestion; a sale warning when a lot is heating.
- **Manual:** Inventory → Storage hub; bin and lot detail; aeration and drying tools; the elevator/spot sale screens with a shared grade badge; the settlement ticket.
- **AI cockpit:** the trace shows the model reading lot moisture, choosing to dry, paying fuel, then selling at the persisted grade - or being refused at a second outlet with the same reason.

## Core loop

1. **Notice** - after harvest the lot card shows moisture, temperature, grade and a risk chip ("heating", "too wet", "stable").
2. **Assess** - open the lot: moisture %, test weight, grade, days in storage, value estimate, and what decay is doing each night.
3. **Choose** - move to a bin, aerate, dry, mix or sell. Each option previews its effect and cost.
4. **Confirm** - drying shows fuel, time, cost and the projected moisture and grade; mixing shows the blended moisture.
5. **See** - the lot updates; the grade badge changes everywhere at once; the ledger records the drying cost.
6. **Sell** - every outlet shows the same grade and moisture, and the settlement ticket itemises the price, discounts and net.
7. **Repeat** - a second drying pass cannot double-charge, and a wet lot mixed once stays accounted for.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Move lot to bin | Storage hub | Lot, bin | Bin occupancy updated; mixing preview if occupied |
| Aerate bin | Bin card | Bin, duration | Temperature/risk reduced per night rules |
| Dry lot | Lot card → "Dry" | Target moisture, confirmation | Fuel and time charged once; bounded moisture reduction |
| Mix lots | Bin card | Incoming lot | Blended moisture preview, then commit |
| Sell lot | Sale screen | Outlet, quantity | Settlement at persisted grade and moisture |
| View ticket | Sale receipt | None | Price, moisture dockage, grade discount, net |
| View NAV | Holdings → NAV | None | Stored lot and equipment values counted once |
| Set drying target | Drying dialog | Target moisture in %, bounded between the achievable minimum and the lot's current moisture, defaulted to the safe-storage value, with a live fuel and cost readout | Projected grade and cost update before confirm |

## Screens and panels

- **Storage hub:** bin cards with fill %, crop, average moisture, temperature trend, grade, risk chip and estimated value; a total stored value header.
- **Lot detail:** crop, quantity, unit, moisture, test weight, grade, days stored, temperature history, and the risk explanation.
- **Drying dialog:** current moisture → target moisture, estimated fuel, time, cost, the bounded reduction note, and a projected grade.
- **Mixing preview:** resident lots, incoming lot, weighted resulting moisture, and the value effect.
- **Sale screen grade badge:** one badge, identical across spot, elevator and contract screens, with "source: stored lot" and a tooltip explaining the grade.
- **Settlement ticket:** gross quantity, moisture dockage, grade discount, handling, freight (if any), net - each line with its basis.
- **Empty states:** "No stored grain. Harvest or buy grain to fill a bin."

## Feedback and consequences

- **Before drying:** moisture now → after, fuel, time, dollars, and what happens if the target is unreachable in one pass.
- **Before mixing:** the blended moisture and the grade risk.
- **Before sale:** the price at the persisted grade, a comparison "if you dried first, estimated net $X", and the discount being applied.
- **After each action:** a journal line, a lot update and a badge refresh.
- **Warnings:** lot heating (blocked everywhere), bin full, no dryer fuel, target below achievable, sample lot cannot be relabelled, lot already dried this pass.
- **Consistency guarantee:** if two outlets disagree about grade or price basis, that is a visible bug card, not something the player has to discover by selling twice.
- **Deal visible before commitment:** the drying dialog shows moisture now → after, fuel, time and cash after before it charges; the sale screen shows the persisted grade, the dockage and the net estimate before the sell button is enabled.
- **In-dialog receipt:** the drying run and the sale keep their receipt on the same surface - fuel, time, moisture delta, or price, dockage, discount and net - with the journal line and a "Do another", instead of a toast after the dialog closes.

## Progression and unlocks

- Appears at the first harvest that does not fit safe storage conditions.
- First task: dry one wet lot and sell it at the improved grade.
- Later layers: multiple bins and crops, mixing strategy, aeration versus drying, contract sales with moisture specs, and watching decay over the season.
- Teaching beat: "the bin tells the truth; the buyer reads the bin".

## Failure and recovery

- **Heating lot:** "This lot is heating and cannot be sold at any outlet until it is aerated or dried." with the action.
- **Bin full:** show free capacity and an alternative bin.
- **No fuel:** the dryer cost line shows the shortage and the input to buy.
- **Unreachable target:** "One pass can remove at most X points; choose a target of Y or dry twice." with the second-pass cost.
- **No such lot / non-bushel lot at elevator:** the outlet explains the unit mismatch and redirects to an outlet that accepts it.
- **Stale grade label attempt:** "The sale prices the stored grade, not a new label." and the ticket shows the stored grade.
- Every refusal leaves the lot untouched.

## Workers and automation

- Hauling, aeration and drying can be work orders with crew and machine capacity; the crew panel shows them.
- A grain-dryer controller automation can run drying within set limits; its card shows the bound and the last run.
- In the AI cockpit, the model's dry and sell calls are shown with the lot state before and after, so a relabel attempt is visible as a refusal.

## Accessibility and comfort

- Moisture, temperature and grade pair numbers with words ("18.2%, too wet").
- Grade badges are text plus icon plus colour.
- Tickets are tables with captions; totals are bold and tabular.
- Charts of temperature have text summaries.
- Dialogs trap focus and return it; the sale receipt is announced.
- Reduced motion disables bin-fill animations; the percentages remain.
- **Keyboard and width:** the bin grid, lot table and settlement ticket are reachable in order by Tab; Escape closes the drying dialog with a discard guard and returns focus to the lot card; at 360 px the ticket columns stack without horizontal overflow and every control is a 44 px target.
- **Axe and names:** the storage hub and sale screen are axe-clean for serious/critical violations, and each grade badge's accessible name matches its visible text ("Grade 2, 18.2% moisture").

## Player mental model and learnability

- **Prerequisites:** the student knows a harvested lot has moisture and a grade and that buyers discount on both.
- **Likely misconception:** a buyer's optimistic label can improve the lot. The bin is the truth, so the sale screen must show "source: stored lot" on the shared grade badge.
- **First success:** dry one wet lot, watch the grade badge improve, and sell it at the same badge on two different outlets.
- **Teaching order:** moisture, bin risk, drying, the grade badge, then outlet consistency.
- **Safe practice:** the drying dialog previews fuel, time, cost and the bounded moisture reduction before anything is charged.

## Usability risks

- **Selling a heating lot at another outlet after a refusal** - prevention: every outlet shows the same message and the same fix; recovery: aerate or dry from the block itself.
- **Mixing a wet lot into a dry bin blind** - prevention: the weighted moisture preview before commit; recovery: cancel and keep both lots untouched.
- **Expecting one drying pass to hit any target** - prevention: the bounded-reduction note with the second-pass cost; recovery: choose an achievable target or dry twice.
- **Trusting an outlet's optimistic price** - prevention: the shared persisted-grade badge and ticket; recovery: a visible bug card if two outlets disagree.
- **A missing temperature reading read as safe** - prevention: "no reading" is shown as unknown, not a cool 0°; recovery: aeration is suggested until a reading exists.
- **A drying estimate shown as the settled cost** - prevention: the preview labels fuel and cost "(estimate)"; recovery: the receipt shows the settled charge and any difference.

## Emotional experience and pacing

- **Before:** urgency after a wet harvest.
- **During:** careful management with mild tension while watching bin temperature.
- **After:** relief at a good grade; honesty, not shame, at a discount.
- **Peak and ending:** the improved-grade ticket is the peak; the NAV reconciliation is the ending. Remove the feeling of being cheated by one outlet.

## Juice and feedback moments

- **Drying run** (level 2): the moisture gauge falls to target and the fuel cost posts; reduced motion: instant values; sound: dryer hum, opt-in.
- **Grade badge update** (level 2): the badge flips once and everywhere at the same time; reduced motion: instant text change; sound: none.
- **Heating alert** (level 1): the bin card turns amber with the quarantine sentence; reduced motion: same; sound: none.
- **Settlement** (level 3): the ticket lines itemize down to the net; reduced motion: final values; sound: cash, opt-in.

## Open questions

- Is one shared grade badge enough to convince a student that outlets agree?
- How much decay per night is fair before storage feels punishing?
- Should mixing be a tutorial step, or discovered only when it goes wrong?

## Acceptance criteria

- [ ] A student can dry a wet lot and sell it at the improved grade without reading JSON or a tool name.
- [ ] Every sale outlet shows the same persisted grade and moisture.
- [ ] A heating lot is blocked at every outlet with the same reason and fix.
- [ ] Drying previews fuel, time and cost, and charges once.
- [ ] Mixing previews the blended moisture before committing.
- [ ] A sample or low-grade lot cannot be relabelled to a better price.
- [ ] The settlement ticket itemises how the net price was reached.
- [ ] Lot value, drying cost and NAV reconcile and survive the year boundary.
- [ ] No raw tool name, JSON or internal lot id appears on the storage, drying or sale surface; the lot is named by crop and bin.
- [ ] Target moisture is bounded, unit-labelled and defaulted, and the preview shows the one-pass limit before confirm.
- [ ] The same persisted grade and moisture appear on every outlet and in the ticket; any estimate is labelled.
- [ ] The drying and sale receipts stay on their dialog with the ledger line visible there.
- [ ] A test names the single-gate behaviour: a heating lot is refused at every outlet with the same message, and a second drying pass cannot double-charge.

## Core dependencies (out of scope)

- Moisture movement, drying limits, decay cadence, grade rules, discounts, bin capacity and NAV valuation are engine-owned. The UI reads and displays them.
- Harvest moisture comes from the harvest system; dryer fuel from inventory; buyer prices from the market.
- Warehouse receipts and lien state are shared with the lender system; the UI shows a blocked sale and its release path.
