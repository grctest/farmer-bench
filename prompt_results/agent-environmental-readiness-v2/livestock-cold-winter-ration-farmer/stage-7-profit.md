# Stage 7 — Profit

**Verdict: Winter preparation is consequential; the read used to prepare it is unreliable.**

## Design intent

A fixed-seed 365-day year should reward winter preparation and punish under-feeding through mortality.

## What works

- [source-verified] Cold uplifts, winter ration debits, bedding demand and wind-chill penalties all reach reserve consumption and mortality, so under-feeding costs head and inventory value.
- [committed-artifact] `runner/lifecycle-drivers-environmental.ts` includes a cold-winter ration lens in the environmental driver matrix.

## What is broken or missing for the agent

- [source-verified] An agent preparing from `get_herd_status` sees regime-blind weather (H2), a 2-day bedding window (M3), and `frozenWaterFraction = 0` for confined herds (H1) — three signals that understate winter pressure before the losses land.

## How to fix

- Unify weather, bedding and water-heated inputs across read and tick, then assert a prepared-vs-neglected mortality delta at seed 1.

## Renewal (current source)

Stage is consequential but the preparation signal is still unreliable: `get_herd_status` is now regime-aware, yet it reports a 2-day bedding window (F2) and confined herds show zero frozen water (F1), so an agent can under-prepare for losses that the tick really settles.
