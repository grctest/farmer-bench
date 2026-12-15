# Alfalfa (perennial forage) - gameplay UX prompt

> Adapted from `prompts/plan-prompt/crops-14-alfalfa.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You plant hay once and live with the stand for years. The fantasy is quiet forage mastery: reading the sky, timing four cuttings, feeling the windrow before you bale, and leaving a legume legacy that boosts the next crop. It should feel like caring for a long-lived field, not running a spreadsheet of cuttings.

## Goals

- Establish a perennial stand and harvest four cuttings (May, June, August, September) across multiple years.
- Make cut and bale decisions from an in-game cure-window forecast rather than guesswork.
- Protect hay quality: chase US No.1 premiums and avoid rain damage and wet baling.
- Treat the stand as a living asset: correct pH, maintained P/K, trafficable ground, visible stand age.
- Learn why a legume needs no nitrogen, why wet hay is a fire risk, and why alfalfa is a gift to the following crop.

## Where it appears

- **Guided Farm:** an "Alfalfa stand" field card with a four-cut calendar strip, a Hay Barn card under holdings, and a step-by-step Cut -> Cure -> Bale -> Store sequence for the first season.
- **Manual:** the crop guide record, field status panel, work-order actions for cutting and baling, a lime/fertilizer plan, hay lot sale, and a stand review panel.
- **AI cockpit:** a per-cut decision log with field snapshots, moisture readings, grade outcomes and a stand-age timeline, so a model's choices can be watched and compared.

## Core loop

1. **Notice:** the field card shows the next cut window, stage, moisture trend and rain risk.
2. **Choose:** cut now, wait, or skip this cut; later, bale when the moisture band is right.
3. **Confirm:** a preview of expected tonnes, grade risk, crew and machine hours.
4. **See:** a windrow appears, rain events hit or miss it, the moisture meter moves, and the lot earns a grade.
5. **Next:** store or sell, plan the next cut, and review stand age before deciding to rotate.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Cut forage | Field card "Cut" or plan queue | Field, forage cutter, crew | Creates a curing windrow and books machine hours |
| Bale hay | Windrow card "Bale" | Current moisture reading, baler | Creates hay bales with a moisture and grade record |
| Store hay | Lot drawer "Store" | Hay barn space | Stored lot with a heat and spoilage clock |
| Sell lot | Lot drawer -> Market | Buyer or contract, tonnes | Cash or receivable plus a settlement ticket |
| Apply lime | Action dialog | Tonnes, cost | Raises pH and improves future quality |
| Apply P/K | Action dialog | Rate, cost | Maintains yield across cuts |
| Replant | Stand panel | Seed (17.5 lb/ac), machine | Starts a fresh stand after failure |
| View cure forecast | Field card forecast strip | - | Five-day rain and humidity outlook |

- **Cut planner controls:** cut day is a select of the forecast's open days, not a typed date; field, cutter, crew and baler are pickers that list only what is free today, with a busy machine shown disabled and the reason in the option.
- **Bale and sale numbers:** the moisture reading is read-only with a % unit; sell tonnes are bounded by the lot's stored tonnes (step 0.1 t) and default to the full lot; replant seed defaults to 17.5 lb/ac scaled to the field's acreage; lime tonnes default to the rate that closes the pH gap (0-4 t/ac) with cost per tonne shown live.

## Screens and panels

- **Alfalfa field card:** acreage, "Year 2 of 3" stand badge, cuts remaining, per-cut stage chips, soil pH chip, trafficability chip, next-cut countdown.
- **Cut planner sheet:** predicted bloom date, cut window, five-day cure forecast with rain icons, and a side-by-side "cut today vs wait two days" comparison (expected tonnes, grade risk, effect on the next cut), plus machine and crew requirements.
- **Hay moisture meter:** a gauge with four labelled bands - too dry (<14%), ideal (14-16%), safe (15-18%), risky (>18%), hazardous (>22%) - each with an icon and plain-language copy, never color alone.
- **Hay barn:** capacity bar and a lot table (lot, tonnes, moisture, grade, days stored, heat risk) with a "check for heating" action on suspicious lots.
- **Sale ticket:** grade badge, tonnes, price, moisture discount, freight and net.
- **Stand review:** at dormancy, show stand age, cuts taken, average grade, and a "keep or rotate" recommendation that explains the +2% quality bonus to the next crop.
- **Guide page:** "Why alfalfa is different" - perennial, nitrogen-fixing, four cuts, hay not grain.

## Feedback and consequences

- **Before cutting:** expected tonne range, rain risk, and what a late cut costs in quality and the next cut's timing.
- **Before baling:** a moisture chip and a named risk. Baling above 22% triggers a red confirmation that says "spontaneous combustion risk" and offers to dry first or bale anyway.
- **After cutting:** a windrow card, a journal line, and an inbox receipt with machine hours and fuel.
- **Rain on the windrow:** a visible event, a grade downgrade, and a recovery option (turn or dry) when available.
- **After sale:** the sale ticket and ledger line. US No.2 and Sample must visibly show their discount, not just quietly pay less.
- **Stand aging:** each season's card shows the decline in cut potential. Never hide the floor behind a friendly number.
- **Receipt stage:** the bale, store and sale dialogs keep their result inside the dialog - tonnes, moisture, grade, price and net - with "Do another lot"; the windrow card behind it updates instead of the dialog closing into a toast.
- **Deal on the Review step:** the cut planner restates field, chosen day, expected tonne range and grade risk on one screen before the blade drops; the bale confirmation restates moisture and the heat risk before the bale is tied.

## Progression and unlocks

- First season: a guided single cut with the bale and store steps explained.
- After the first successful bale: multi-cut planning and the cut calendar strip unlock.
- After the first full harvest: the hay barn, hay buyers and crop insurance appear.
- At stand year 3: rotation planning unlocks with a preview of the legume bonus for the next crop.
- Complexity grows from "cut and bale" to moisture judgement, rain windows, P/K planning and the rotate-or-keep decision.

## Failure and recovery

- Rain-damaged hay is downgraded, not deleted: the player can sell at a discount or re-dry when equipment exists.
- Wet bales raise a heat alert. If ignored, a barn fire event can occur; recovery is "check hay", sell or discard, and an insurance claim where available.
- Failed establishment explains the likely cause (crusting, dry seedbed, late planting) and offers Replant.
- An aged-out stand offers "Rotate out" with the next-crop bonus shown, never a dead end.
- A rejected buyer lot shows a fallback outlet and the contract fallback clearly labelled as such.
- Errors are plain sentences with a next action, never a bare code.

## Workers and automation

- The crew panel assigns workers to cut and bale, with a hired baler contractor card showing quote and lead time.
- The plan queue can schedule cuts by window, and the advisor or copilot may suggest "cut when the cure window opens". Manual mode never acts on its own.

## Accessibility and comfort

- Full keyboard route from field card to cut planner to confirm; focus moves into the dialog and returns to the card on close.
- Moisture bands use label, icon and pattern in addition to color.
- Numbers use tabular figures with units (t, ac, %, $/t).
- Reduced motion disables weather-map animation and shows a text forecast summary instead.
- Screen readers announce cut results and inbox receipts; all controls are native or explicitly roled, with AA contrast.
- The cut planner, moisture meter and hay barn fit 360 px in one column with no horizontal overflow; the moisture input and band chips are at least 44 px tall.
- Axe reports no serious or critical violations with the cut planner open; the moisture chip's accessible name carries the number and band ("24 percent, severe - above 22"), matching its visible text.

## Player mental model and learnability

- **Prerequisites:** the student can read a field card, knows hay is not grain, and has seen a moisture reading on a harvested lot.
- **Likely misconception:** hay is safe once it is dry enough to bale. The hay barn shows heat risk and the meter names the hazardous band above 22%.
- **First success:** take one guided cut, watch the windrow cure, bale inside the 15–18% safe band and store it without a heat alert.
- **Teaching order:** the four-cut calendar, curing and moisture bands, baling and storage heat, P/K and pH, stand age and the rotation bonus.
- **Safe practice:** the first cut is a single guided sequence, and "cut today vs wait two days" shows both outcomes before the blade drops.

## Usability risks

- **Baling wet hay** - prevention: the moisture meter names the band and a red confirmation says "spontaneous combustion risk"; recovery: it offers to dry first or bale anyway with the risk recorded.
- **Cutting into a rain window** - prevention: the five-day cure forecast sits on the cut planner; recovery: rain on the windrow shows a grade downgrade and a turn or dry option.
- **Mistaking stand-age decline for a bad year** - prevention: the "Year 2 of 3" badge and per-season cut potential stay visible; recovery: the stand review explains the rotate-out bonus.
- **Selling a discounted lot without noticing** - prevention: the sale ticket shows grade and moisture discount; recovery: the lot drawer keeps the ticket inspectable.
- **A disabled Cut or Bale with no visible reason** - prevention: the button names the missing crew, machine or open window on its face; recovery: the same line links to the crew panel or the next open day.
- **A missing moisture reading read as dry** - prevention: the meter says "no reading" and blocks baling instead of showing 0%; recovery: it offers a re-test or a bale-anyway with the risk recorded.

## Emotional experience and pacing

- **Before:** quiet anticipation - reading the sky before the first cut.
- **During:** attentive curing, with the moisture meter as the main instrument.
- **After:** satisfaction at a clean US No.1 lot, or an honest cost when rain got there first.
- **Peak and ending:** the bale coming in at the right moisture is the peak; the stand review's keep-or-rotate call is the ending. Remove the feeling that a perennial stand is a spreadsheet.

## Juice and feedback moments

- **Windrow cures** (level 2): the moisture gauge eases from risky to ideal across the day; reduced motion: numeric band only; sound: none.
- **Bale formed** (level 2): the windrow compresses into a bale with its moisture and grade record; reduced motion: the bale card appears; sound: opt-in baler thump.
- **Wet-bale confirmation** (level 1): the red confirmation holds the risky number and the dry-first option; reduced motion: same; sound: none.

## Open questions

- Is the 14–16% ideal band narrow enough to teach judgement without feeling like a trick?
- How loud should the barn-fire consequence be before it becomes punishment rather than a lesson?
- Do players understand stand age as an asset, or only as a countdown to replant?

## Acceptance criteria

- [ ] A student can cut, bale, store and sell a hay lot without reading JSON or a tool name.
- [ ] The cut planner shows a cure forecast and a cut-now-versus-wait comparison before commitment.
- [ ] Wet baling shows the combustion risk and requires an explicit confirmation.
- [ ] Every cut produces a visible windrow and lot plus a journal/inbox entry that can be inspected.
- [ ] Stand age and its effect on next season's cuts are visible on the field card.
- [ ] Grade discounts appear on the sale ticket, not only in the ledger.
- [ ] The rotation bonus is previewed when planning the following crop.
- [ ] The full loop is completable with a keyboard only.
- [ ] Field, cutter, crew and baler are pickers; no player surface accepts a typed field or machine id.
- [ ] Bale moisture is bounded (8-30%), unit-labelled (%), and the sell quantity is bounded by the stored lot.
- [ ] The cut planner's tonne figure is labelled an estimate and the receipt shows the settled tonnes, grade and price.
- [ ] The cut planner and hay barn at 360 px have no horizontal overflow and no serious or critical axe violations.
- [ ] Escape closes every hay dialog and returns focus to the windrow or field card with the draft intact.

## Core dependencies (out of scope)

- Per-cut GDD windows and stand-age decay must be exposed in field status for the calendar strip to be honest.
- Hay moisture, heating/combustion and rain-damage grading need engine support to show real consequences.
- The rotation quality bonus must be readable at plan time.
- If the forage cutter is not a distinct machine scope, the cut action cannot be trusted to reject a combine - that is a core guarantee, not a UI choice.
