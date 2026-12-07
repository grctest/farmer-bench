# ADR 0003: Separate human and AI leaderboards

- Status: accepted
- Date: 2026-12-07

## Context

Human, copilot, and advisor-assisted play use the same simulation, dispatcher, and scoring as a model run, but they are not the same evaluation. Mixing them into one ranking would make an AI benchmark leaderboard depend on who was at the keyboard.

## Decision

Human playback writes evidence under provider `human` with a separate season/cohort identity. The AI leaderboard input excludes every record whose provider is `human`. A local human board reads human result cards plus a `results/human/.index` wrapper that records autonomy and practice labels. Hybrid and practice records are excluded from ranked human entries.

## Consequences

- The AI board is filtered server-side, not by a UI toggle.
- Human records can never opt into the AI board through the client.
- The sealed AI result schema is unchanged; the human index is an extra wrapper outside `run.sqlite`.
- Comparing AI and human runs is a side-by-side view with separate evidence labels, never a combined rank.
