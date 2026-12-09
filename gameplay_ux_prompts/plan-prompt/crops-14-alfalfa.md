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

## Acceptance criteria

- [ ] A student can cut, bale, store and sell a hay lot without reading JSON or a tool name.
- [ ] The cut planner shows a cure forecast and a cut-now-versus-wait comparison before commitment.
- [ ] Wet baling shows the combustion risk and requires an explicit confirmation.
- [ ] Every cut produces a visible windrow and lot plus a journal/inbox entry that can be inspected.
- [ ] Stand age and its effect on next season's cuts are visible on the field card.
- [ ] Grade discounts appear on the sale ticket, not only in the ledger.
- [ ] The rotation bonus is previewed when planning the following crop.
- [ ] The full loop is completable with a keyboard only.

## Core dependencies (out of scope)

- Per-cut GDD windows and stand-age decay must be exposed in field status for the calendar strip to be honest.
- Hay moisture, heating/combustion and rain-damage grading need engine support to show real consequences.
- The rotation quality bonus must be readable at plan time.
- If the forage cutter is not a distinct machine scope, the cut action cannot be trusted to reject a combine - that is a core guarantee, not a UI choice.
