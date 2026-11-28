# Stage 6 — Leak check

## Contract

No tool, alert or notice may expose the raw hidden draw.

## Implementation and live-caller chain

`get_wildlife_status` (`tools/registry/wildlife.ts:143-199`) publishes observed pressure, observation age and noisy `values`; `wildlifeAlerts` (`engine/wildlife.ts:710-758`) uses `observedWildlifePressure` (noisy). `get_scouting_history` (`info-economy.ts:645+`) reads info scouting records, not wildlife truth.

## Evidence

- **source-verified + runtime-probed:** no caller returns `wildlifePressure` output; observation values differed from hidden pressure.

## Verdict

**Works.** No leak found. No finding.

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact fixes.
