# Stage 3 — Automation rules

Irrigation timers propose work orders on moisture thresholds; standing Night rules must remain standing.

## Intended behavior

`lat.md/land-water#Farm utilities` and `lat.md/scheduler` describe irrigation-timer proposals and standing Night rules.

## What works now (source-verified)

- **RP-01 FIXED:** `src/farmbench/engine/automation.ts:160-177` cancels proposed `irrigate_run` orders older than `AUTO_CANCEL_PAUSED_DAYS * PHASES_PER_DAY` with reason `automation_stale`, so a new proposal follows on a later dry night. The "fires once then wedges" defect is gone.
- The timer still emits `needs_activation` for a fresh proposal (`:256`) and `already_scheduled` while one is live (`:225`), which is the intended one-active-order behaviour.
- **RP-02 FIXED:** power gating applies before proposal (`:185-211`).

## What is broken or missing now

- No stage-specific defect remains beyond RP-06 schema parity for resume tools (stage 4).

## Exact fixes

1. None required for the timer; keep a regression that a standing timer proposes on two separated dry nights.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
