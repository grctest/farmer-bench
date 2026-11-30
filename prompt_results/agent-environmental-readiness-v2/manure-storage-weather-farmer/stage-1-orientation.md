# Stage 1 — Orientation

Purpose: check the agent can size storage before committing manure. **Verdict: working**

## Design intent

`lat.md/environmental-systems.md#Manure storage and valorization`. [committed-artifact]

## Source verification

- `registry/manure-storage.ts:71-117` status returns dailyGenerationKg (calibrated_per_head), nightFillKg (herd_pool_delta), fillFraction, freeboardKg, daysToFull, windrows, mmpCadence and turnDue.
- `engine/manure-storage.ts:1139` `mmpCadenceView` is live; `manureAlerts:1033` supplies turn-due ids.

## Runtime probe

- `dailyManureKg` for 100 dairy + 50 beef-cow-calf = 3,750 kg/day. [runtime-probed]

## What works

Both estimators are labelled so the agent cannot mistake the status estimate for settlement; prior F2 is fully resolved.

## What is broken or missing for an AI agent

Alert objects lose message/severity/enablingTool (L2).

## How to fix

Return full alert objects (L2).

## Evidence

[source-verified] + [runtime-probed].

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Capacity/freeboard/fill/MMP/turn-due are exposed; alert ids only (Low) remain open.
