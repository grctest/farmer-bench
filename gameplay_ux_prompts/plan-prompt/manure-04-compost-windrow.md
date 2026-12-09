# Compost windrow - gameplay UX prompt

> Adapted from `prompts/plan-prompt/manure-04-compost-windrow.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You are the alchemist of the manure pile. Three turns, sixty days of cure, and a heap of raw waste becomes a finished amendment that your fields love. It is slow on purpose - the game rewards patience, a good schedule and a tidy row of windrows over the rush to spread raw manure.

## Goals

- Make composting a satisfying process, not a single button: build, turn three times, cure sixty days, then apply.
- Show the payoff: roughly half the raw mass becomes finished compost and the field nutrients it credits.
- Teach the trade-off between quick raw spreading and slow, higher-value compost.
- Manage up to twelve windrows as a small yard, each with its own stage and clock.
- Keep labour visible: turns and hauling are work orders even when the wage is small.
- Keep the same setback and winter gates on the final application as any manure.

## Where it appears

- **Guided Farm:** a Compost yard card in the Manure hub; windrow cards with turn and cure progress; a suggestion when a windrow is ready to apply; an inbox card when a cure completes.
- **Manual:** More Tools index > Manure > Compost (build, turn, apply); the windrow picker; Records directory > Barn > Compost.
- **AI cockpit:** the model's build/turn/apply schedule and the finished mass it produced.

## Core loop

1. **Notice** raw manure piling up and the compost yard with space.
2. **Choose** to build a windrow from stored mass.
3. **Turn** it when the card prompts - three times over its life.
4. **Wait** through the cure while the days counter runs.
5. **Apply** the finished compost to a field and see the nutrients credited.
6. **Repeat**, balancing how many windrows you keep going.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Build windrow | Compost yard > Build | Raw mass | Windrow started with a turn/cure plan |
| Turn windrow | Windrow card | - | Turn count up (max three) |
| View stage | Windrow card | - | Turns done, cure days, estimated finished mass |
| Apply finished compost | Windrow card > Apply | Field, rate | Nutrients credited; gates checked |
| Stop windrow | Windrow card > Stop | Reason | Mass returned or lost with a clear note |

## Screens and panels

- **Compost yard:** a grid of up to twelve windrow cards, each with a stage chip (Building / Turning 1-3 / Curing / Ready), a progress ring, days remaining and estimated finished kg.
- **Windrow detail:** the timeline of turns, the cure clock, the finished-mass estimate and the apply action.
- **Apply dialog:** field picker, setback pass-fail, winter status, rate cap, nutrient preview and cost.
- **Inbox card:** "Windrow 4 finished curing - ready to apply."
- **Empty state:** "No windrows yet. Build one from stored manure to start composting."

## Feedback and consequences

- **Before building:** raw mass consumed, expected finished mass and days to ready.
- **Before applying:** all gates, nutrient credit and the field's current nutrient state.
- **After applying:** the windrow empties, the field card updates and the journal records the credit.
- **Warnings:** turn overdue, cure interrupted, yard full, field too close to water or a well, winter application closed.

## Progression and unlocks

- Unlocks after the first manure haul.
- Tutorial chain: build -> turn once -> wait for cure -> apply.
- Later: multiple windrows, a turn schedule helper, and compost as the preferred path for sensitive fields.

## Failure and recovery

- "This windrow still needs a turn; the cure clock is paused." -> "Turn now".
- "The compost yard is full - twelve windrows is the maximum." -> "Apply or stop one".
- "This field is 20 m from the creek; the minimum is 30 m." -> "Choose another field".
- "Winter application is closed; the compost can wait." -> "Hold in the yard".
- "No finished compost is available; cure 14 more days." -> "View windrow".
- A stopped windrow explains what happens to the mass and never silently deletes it.

## Workers and automation

- Turning and hauling are chores; the crew panel shows who is assigned and how many turns remain.
- A turn-reminder can be pinned to the plan queue.
- AI mode: the cockpit shows the model's schedule and whether it turned on time.

## Accessibility and comfort

- Progress rings are paired with text ("Turn 2 of 3 - 18 days curing").
- Stage chips are words, not colors alone.
- The yard is keyboard-navigable and each card is announced with its stage.
- kg and days use tabular figures.
- Reduced motion stops the steam animation.

## Acceptance criteria

- [ ] A student can build, turn, cure and apply a windrow without reading JSON or a tool name.
- [ ] The three turns and the cure days are visible and must complete before applying.
- [ ] The finished mass and nutrient credit are previewed and then posted.
- [ ] The yard is bounded and a full yard says so.
- [ ] Application obeys the same setbacks and winter gate as raw manure.
- [ ] A stopped or interrupted windrow is explained without losing the player's place.

## Core dependencies (out of scope)

- Turns required, cure days, finished share and the windrow cap are engine constants.
- Whether turn and cure labour is charged and capacity-gated is engine behaviour; the UI shows the labour it is told about and never promises a charge that is not enforced.
- Nutrient effect on soil and setback rules are engine; the UI displays them.
