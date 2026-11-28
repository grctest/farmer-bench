# Stage 7 — Profit

Question: does a fixed-seed 365-day year make extremes consequential and repair worthwhile?

## Design intent

The lens asks for committed seasonal evidence that structure damage changes NAV and settled energy cash.

## What works (source-verified)

- Damage, NAV write-down and settlement derate are all real mutations, so the underlying mechanics can make extremes consequential.

## What is broken / missing for an AI agent

- **F-01 (High):** the committed lens is `powerLens` (`lifecycle-drivers-environmental.ts:522`, id `:926-932`), a 1-day power/NAV proxy that never triggers a storm, damages a structure or repairs one. `scenario-library.ts#runLensCounterfactual` defaults `days = 1` (`:791`).
- Consequence: no committed artifact compares repaired vs unrepaired structures over a season.

## How to fix

Add a 365-day storm driver that triggers extremes, repairs or neglects structures, and compares NAV plus settled energy cash.

## Previously-reported-now-fixed

None: the 1-day proxy finding still reproduces.
