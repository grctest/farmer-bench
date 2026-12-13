# <Asset or feature> - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/<source path>` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Supported / Partially supported / Not supported / Needs core work, plus one sentence.

## What the prompt asks for

- Bullet summary of every player-facing requirement in the adapted prompt.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| ... | yes / partial / no | yes / partial / no | yes / partial / no | component, route or module |

## Gaps

- Frontend-fixable gaps, naming the exact screen, component or projection.

## Proposed UX

- Screens, panels, dialogs, verbs, controls, copy and state.
- Describe the primary flow step by step.

## Data and server needs

- `TurnContext` projections, protocol fields, Elysia routes or redactions.

## Accessibility

- Keyboard path, focus, contrast, reduced motion and readable numbers/units.

## Player mental model and learnability

- **Prerequisites:** ...
- **Likely misconception:** ...
- **First success:** ...
- **Teaching order:** ...
- **Safe practice:** ...

## Usability risks

- **<specific mistake>** - prevention: ...; recovery: ...

## Emotional experience and pacing

- **Before:** ...
- **During:** ...
- **After:** ...
- **Peak and ending:** ...

## Juice and feedback moments

- **<moment>** (level N): ...; reduced motion: ...; sound: ...

## Open questions

- ...

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Feature-specific criteria.

## Core dependencies (out of scope)

- Anything that genuinely needs engine, catalog or scoring work.
