# Stage 2 — Exposure

Purpose: check the loss is physical and caller-proof. **Verdict: working**

## Design intent

`lat.md/weather.md#Daily weather` (sub-zero nights). [committed-artifact]

## Source verification

- `crop-quality.ts:413-419` bounded loss curve; `:433-444` active/non-freezing/protected short-circuits.
- `agronomy.ts:1588-1592` passes `weather.tMinC` from `weatherForRunDay:763` and event-active `frost`.

## Runtime probe

- -2/-5/-10 C unprotected -> 1%/2.5%/5% loss; all -> 0 when protected. [runtime-probed]

## What works

No caller boolean can set the loss; it is state/weather derived and capped at 5% per night.

## What is broken or missing for an AI agent

No gap at this stage.

## How to fix

None.

## Evidence

[source-verified] + [runtime-probed].

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Functional: rootFrostExposureLossPct (:445) derives loss from tMin and protection.
