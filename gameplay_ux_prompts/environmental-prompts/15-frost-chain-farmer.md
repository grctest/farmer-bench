# Frost-chain farmer - gameplay UX prompt

> Adapted from `prompts/environmental-prompts/15-frost-chain-farmer.md`. Focus: the Guided Farm experience of the full frost chain - planting gate, stand kill, harvest-grade gate, forecast arming, protection capacity and structural buffer.

## Player fantasy

You are the grower who takes the first cold night of autumn seriously. Frost is not one event but a chain: it can block a planting, kill a tender stand, downgrade a crop at harvest, and exhaust your protection. You want to feel the forecast sharpen, arm protection in time, know your capacity is a real limit, and see the chain resolve honestly - the difference between a saved crop and an expensive night of spraying.

## Goals

- **Read the chain before acting:** tender crop, stage, forecast night lows and the hardiness of each crop on one card.
- **Respect the planting gate:** a frost-tender crop is blocked or conditioned at sowing with the reason and the crop list reachable.
- **See stand kill as real:** a frost event mutates the stand through a frost factor, and the loss is attributed.
- **Arm protection on time:** arm from a forecast, watch the night consume it correctly, and know when you are out of capacity.
- **Understand the buffer:** a structural buffer (a protected structure or a sheltered field) is shown as a bounded benefit, not a magic shield.
- **Settle the grade:** frost before harvest downgrades the crop at settlement, with the price effect on the sale ticket.
- **Learn without phantom certainty:** forecast lows are ranges; an unavailable hardiness value is shown as unavailable.

## Where it appears

- **Guided Farm:** the Frost watch card on the Crop desk, the planting gate banner, the arming dialog, the capacity gauge, and the harvest-grade preview.
- **Manual:** the field-status and climate forms with frost fields - brief.
- **AI cockpit:** the frost view showing forecast lows, gate state, armed protection and capacity, with the calls made - brief.

## Core loop

1. **Notice** the frost watch: night lows with a band, tender crops in the ground, capacity remaining.
2. **Choose** to plant (if the gate allows), arm protection, or move the harvest forward.
3. **Confirm** the arming with its cost and the capacity it will consume.
4. **See** the night pass: frost or no frost, protection consumed, stand outcome.
5. **Settle** at harvest with the grade the crop earned, and read the recap.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read the frost watch | Crop desk > Frost | - | Night lows with band, tender crops, hardiness, capacity |
| Plant a tender crop | Plant dialog | Crop, field, date | Allowed, conditioned or blocked with the gate reason |
| Arm protection | Frost card > Arm | Field, method | Consumes capacity for the coming night; cost previewed |
| Advance harvest | Harvest card | Field, machine | Reduces frost exposure with the trade-off shown |
| Harvest | Crop desk > Harvest | Field, machine | Grade set with the frost gate applied |
| Sell the lot | Granary > Sale | Lot | Sale ticket showing the grade and price effect |

- Arming dialog controls: the field is a picker showing crop, acreage and hardiness (`North 40 · soybeans · 96 ac · hardiness -2 °C`), the method is a picker with its cost per field, and the capacity consumed is a bounded read-only figure with the remaining capacity beside it; no field id is typed.

## Screens and panels

- **Frost watch card:** the next three nights as `-2 °C (-4 to 0)` with a band, the tender crops listed with their hardiness, and a capacity gauge ("2 of 4 fields can be protected tonight").
- **Planting gate banner:** "Soybeans can be planted, but frost would kill them: last expected frost in 9 days (estimate)." with the crop list and a "plant anyway" verb that carries the risk.
- **Arming dialog:** the field, the method (irrigation, covers, wind machine), the cost, the capacity used, and the protection it is expected to buy labeled as an estimate.
- **Night receipt:** each armed field with "protected" or "not enough capacity", the temperature reached and the stand outcome.
- **Harvest-grade preview:** the grade the crop will settle at if harvested today, versus the grade if frost hits first, with the price difference.
- **Empty state:** "No frost risk tonight. The watch shows the next three nights."

## Feedback and consequences

- **Before commitment:** the gate's condition and reason, the arming cost and capacity, the harvest preview of grade with and without frost.
- **After commitment:** the night receipt per field, the stand or grade outcome, and a journal line for each field.
- **Warnings:** frost forecast with the band, capacity exhausted, a tender crop planted against the gate, a crop at harvestable stage with frost coming.
- **Never hide:** that forecast lows are ranges, that the buffer is capped, that armed protection may still fail if the night is colder than the band, and that a downgraded grade is a cash loss.

- **In-dialog receipt:** arming ends on a receipt inside the dialog - the fields armed, capacity before -> after and the cost posted - with "Arm another field" and "Done"; the night receipt is separate and settled, never merged with this one.

## Progression and unlocks

- **New player:** the frost watch and the planting gate on one field.
- **Early:** arming protection and the night receipt.
- **Mid game:** capacity limits across fields and the structural buffer.
- **Later:** the harvest-grade preview and the recap of protected versus unprotected outcomes.
- **Deliberately withheld:** the per-crop hardiness numbers until the first frost scare, then shown on the card.

## Failure and recovery

- "Frost expected tonight: -3 °C. You have capacity for 2 of 3 tender fields. Which two?" -> the arming dialog forces an explicit choice.
- "Tender crop planted against the gate: frost is likely in 3 days." -> the harvest-advance or cover verb is offered.
- "The stand was killed by frost. Replant is possible if the window remains." -> the replant preview opens with the window check.
- "Hardiness for this crop is unavailable: the engine did not publish a value." -> an honest unavailable state.
- Every refusal stays in the journal with the reason and the enabling action.

## Workers and automation

- Arming and covering are work orders with crew, machine and a window; the plan shows what waits on the forecast.
- An automation may arm on your behalf only with an explicit rule and a receipt; it never silently spends capacity.
- If crew cannot cover all fields, the dialog asks which fields matter most rather than covering at random.

## Accessibility and comfort

- Keyboard path: Frost watch -> gate banner -> arming dialog -> field choice -> confirm -> night receipt.
- Temperatures use °C with tabular figures and a text band; capacity is a number and a text bar.
- Frost severity and grade changes use icon + text, never color alone.
- Reduced motion: the night receipt appears settled; the capacity gauge does not animate.
- Plain 8th-grade copy; "hardiness" is explained as "how cold a crop can take".

- The arming dialog and capacity gauge reflow to one column at 360 px with no horizontal scroll, and field rows keep 44 px targets.
- Axe serious/critical clean with the arming dialog open; each field option's accessible name includes the crop and hardiness its visible row shows, and the capacity figure is announced as "2 of 4 fields protected" rather than as a bar value only.

## Player mental model and learnability

- **Prerequisites:** the student knows cold can hurt plants and that forecasts are uncertain.
- **Likely misconception:** that any frost kills everything, or that armed protection is a guarantee. The hardiness list and the band on the forecast correct the first; the night receipt with its honest outcome corrects the second.
- **First success:** arming two fields on a cold night and reading a receipt that says protected, with the stand intact.
- **Teaching order:** frost watch -> planting gate -> stand kill -> arming -> capacity -> buffer -> harvest-grade gate.
- **Safe practice:** practice mode with a guaranteed mild frost where the worst outcome is a lesson, not a loss.

## Usability risks

- **The forecast low is read as exact** - prevention: every night shows a band and an estimate label; recovery: the night receipt uses the observed temperature.
- **Protection is assumed unlimited** - prevention: the capacity gauge is always on the card and the arming dialog names the fields left out; recovery: the priority choice.
- **The buffer is assumed to be a shield** - prevention: show its cap and its effect on the receipt; recovery: the receipt states what the buffer did.
- **A downgraded grade is blamed on the market** - prevention: the sale ticket names the frost grade gate; recovery: the harvest summary attributes it.

- **A protection method disabled with no visible reason** - prevention: a method out of stock or a field already armed stays in the picker with the reason ("covers already armed here", "no wind machine available") and the default skips it; recovery: the dialog links to the blocker.
- **A missing hardiness value read as zero** - prevention: render "not published" distinctly and never as "-0 °C"; recovery: the crop's stage and the forecast band still inform the arming choice.

## Emotional experience and pacing

- **Before:** quiet vigilance as the first cold nights appear on the watch.
- **During:** a tense evening deciding which fields to protect, then a held breath as the night passes.
- **After:** relief when the receipt says protected, and fair grief when it says the band was colder than expected - all honest.
- **Peak and ending:** the peak is the night receipt; the ending is the harvest grade. Remove helplessness: there is always a choice, even if it is a priority choice.

## Juice and feedback moments

- **Forecast low drops into frost range** (level 1): the night chip turns to a frost icon with text and the band, no alarm; reduced motion: static; sound: none.
- **Night receipt** (level 2): each field's line settles to protected or lost in order; reduced motion: all lines at once; sound: one soft cold-wind hush, opt-in.
- **Protection succeeds** (level 3): the stand stays green and the capacity gauge empties with a single fill animation; reduced motion: final state; sound: one quiet relief note, opt-in.
- **Harvest grade posts** (level 2): the grade chip lands on its final letter and the price line updates.

## Open questions

- Which is more legible: a per-night band or a single "frost risk" word with the band one layer down?
- Should the player be forced into the priority choice, or allowed to cover none and accept the loss?
- How much should a structural buffer feel like an upgrade versus a location choice?
- Is the harvest-grade gate teachable before the player has sold a graded lot once?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The planting gate blocks or conditions a tender crop with the reason and the crop list reachable.
- [ ] Forecast night lows are shown with a band and an estimate label, and the night receipt reports the observed outcome.
- [ ] Arming shows cost and capacity, and capacity exhaustion forces an explicit priority choice.
- [ ] The harvest preview shows grade and price with and without frost before the player commits.
- [ ] The structural buffer's effect is bounded and stated on the receipt.

- [ ] Arming ends in an in-dialog receipt with the fields armed, capacity before -> after and the cost posted, separate from the settled night receipt.
- [ ] The arming dialog uses a field picker showing crop, acreage and hardiness, and a method picker with its cost, with no id typed.
- [ ] A field or method that cannot be armed is a disabled option with its reason written out.
- [ ] A missing hardiness value reads "not published", never as zero.
- [ ] The arming dialog at 360 px has no horizontal overflow, is axe serious/critical clean, and Escape returns focus to the Frost watch card.
- [ ] A test names the behaviour: capacity exhaustion forces an explicit priority choice before Review.

## Core dependencies (out of scope)

- Frost kill, harvest-grade gating, hardiness values and protection outcomes are engine calibration; the UI displays them and never recomputes them.
- Whether the field buffer is packaged into the harvest gate is engine behavior; the UI reports the settled grade.
- Protection capacity and per-night arm limits are engine rules; the UI shows them but cannot raise them.
- Forecast uncertainty is engine weather data; the UI must always show the band and never a false precise low.
