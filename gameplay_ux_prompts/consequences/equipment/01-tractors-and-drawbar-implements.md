# Tractors and drawbar implements - gameplay UX prompt

> Adapted from `prompts/consequences/equipment/01-tractors-and-drawbar-implements.md`. Focus: the Guided Farm experience of power-unit neglect, implement misuse, soil damage and paid recovery across three tractors and three tillage tools.

## Player fantasy

You are the person who keeps the iron alive: three tractors, three tillage implements, one short field window, and soil that remembers every wet pass. You want to feel the difference between a machine that is ready and one that is merely running - and to see honestly what a skipped service or a wrong depth costs in diesel, downtime and next year's rooting depth.

## Goals

- **See the fleet truth**: `utility_tractor_75`, `row_crop_tractor_150`, `row_crop_tractor_300`, `chisel_plow_12ft`, `field_cultivator_15ft` and `subsoiler` each show condition, engine hours, odometer, service clock, calibration ordinal, fuel against reserve and current work-order binding.
- **Name the limit before the order**: 75 / 150 / 300 hp, 70 / 250 / 500 L tanks, 3.7 m / 4.6 m / 3 m widths and the 5 kph subsoiler speed are visible exactly where they decide a job.
- **Feel the first effect**: a dry tank, an overdue service, an uncalibrated depth gauge or a mismatched implement changes the machine card and the queued order that same day.
- **Watch it compound**: wear, breakdown hazard, fuel uplift, compaction, residue loss, shallower rooting and repair debt grow under visible bounds.
- **See the spread**: one grounded tractor pauses its implement order, the shared crew slot, the field window and every later operation behind it.
- **Find it next season**: engine hours, wear, calibration stamps, service debt, compaction, deep compaction and rooting depth survive the year boundary.
- **Act on the first warning**: the alert names cause, severity, machine id, deadline and the fixing tool before the window closes.
- **Recover at a real cost**: service, calibration, repair with parts and downtime, or replacement - priced, bounded, charged once, with residual damage kept.
- **Face the buyer**: a worn, contaminated or out-of-service machine is discounted or refused at auction or as collateral; no relabel bypasses it.
- **Reconcile**: fuel, parts, labour, repair, sale proceeds and machinery NAV settle exactly once.

## Where it appears

- **Guided Farm:** the Equipment desk fleet board (six machine tiles grouped Tractor / Tillage), the machine card (condition, hours, service, fuel, calibration chips), the power-match panel that shows hp required against hp available, the tillage depth panel with seedbed / residue / compaction readouts, the care-due card, the repair shop dialog with quote and downtime, the fuel board, the auction preview, and the alert inbox.
- **Manual:** the machinery and tillage tool groups - machine picker, implement picker, service and calibration forms with entity pickers, not free-text ids.
- **AI cockpit:** the job view with the calls made, state deltas on condition / fuel / field soil, and any rejected call with its code.

## Core loop

1. **Notice** the fleet board: a fuel chip turns amber, a service clock is overdue, a field shows compaction after the last pass.
2. **Choose** the next action: refuel, service, calibrate, repair, attach a different implement, or run the tillage order.
3. **Confirm** in a dialog that previews cost, downtime, the affected order and the expected machine and soil effect.
4. **See** the result on the machine card, the field card and the journal line - and whether the paused order resumed.
5. **Review** the residue: condition recovered, but wear history, hours and any deep compaction are still on the record.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Inspect a machine | Equipment > Fleet > machine tile | Machine | Opens condition, hours, service, calibration, fuel reserve and binding |
| Attach / switch implement | Work order > Configure | Tractor, implement | Checks hp, mount, width and operation; rejects or prices the mismatch |
| Service | Care wizard > Service | Machine | Posts parts and labour, resets the service clock, keeps wear history |
| Calibrate | Care wizard > Calibrate | Machine, calibration kind (`tyres`, `cultivator_depth`) | Advances the ordinal; changes fuel and seedbed consequences |
| Repair | Repair shop | Machine, stocked or dealer parts | Opens a job with downtime; restores bounded condition |
| Order parts | Shop > Parts | Part, quantity | Adds lead time and posts cash once |
| Lay up / draw from lay-up | Shed | Machine | Winter cover; lower cold exposure; year-scoped |
| Refuel / fuel delivery | Fuel board | Litres | Refills toward tank capacity and posts cost |
| Run tillage order | Work order > Tillage | Field, implement, depth, speed | Applies soil effects, wear and fuel |
| Sell / auction | Auction house | Machine | Quote from condition; discounts; settles once |
| Pick machine for a job | Work order > Configure | Machine picker grouped Tractor / Tillage, implement picker filtered to compatible mounts | Disables an underpowered pairing with its hp reason instead of accepting it |
| Set tillage depth and speed | Tillage depth panel | Depth in cm bounded by the implement and tractor, speed in kph bounded by the implement | Shows expected residue, seedbed, compaction and fuel before dispatch; defaults to the field's recommended depth |

## Screens and panels

- **Fleet board:** six tiles with a mode badge (bound, idle, grounded, in lay-up), a fuel bar against reserve, and a service ring.
- **Machine card:** condition, engine hours, odometer, last service, calibration ordinals, attachment stamp, and the work orders waiting on it.
- **Power-match panel:** required hp, available hp, tank litres, working width and a plain verdict - "The 75 hp tractor can pull the 12 ft chisel plow at this depth" or the reason it cannot.
- **Tillage depth panel:** depth input in cm with expected residue, seedbed quality, compaction and fuel; a warning when the field is saturated or frozen.
- **Repair shop:** quote lines for parts and labour, expected downtime in days, what condition will be restored and what will not.
- **Fuel board:** tank level, reserve line, litres to full, price per litre and the orders that would be stranded at zero.
- **Alert inbox:** one row per issue with machine id, cause, severity, deadline and the enabling action.
- **Auction preview:** quote, deductions by reason, lien check and the orders that depend on the machine.
- **Empty state:** "No tractors yet. Buy a utility tractor and one tillage tool from the Shop; a field and a fuel tank are required."

## Feedback and consequences

- **Before commitment:** the cost, the downtime, the affected order and the expected condition, fuel or soil result - with every projected number labelled as an estimate.
- **After commitment:** the changed machine and field state, the journal line naming the cause, and the updated alert list.
- **Warnings:** fuel below reserve, service overdue, calibration overdue, implement too wide or too demanding, wet or frozen ground, shank strike, breakdown, contamination, buyer will discount.
- **Never hide:** a wear history that repair does not erase, a deep-compaction effect that outlasts the season, a part lead time, or the difference between a quote and the settled invoice.
- **The deal before you commit:** the service, repair or tillage dialog shows cost, downtime, the affected order, condition before -> after as an estimate, and the soil effect with the deep-compaction part marked as outlasting the season.
- **Receipt in the dialog:** the repair receipt keeps the quote lines, the settled invoice, the condition gained (not full), the wear history and whether the paused order resumed, with "Do another machine" and "Done".

## Progression and unlocks

- **New player:** one `utility_tractor_75`, one chisel plow, one field; learn fuel, attach, depth and a first service.
- **Mid game:** the 150 hp pair, calibration as a habit, breakdown and repair with parts, the first compacted field.
- **Later:** the 300 hp unit with T3 qualification, multiple implements, lay-up, auction and collateral, year-boundary carry-over.

## Failure and recovery

- "The utility tractor has no fuel. The chisel plow order is paused until it is refuelled." -> Refuel or schedule a delivery.
- "This implement needs 150 hp. The 75 hp tractor cannot pull it safely." -> Pick the row-crop tractor or a smaller implement.
- "The depth gauge is overdue for calibration. Seedbed quality and fuel use are already affected." -> Calibrate before the next pass.
- "The subsoiler was run on saturated ground. Deep compaction increased and will outlast this season." -> Nothing heals it this year; the field card says so and shows the recovery cost.
- "A shank broke. Repair needs a part that arrives in 3 days; the order stays paused." -> Order the part, open the repair job, or hire a contractor.
- "Auction declined this tractor: fuel contamination and no service record." -> Clean and service it, or accept a discounted private sale.
- Every refusal keeps the machine and order selected and names the next valid action.

## Workers and automation

- Operators bind to machines through work orders; the crew panel shows the binding, the operator's skill and the shift.
- A contractor repair or custom tillage job is a dated booking with its own cost and window, shown beside the owned-machine option.
- The plan queue can stage a sequence - refuel -> service -> attach -> till - as chips the player can reorder.

## Accessibility and comfort

- Keyboard path: fleet board -> machine tile -> care tab -> action -> confirm; focus returns to the tile on close.
- Condition, contamination, lay-up and calibration are icon plus text, never colour alone.
- Numbers carry units (hp, L, L/ha, km, h, $) and use tabular figures; estimates are dashed or labelled, settled values solid.
- Reduced motion freezes condition bars at their final value; a breakdown never flashes - it holds a steady badge.
- Ballast, drawbar, PTO, compaction and deep compaction have first-use tooltips in plain language.
- At 360 px the six-tile fleet board becomes one column and the power-match panel stacks required above available hp; no horizontal scroll.
- Machine tiles and the service, calibrate and repair buttons are at least 44 px, and axe reports no serious or critical violations with the care wizard and auction preview open.

## Player mental model and learnability

- **Prerequisites:** a tractor supplies power and fuel; an implement needs enough hp and a compatible mount; soil can be damaged in ways a season does not undo.
- **Likely misconception:** "a tractor works until it stops." The machine card must show wear, service and calibration as a slow budget that is spent even while the engine runs.
- **First success:** attaching the chisel plow to the right tractor and seeing the field's seedbed quality improve on a dry pass.
- **Teaching order:** fuel -> attach and hp -> depth and speed -> service -> calibration -> breakdown and repair -> compaction -> lay-up and auction.
- **Safe practice:** practice mode; every order is previewed; repair quotes are free to inspect; only an auction sale is irreversible.

## Usability risks

- **A tractor is believed capable because the order accepted it** - prevention: the power-match panel shows required versus available hp before dispatch; recovery: the paused order names the limit and offers a bigger machine.
- **The repair quote and the settled invoice disagree** - prevention: quote lines are frozen at confirmation and reconciled to the ledger after; recovery: the receipt opens from the journal with both numbers.
- **A machine is sold or laid up while an order still needs it** - prevention: the auction preview and lay-up dialog list dependent orders; recovery: cancel before confirm.
- **A field looks healed because the condition bar refilled** - prevention: the field card keeps a residue / compaction history tab and the machine card keeps wear history; recovery: the journal links to the whole chain.
- **A missing engine value reads as zero** - prevention: fuel, hours or quote fields show "not published" rather than 0; recovery: the machine card names the value that is missing.
- **Depth is pushed past what the subsoiler can pull** - prevention: the depth and speed bounds tighten with the implement and tractor hp, with the limit on the slider; recovery: the field card shows the compaction already caused.

## Emotional experience and pacing

- **Before:** ownership and a light worry - six machines, one window, and a fuel gauge that matters.
- **During:** focused satisfaction in matching the right tractor to the right implement and watching a clean pass.
- **After:** relief when a repair posts and the paused order resumes; sober acceptance when a field needs a season to recover.
- **Peak and ending:** the peak is the first resumed order after a breakdown; the ending is the year-boundary record showing what carried over. Remove shame without removing weight - the UI teaches, it does not scold.

## Juice and feedback moments

- **Tillage pass completes** (level 2): the field strip settles from rough to worked, residue and compaction readouts tick to their settled values; reduced motion: final strip and numbers; sound: a low engine pull, opt-in.
- **Breakdown** (level 2): the tractor tile holds a down badge and the blocked order slides under it; reduced motion: static badge; sound: one dull clunk, opt-in.
- **Repair settles** (level 3): the condition ring fills to the settled value, the invoice lines land one by one and the order chip flips to queued; reduced motion: final ring and ticket; sound: a warm mechanical click, opt-in.

## Open questions

- How much per-machine detail is fun before the fleet board becomes a spreadsheet?
- Should wear be shown as a percentage, a band name, or both, for students who do not think in percentages?
- Is a parts lead time a good teaching tool or just a frustrating wait in a 365-day run?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The power-match panel shows required versus available hp before any tillage order is dispatched.
- [ ] A breakdown names the blocked order, both affected machines and the recovery action, and posts downtime and parts once.
- [ ] Depth, speed and soil condition consequences are visible on the field card before the player commits.
- [ ] Repair keeps wear history and the auction quote reflects the same condition truth.
- [ ] Fuel, parts, labour, repair and sale proceeds reconcile once in the ledger.
- [ ] Machine and implement fields are pickers over the fleet, and an incompatible mount or hp is disabled with its reason.
- [ ] Depth (cm) and speed (kph) are bounded by the implement and tractor, default to the field's recommendation, and show expected residue, compaction and fuel before dispatch.
- [ ] The repair receipt reconciles to the frozen quote or shows the delta, and keeps the residual wear and condition after.
- [ ] The fleet board and care wizard fit 360 px without horizontal overflow; axe reports no serious or critical violations.
- [ ] A missing engine value reads "not published", never zero.

## Core dependencies (out of scope)

- Wear, breakdown, fuel burn, calibration uplifts and soil effects are engine models; the UI displays them and never recomputes them.
- Machine capacity, repair quotes, auction reserves and NAV are engine/catalog truth.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
