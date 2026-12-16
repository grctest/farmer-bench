# Stage 6 — Delegated validators

Question: are domain validators invoked on every tick, tool commit and persisted read, not only a subset?

## What works

- `src/farmbench/engine/state/invariants.ts#assertStateInvariants` is one hub that checks the cross-cutting rules then delegates to per-domain modules (foundation, extra, livestock, community, sensing/marketing/water, waste, manure, advanced systems, insurance, notice dedup, standing reload) in a fixed order; failures attribute to one subsystem (source-verified composition, documented in `lat.md/invariants.md#Invariant hub`).
- At tool commits and persisted reads the whole hub runs.

## What is broken or missing

- On M/A/E ticks in a season the hub is skipped by default (Stage 3), so delegated validators do run on every tool commit and persisted read but not on every tick (F1). This matches the documented "once per day per subsystem" cadence.

## Evidence

- Source-verified: `invariants.ts#assertStateInvariants`; `tick.ts` lines 100–125; `facade.ts` lines 330–345.
