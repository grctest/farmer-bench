# ADR 0004: Autonomy labels and hybrid exclusion

- Status: accepted
- Date: 2026-12-07

## Context

A run can be driven by a model, a person, a person with an advisor, a model proposing with a person approving, or a mix across turns. Results need an honest label, and scored evidence must not silently change class mid-run.

## Decision

Every run carries one autonomy label: `ai`, `ai-assisted`, `human`, `human-advisor`, or `hybrid`.

- Scored runs fix their autonomy mode at creation.
- Practice runs may switch modes between turns.
- A switch between manual and copilot marks the run `hybrid`.
- Hybrid runs are excluded from both boards by default.
- The advisor is an AI call outside the run loop; it returns labeled text, never executable calls, and never alters state or rounds.
- Copilot proposals are dispatched only after explicit human approval or editing.

## Consequences

- Turning a pending turn from copilot to manual does not retroactively relabel already dispatched turns.
- The UI always shows the label next to the run, and the server writes it into the human index.
- Adding a new autonomy source requires updating the label rules and the board filters together.
