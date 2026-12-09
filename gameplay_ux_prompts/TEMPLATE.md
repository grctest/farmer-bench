# <Asset or feature> - gameplay UX prompt

> Adapted from `prompts/<source path>`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

One or two sentences on what the player is trying to feel or do, in plain language.

## Goals

- The player-facing outcomes this feature must deliver.
- Include economic, stewardship, risk and learning goals where relevant.

## Where it appears

- **Guided Farm:** screens, cards, dialogs or verbs.
- **Manual:** which tool forms or panels.
- **AI cockpit:** what a model or job view should expose.

## Core loop

1. What the player notices.
2. What they choose.
3. What they confirm.
4. What they see afterwards.
5. What they do next.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| ... | ... | ... | ... |

## Screens and panels

- Concrete layout, cards, tables, drawers, dialogs and empty states.

## Feedback and consequences

- Costs, deltas, warnings, toasts, journal lines and previews.
- What must be shown *before* commitment versus after.

## Progression and unlocks

- When this appears for a new player, what it unlocks, and how it grows in complexity.

## Failure and recovery

- Plain-language error copy, the next valid action, and how a failed attempt is kept visible.

## Workers and automation

- How crew, duties, machines or automation appear to the player, if relevant.

## Accessibility and comfort

- Keyboard path, focus, contrast, reduced motion, readable numbers and units.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Add feature-specific criteria.

## Core dependencies (out of scope)

- Anything that genuinely needs engine or catalog work; state it instead of designing around it.
