# Plug-and-transplant nursery farmer (plug as the product) - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/102-transplant-nursery-farmer.md`. Focus: the Guided Farm experience of a nursery enterprise where the plug is the product.

## Player fantasy

Your crop starts on a bench, not in a field. You raise trays of plugs, coax them to ready, and carry them into the ground at exactly the right moment - and every field on the farm stands or falls on how well you timed that hand-off. You want to feel like a grower whose craft is the tray: even cells, honest expiry dates, and a planting window you read like a weather eye.

## Goals

- **Raise bounded batches**: sow a tray with a unique id, a cell cap, a ready date and an expiry - and see all four at a glance.
- **Hand off cleanly**: consume a ready batch into a real planting work order that binds machine and crew, never a silent switch to direct seed.
- **Read the alerts**: readiness and expiry notices that name the next enabling action, not just a warning.
- **Respect the window**: understand what the forecast means for a fresh stand, and know that a missed window fails without destroying the tray or the field.
- **Replant honestly**: when a stand comes in thin, a replant recommendation is a real state - not a hidden penalty.
- **Learn the economics**: plug cost, labour and lost-batch risk against the established crop's sale, compared across two cycles - with "not enough settled data" where the engine cannot support a number.

## Where it appears

- **Guided Farm:** a Nursery card on the farmstead map; a Bench screen with Tray, Ready, Windows and Season tabs; transplant alerts in the inbox; the field stand card with a replant action; the weather strip; suggestion cards ("Batch T-14 is ready - plant within 2 days").
- **Manual:** the transplant and planting tool group (`raise_transplants`, `plant_transplants`, `plant_field`) with entity pickers for batches and fields - brief here.
- **AI cockpit:** a nursery job view showing calls, batch state deltas and rejected-call codes - brief here.

## Core loop

1. **Notice** the Nursery card: trays on the bench, cells used against the cap, ready batches, expiring batches, and the next planting window.
2. **Choose** the next move: sow a tray, check readiness, plant out a batch, pick a field, or wait for the weather.
3. **Confirm** after a preview that names the batch id, the field, the work-order resources, the establishment bonus and the forecast band.
4. **See** the result: the tray empties, the work order enters the queue, the field stand updates, and the journal records it.
5. **Plan** the next tray - or a replant if the stand came in below target - and check the two-cycle economics at season end.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Raise a batch | Nursery > Bench | Crop, cells, sow date | Creates a bounded batch with a unique id, a cell count and an expiry |
| Inspect the tray | Nursery > Bench | Batch | Shows cells, sown date, days to ready, days to expiry, readiness |
| Plant out a batch | Nursery > Plant out, or Field > Plant | Batch, field, date | Consumes the batch into a planting work order that binds machine and crew |
| Read an alert | Inbox or Nursery card | - | Names readiness or expiry and the enabling action |
| Check the window | Weather strip > field | Field | Shows the forecast band and whether planting is advised |
| Replant a thin stand | Field card > Replant | Field, seed or batch | Creates a replant work order and records the stand as short |
| Sell the established crop | Market > Lots | Lot, outlet, quantity | Posts the sale ticket for what the plugs became |
| Compare two cycles | Nursery > Season | Two cycles | Plug cost, labour, lost batches and sale net side by side |

- **Plant-out controls:** the batch is a picker over the tray list (T-14 by crop and ready date, never a typed id), the field is a picker of plantable fields, and the planting date defaults to today with the window band beside it; cells are a whole number bounded 1..cap with the cap shown, and every count carries its unit ("72 of 200 cells", "ready in 3 days", "expires in 2 days").

## Screens and panels

- **Bench header (always visible):** trays on the bench, cells used against the cap, ready batches, expiring batches, and the next window.
- **Batch card:** crop, cells, sown date, ready date, expiry date, assigned field or "unassigned", and a status chip (growing, ready, expiring, expired).
- **Plant-out dialog:** the batch id, the field, the work-order resources, the establishment bonus, and the weather band for the next few days.
- **Alert card:** "Batch T-14 is ready and expires in 2 days. Plant it or lose it." with a Plant out button.
- **Weather strip:** today and the week band, with frost risk called out for freshly planted fields.
- **Field stand card:** stand population against target, a replant-recommended flag, and the history of what happened after planting.
- **Season tab:** plug cost, labour, lost batches and sale net across two cycles, with an explicit "not enough settled data" row when a comparison cannot be made.
- **Empty state:** "No trays yet. Raise your first batch and the ready date will appear here."

## Feedback and consequences

- **Before commitment:** cell cap and cost, the ready and expiry dates, the field and work-order resources, the establishment bonus, and the forecast band.
- **After commitment:** the batch is marked consumed, the work order is queued or scheduled, the field stand updates, and the journal records the batch id.
- **Warnings:** a batch nearing expiry, frost after planting, a stand below target, and a planting window closing.
- **Never hide:** that a batch is consumed once, the actual size of the establishment bonus, or whether a stand number is an estimate or a settled value. If the engine does not track batch health, the card says "not tracked" rather than showing a made-up gauge.

- **Deal before commitment:** the plant-out preview shows the batch, the field, the work-order resources, the capped establishment bonus and the forecast band on one block, and the confirm button names them ("Plant T-14 into F-003") - never a bare "Confirm".
- **In-dialog receipt:** planting keeps a receipt in the dialog - batch consumed, work order queued for day 3, establishment bonus posted, stand target - with "Raise another tray" and a link to the journal entry.

## Progression and unlocks

- **New player:** one tray, one field - "Raise a tray" -> "Plant when ready" -> "Sell the crop".
- **Mid game:** multiple trays, staggered sow dates, the replant action, and the weather window.
- **Later:** two-cycle comparison, variety choice, and the bench as a year-round schedule.

## Failure and recovery

- "This batch is not ready yet - ready in 3 days." -> the batch stays on the bench with a countdown.
- "This batch expired 2 days ago and cannot be planted." -> raise a new tray; the expired batch stays visible with a discard action.
- "The planting window is closed by frost. The tray is preserved." -> plant when the window reopens.
- "This field already has a planting work order queued." -> view the queue or choose another field.
- "No machine or crew is free; the work order is queued for day 3." -> the queue shows when it will run.
- "That batch id does not exist." -> pick a batch from the tray list; ids are never typed by hand.
- Every rejection stays in the journal with a plain-language code and the next valid action.

## Workers and automation

- Planting is a work order: the player picks the machine and operator, and the queue shows when it will run.
- The crew panel shows who is busy and what is skipped when nobody is free - a queued planting is never silently dropped.
- Batch readiness is a bench event, not a worker: the tray card updates after the day advances.

## Accessibility and comfort

- Full keyboard path: map -> Nursery card -> tabs -> batch -> dialog -> confirm, with focus trapped and restored.
- No color-only status: ready, expiring and expired each carry an icon and a word.
- Units everywhere with tabular figures: cells, trays, days, $/tray, plants per acre.
- The weather band has a text summary and a data-table toggle.
- Reduced motion removes the tray fill and field transitions; the final counts remain.
- 8th-grade copy; "plug", "cell", "establishment bonus" and "stand" are explained on first use.

- At 360 px the bench header, batch cards and plant-out dialog stack in one column with no horizontal scroll; raise, plant and discard are 44 px targets.
- Axe reports no serious or critical violations with the Bench tabs and the plant-out dialog open; the ready and expiring chips and the buttons use names that match their visible text ("Plant out", not "Submit").

## Player mental model and learnability

- **Prerequisites:** a plug is a young plant; a tray has finite cells; a plant has a window; weather after planting affects the stand.
- **Likely misconception:** "An empty tray just means the planter will use seed instead." The plant-out dialog must name the batch id and the work order so the hand-off is visible.
- **First success:** raising a tray and watching the ready chip appear on the bench.
- **Teaching order:** raise a tray, wait for ready, plant out, read the weather window, replant a thin stand, then compare two cycles.
- **Safe practice:** practice mode with a forgiving field; an expired batch is preserved, not destroyed; planting is previewed before confirm.

## Usability risks

- **Planting looks like it used direct seed** - prevention: the confirm dialog names the batch id and the work order; recovery: the journal shows the batch consumed.
- **A batch expires unnoticed** - prevention: a countdown on the tray and an inbox alert with the plant-out action; recovery: the expired batch stays visible with a discard option.
- **Weather damage is blamed on the wrong cause** - prevention: the journal names the weather event and the affected field; recovery: the field history shows each event and its magnitude.
- **Trust risk: the establishment bonus looks bigger than it is** - prevention: show the capped, settled bonus, never a marketing-style number; recovery: the planting receipt repeats it.

- **A disabled Plant out with no visible reason** - prevention: the button reads "not ready - 3 days" or "expired - discard first" on its face; recovery: the batch card keeps the reason and the next action after the dialog closes.
- **A batch count or bonus shown as a made-up number when the engine has none** - prevention: "not tracked" and "unavailable" are written where a gauge or a bonus would be, never 0; recovery: the journal states which value was unavailable and what to do next.

## Emotional experience and pacing

- **Before:** tender responsibility for a bench of living starts.
- **During:** timing tension as readiness and the weather window converge.
- **After:** satisfaction at an even stand; acceptance, not confusion, when a window is missed.
- **Peak and ending:** a field established from your own tray is the peak; the two-cycle comparison is the ending. Remove blame ambiguity - every lost batch or thin stand should have a named cause.

## Juice and feedback moments

- **Batch turns ready** (level 2): the tray cells fill with green and the ready chip pops once; reduced motion: chip only; sound: a soft chime, opt-in.
- **Plant-out** (level 2): the tray empties and the field card settles on the new stand; reduced motion: final counts; sound: a soil press, opt-in.
- **Frost window closes** (level 1): a calm amber card with the cause and the next action; reduced motion: static card; sound: one low note, opt-in.
- **Two-cycle comparison** (level 3): the two cycles settle side by side with the difference highlighted; reduced motion: final table; sound: none.

## Open questions

- Should a tray hold one crop or a mix of varieties, and which teaches the batch model better?
- How much weather uncertainty should sit between "ready" and "planted" before the choice feels like a gamble?
- Is the tray or the field card the better place to teach the establishment bonus?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Every batch shows a unique id, a cell cap, a ready date and an expiry.
- [ ] Plant-out consumes exactly one batch into a planting work order and never silently plants direct seed.
- [ ] Readiness and expiry alerts name the next enabling action.
- [ ] A missed window leaves the tray and the field intact with a recovery action.
- [ ] A weather event's effect on the stand is attributed in the journal, and no batch-health value is invented if the engine does not publish one.
- [ ] The establishment bonus shown is the settled, capped value.
- [ ] The two-cycle comparison separates plug cost, labour and lost batches from sale net.

- [ ] No raw tool name, JSON or internal id on the Bench or the plant-out dialog; the batch handle is T-14 and matches the tray card.
- [ ] Every number is bounded, unit-labelled and defaulted: cells 1..cap, planting date today, days to ready and expiry, $/tray and plants per acre.
- [ ] The deal is visible before commitment: batch, field, work-order resources, capped bonus and forecast band before Confirm.
- [ ] Planting ends in an in-dialog receipt, and 360 px has no horizontal overflow with axe serious/critical clean.
- [ ] A test names the behaviour: a ready batch is consumed exactly once and an empty tray never falls back to direct seed.

## Core dependencies (out of scope)

- Batch caps, expiry, the establishment bonus and the weather factor are engine rules; the UI displays their results.
- Work-order resource binding and scheduling are engine systems.
- Crop and plug prices are catalog truth.
- Batch health is not an engine field today; if it remains absent, the UI shows "not tracked" instead of a gauge.
