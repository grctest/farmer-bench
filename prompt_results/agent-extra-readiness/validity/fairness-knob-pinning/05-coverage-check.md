# Stage 5 — Coverage check

Compare every observing knob to the evidence sections; no knob should be unpinned.

## What works

The five explicit knobs are all required non-null (`:308-319`); hashes are compared across every model (`:287-300`); stance separability is an optional extra that defaults to separable (`:320-325`, added in `d65e9624`).

## What is broken or missing for an AI agent

Catalog and calibration are only indirectly pinned (stage 2). There is no automated coverage check asserting that the set of observation-changing inputs equals the set of pinned fields.

## How to fix it

Publish the knob set as a single constant (e.g. `FAIRNESS_PINNED_KNOBS`) used by both the collector and the gate, and add a coverage test that fails when a new observing knob is added without a corresponding field.

## Evidence

[source-verified] `gates.ts:286-332`; `disclosure.ts:125-152`.
