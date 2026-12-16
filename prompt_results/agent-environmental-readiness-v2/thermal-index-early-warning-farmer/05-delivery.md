# Stage 5 - Delivery

## What works (source-verified)

- Indices and flags appear in the observation projection for every herd, and the foundation read exposes them to native tool callers (`get_herd_status` detail).
- Alerts for heat/cold may appear through herd care/welfare alerts, and warnings precede the Night penalty in the sense that the observation is rebuilt each round.
- The prompt pipeline preserves critical alerts under truncation.

## Gaps for an agent

- Delivery is observation-only: there is no dedicated thermal alert with severity, enabling tool and a margin, and no schema-fallback key for THI/wind-chill on advisory tools (Medium - the prompt's caveat).
- Under prompt truncation the thermal booleans can be dropped with the herd detail; only critical alerts survive (Low).

## Fix

Add a thermal alert (severity from margin, enabling tool, species threshold) to the observation tail and expose `thi`/`windChillC`/`margin` as typed schema keys in `input-schema-fallbacks.ts`.

## Verdict

**Delivered but weakly**.
