# Stage 4 — Reopening

Question: does trafficability follow the retained water so field work is genuinely delayed?

## What works

- **source-verified** `isTrafficable(soil)` blocks on WFPS ≥ 0.75 or available water ≥ 0.85, and the agronomy pass persists `field.trafficable` from live soil each tick; higher retention keeps soil wetter longer, so the block persists.
- **source-verified** `drainageTrafficabilityGain` (bounded 0..0.25 by the drainage invariant) lets a working tile reopen a field sooner than undrained soil, and a blocked/controlled outlet reduces that benefit.
- **source-verified** the scheduler refuses or pauses untrafficable orders (see the mud-trafficability audit), so the delay is operational, not cosmetic.

## Gaps

- There is no explicit "days of delay" attribution for an outlet setting; the agent sees trafficability but cannot tell that closing the outlet cost two days.
- `drainageTrafficabilityGain` is read from the drainage record, not from the current retained water, so a fully retained field still gets the full reopen gain.

## Fix

- Scale `drainageTrafficabilityGain` by the effective coefficient (or by `1 − retention`) so a closed outlet reopens slower.

## Evidence

source-verified.
