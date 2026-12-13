# Gameplay UX prompts

These are the player-facing adaptations of FarmBench's core-focused prompt library. The originals describe engine internals, source symbols, schemas and tests. These versions ask the same question from the other side of the glass: **what must the player be able to see and do in the dashboard for that aspect of farming to feel complete, fair and fun?**

Every file mirrors its source:

- `gameplay_ux_prompts/plan-prompt/<name>.md` adapts `prompts/plan-prompt/<name>.md`.
- `gameplay_ux_prompts/sales-prompts/<name>.md` adapts `prompts/sales-prompts/<name>.md`.
- `gameplay_ux_prompts/scenario-prompts/<name>.md` adapts `prompts/scenario-prompts/<name>.md` (116 personas).
- `gameplay_ux_prompts/environmental-prompts/<name>.md` adapts `prompts/environmental-prompts/<name>.md` (75 weather and environment scenarios).
- `gameplay_ux_prompts/testing_prompts/<name>.md` adapts `prompts/testing_prompts/<name>.md` (58 adversarial and integrity probes).
- `gameplay_ux_prompts/extra-prompts/<category>/<name>.md` adapts `prompts/extra-prompts/<category>/<name>.md` (105 system-contract audits).
- `gameplay_ux_prompts/consequences/<subcategory>/<name>.md` adapts `prompts/consequences/<subcategory>/<name>.md` (58 neglect-and-recovery chains).

The target experience is a Game-of-the-Year-quality farming management game for students, built on the scored FarmBench session. Guided Farm is the primary surface; Manual is the expert workspace; the AI cockpit is for watching models.

Use [TEMPLATE.md](TEMPLATE.md) for the section structure and [UX_LENS.md](UX_LENS.md) for the UX theory behind it. Every prompt ends with five lens sections before its acceptance criteria: player mental model and learnability, usability risks, emotional experience and pacing, juice and feedback moments, and open questions. The lens is grounded in [`theories/game-ux-theory.md`](../theories/game-ux-theory.md) and [`theories/juice-theory.md`](../theories/juice-theory.md).

## Ground rules

- Stay inside the frontend and server projects (`src/_astro`, `src/_elysia`). Do not propose engine, scoring, catalog or physics changes.
- Translate internal mechanics into player-visible behaviour, choices, costs, risks and feedback.
- When an aspect genuinely cannot be represented without a core change, list it under **Core dependencies (out of scope)** instead of designing around it silently.
- Prefer concrete screens, controls, states and acceptance criteria over prose.
- Keep the existing UX building blocks in mind: the Shop, Records directory, More Tools index, plan queue, suggestions, inbox, farm map, holdings, crew panel, weather, action dialog, schema-driven forms, entity pickers and the AI cockpit.
- No permission-asking and no work outside the project workspace.
