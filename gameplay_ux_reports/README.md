# Gameplay UX reports

These are the analyses produced by running the adapted prompt library in [`gameplay_ux_prompts/`](../gameplay_ux_prompts/README.md) against the current FarmBench dashboard.

Every file mirrors its prompt:

- `gameplay_ux_reports/plan-prompt/<name>.md` analyzes `gameplay_ux_prompts/plan-prompt/<name>.md`.
- `gameplay_ux_reports/sales-prompts/<name>.md` analyzes `gameplay_ux_prompts/sales-prompts/<name>.md`.

Each report answers four questions: what the prompt asks the player to do, what the current UI already supports, what is missing on the frontend, and what concrete screens/flows/server projections would close the gap. Engine-owned items are listed separately as core dependencies.

Use [TEMPLATE.md](TEMPLATE.md) for the section structure.
