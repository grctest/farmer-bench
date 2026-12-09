# Corn header (8-row) - gameplay UX prompt

> Adapted from `prompts/plan-prompt/equipment-32-corn-header-8row.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You are bringing in the corn and sorghum with an 8-row header, feeling the machine eat a wide swath while you watch for lodged stalks, wet ground and the temptation to run it on the wrong crop. It should feel powerful, but unforgiving if you cut corners.

## Goals

- Represent the header end to end: acquire, mount, switch, set, cut, wear, repair, store, sell.
- Clearly separate new price ($22,000), used price ($11,550) and monthly lease ($495).
- Make the four-crop scope explicit and teach that `corn_early` is still corn - it does not make the header fit soybeans.
- Make running this header on soybeans a real 18% loss with a visible dollar consequence.
- Show test weight and moisture where the crop needs it.
- Make bin capacity and wet grain real gates.

## Where it appears

- **Guided Farm:** Shop card "Corn header (8-row)"; field quick action "Harvest corn"; header-bay card; Inbox lot report; journal; Holdings.
- **Manual:** Combine/header configure, harvest work order, settings form, storage handoff.
- **AI cockpit:** Trace shows the header choice, the mismatch decision if any, loss and storage.

## Core loop

1. **Notice** corn or sorghum is ready.
2. **Choose** buy, used, lease or switch from the grain header.
3. **Confirm** combine + header, with the 1-hour switch.
4. **Set** snap rolls, head height, gathering chains, concave and fan.
5. **Cut** and watch loss, tank fill and moisture.
6. **Store or dry** the grain.
7. **Review** the lot and decide repair/store/sell.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Buy new / used / lease | Shop → Header | Tab, payment | Asset after 7-day lead |
| Mount / switch | Combine detail → Configure | Header | Saved setup; switch cost shown |
| Adjust settings | Harvest dialog | Snap roll, height, chains, concave, fan, speed | Loss preview |
| Start harvest | Field quick action | Field, combine, operator | Work order; grain to tank |
| Store / dry | Pass card → Unload | Destination | Lot stored or sent to dryer |
| Repair / service | Header detail | Option | Restored condition; cost |
| Lay up / sell | Header detail | Shed / sale type | Stored or disposed |

## Screens and panels

- **Shop card:** 8-row badge, 6.1 m, crop chips "Corn, Early corn, Sorghum, Sunflower", three labelled prices, 7-day delivery, starting condition 60.
- **Header bay:** combine + header slot, "Switch from grain header: ~1 hour", and a crop coverage strip with green/red chips.
- **Harvest dialog:** field moisture, lodging, stones, settings windows, loss preview, tank space, destination.
- **Mismatch confirm:** a modal that names the crop, the estimated 18% loss in bushels and dollars, and requires an explicit "Cut anyway" with the loss warning repeated in the result.
- **Pass card:** acres, bushels, loss, tank fill.
- **Lot card:** crop, bushels at 56 lb/bu where relevant, moisture, grade, and the header-attributed loss.
- **Storage handoff:** capacity, moisture check, dryer shortcut.

## Feedback and consequences

- **Before:** loss preview, switch hours, destination room, moisture warning.
- **After:** loss breakdown and the value of the harvested lot.
- **Alias teaching:** a tooltip on `corn_early` - "Early corn is still corn. It does not make this header work on soybeans."
- **Mismatch:** "Wrong header: about 18% of this soybean crop will be lost." After the pass, the lot shows the lost bushels and dollars.
- **Wet corn:** "Moisture 22% - dry before storage" with a shortcut.
- **Full bin:** blocked with alternatives.
- **Wear:** condition chip; low condition raises loss and breakdown risk.

## Progression and unlocks

- Appears when the player grows corn/sorghum or owns a combine.
- Tutorial chain: mount → set → cut one field → store → read the loss.
- Later objectives: switch between grain and corn headers in one week, cut lodged corn without a breakdown, avoid a mismatch, complete a season with one header.

## Failure and recovery

| Situation | Message | Recovery |
|---|---|---|
| Non-combine mount | "Only mounts on a combine." | Pick a combine |
| Wrong crop | "This header covers corn, sorghum and sunflower only." | Switch header |
| Forced mismatch | "18% loss confirmed - cutting soybeans anyway." | Lot shows real loss; can stop |
| Lodged/wet field | "Lodging/wet ground will raise loss and risk." | Wait or proceed with warning |
| Rock ingestion | "Header damaged." | Repair |
| Sold header | "Already sold." | Refresh |

## Workers and automation

- Operator required; combine + header + operator as one crew.
- Auto-bind picks a valid set.
- Batch: switch, cut, unload, cut another field.
- Queued work resolves at Night; no robotic harvesting.

## Accessibility and comfort

- Keyboard control of every setting and the confirm dialog.
- Mismatch is announced with text, not just red.
- Units: bu, %, ac, kph, lb/bu.
- Reduced motion for pass animation.
- Focus trapped in the mismatch modal; Escape returns without cutting.

## Acceptance criteria

- [ ] A student can mount, set, cut and store corn without JSON.
- [ ] New/used/lease prices are distinct.
- [ ] The four-crop scope is clear, and `corn_early` does not appear to unlock soybeans.
- [ ] Running on soybeans causes a visible 18% loss in the lot and sale value.
- [ ] Settings show windows and loss preview.
- [ ] Wet grain and full bins are gated with next steps.
- [ ] Wear/repair/lay-up/sale are reachable and settle once.
- [ ] The AI cockpit can replay the mismatch decision and its cost.

## Core dependencies (out of scope)

- Header loss, mismatch and test-weight math live in the engine.
- Setting windows may be constants; the UI shows what the engine publishes.
- Lodging and weather loss inputs are engine-side.
