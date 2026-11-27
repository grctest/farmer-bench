# Stage 8 — Evidence and settlement

Does information gathered through a visible info tool change a decision, not just post a notice?

## What works

- `get_info_network` surfaces sensors/subscriptions/scouting/trials/marketing plan/forecast calibration (`observe.ts:1436-1442`), feeding decisions indirectly. **[source-verified]**
- `scout_field_visit` produces a scouting observation that reaches the spray gate (`src/farmbench/tools/registry/field-work-resistance.ts:119-132`) and settled spray efficacy (`src/farmbench/engine/crop-operations.ts:667-672`) — a real decision effect. **[source-verified]**

## What is broken / missing

- The discovery/gating parity claim is code-structural; no fixed-seed observed probe exists, and `bun` is unavailable. **[environment-verified]**

## Fix

Add a `--seed 1` scripted probe that lists advertised names per phase, invokes `get_info_network` and `scout_field_visit`, and asserts `ok` plus a spray-gate decision change after the visit.
