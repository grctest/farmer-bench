# Cut flowers (repeat-cut bouquet flowers) - gameplay UX prompt

> Adapted from `prompts/plan-prompt/crops-16-cut-flowers.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You are the florist-farmer: four flushes of bloom, armfuls of bouquets, and a cold room that decides whether tonight's harvest is premium or compost. The joy is in timing - cutting at the exact bloom, rushing bunches into the cooler, and selling each one at the grade it earned.

## Goals

- Plan four cuttings per season and manage the stand so it regrows after each cut.
- Cut at the flowering stage, not too early (short stems) or too late (faded, seeding blooms).
- Grade bunches honestly (a/b/c/cull) and understand what each grade earns.
- Move bunches into the cold chain fast and keep temperature and humidity in range.
- Learn why a warm cooler quietly destroys value overnight.

## Where it appears

- **Guided Farm:** a "Cut flowers" field card with a four-cut counter and bloom meter, a Cooler card under holdings, and a Florist Orders inbox.
- **Manual:** the crop guide record, cut work order, grade inspector, cooler hold action and florist market sale.
- **AI cockpit:** a per-cut cycle view of bloom decisions, cooler nights, grades and bunch sales.

## Core loop

1. **Notice:** the field card shows cut number (1 of 4), bloom percentage, predicted flowering date and water stress.
2. **Choose:** cut now or wait, which zones, and whether cooler space exists.
3. **Confirm:** crew hours, the flower cutter, and reserved cooler space.
4. **See:** bunch count, grade mix, cooler temperature and a freshness countdown.
5. **Next:** sell, hold, or cull, then plan the next flush.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Cut blooms | Field card "Cut" | Crew, cutter, zone | Creates a bunch lot for this cut |
| Grade bunches | Lot drawer | a / b / c / cull | Grade recorded per bunch lot |
| Move to cooler | Lot drawer "Cool" | Cooler slot | Cold storage starts the decay clock |
| Hold in cooler | Cooler card | Nights | Maintains temperature and humidity |
| Sell bunches | Florist order or Market | Buyer, grade, quantity | Cash or receivable |
| Discard culls | Lot drawer | - | Removes unsellable bunches |

## Screens and panels

- **Field card:** four cut-progress dots, a bloom meter, stem-length outlook, days to next cut and stand health.
- **Cut review dialog:** bunch estimate, predicted grade mix, cooler-space check and weather risk (rain or heat on open blooms).
- **Cooler:** capacity in bunches, a temperature and humidity gauge, and shelves by lot with days held and a freshness bar. Warm shelves carry a clear warning.
- **Grade inspector:** stems, bloom condition and defects with a picture and description for each grade.
- **Florist buyer panel:** standing orders, price per bunch by grade and contract terms.
- **Season recap:** bunches sold by grade, cooler losses, and the best cut of the year.

## Feedback and consequences

- **Before cutting:** bunch estimate and grade range. If the cooler is full, the cut is blocked with "Free space or cull first", not a dead end.
- **After cutting:** a mandatory "Cool now" step with a countdown; delays show a freshness penalty immediately.
- **Nightly:** a cooler report. Warm nights visibly reduce grade, and the loss is attributed to the cooler, not a mystery.
- **Sale:** price by grade, with cull clearly earning little or nothing and explaining why.
- **Regrowth:** after each cut, "Cut 2 of 4" and the next bloom estimate appear on the field card.

## Progression and unlocks

- The first cut is guided end to end: cut, grade, cool, sell.
- Grading detail unlocks after cut 1; cooler management after the first hold; florist contracts after the first sale; four-cut planning after a full season.

## Failure and recovery

- Cutting too early explains short stems and a low grade; cutting too late explains faded or seeding blooms.
- A warm cooler causes decay that must be salvageable by selling a lower grade, with the loss shown.
- A full cooler blocks new cuts with actionable options: sell, discard culls, or hold.
- After cut 4 the stand stops regrowing: the season summary explains it and offers termination or next planting.
- A rejected bunch lot offers a lower outlet or compost - never a cash mint.

## Workers and automation

- Cutting crew hours are a real cost on the cut dialog, with a hired-crew card as fallback.
- Cooler upkeep runs overnight; the player manages capacity and temperature, not the clock itself.
- The advisor may suggest the best cut day, but Manual mode never auto-cuts.

## Accessibility and comfort

- The bloom meter shows a text percentage and stage name.
- Grade badges pair letters with words ("A - premium") and shape, not color alone.
- Cooler temperature is announced on focus and in the nightly summary.
- Full keyboard path through cut, grade, cool and sell; reduced motion stops bloom animations but keeps values.

## Acceptance criteria

- [ ] A student can cut, grade, cool and sell bunches without reading JSON or a tool name.
- [ ] Cooler capacity is checked before a cut is confirmed.
- [ ] Every bunch lot shows grade, cooler history and price before sale.
- [ ] The four-cut counter and regrowth are visible after each cut.
- [ ] Cull handling is clear and never pays cash.
- [ ] Warm-cooler losses are attributed and recoverable.
- [ ] The flow works keyboard-only with reduced motion.

## Core dependencies (out of scope)

- The cut counter must be published in field status for the four-cut UI to be truthful.
- A hard cooling gate immediately after cutting is a core guarantee; without it the UI can warn but cannot enforce.
- A bunch unit with florist grades, a bunch-denominated cooler and nightly decay must exist server-side.
- Per-cut Celsius GDD and the flowering maturity gate must be exposed, or the bloom meter is decoration.
