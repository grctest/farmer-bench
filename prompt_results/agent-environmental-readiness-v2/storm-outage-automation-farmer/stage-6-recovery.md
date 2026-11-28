# Stage 6 — Recovery

Question: does power restore and automation resume after the outage ends, with fuel accounted?

## Design intent

`lat.md/land-water.md` defines outage recovery as fuel-consuming and bounded.

## What works (source-verified)

- `advancePowerNight` decrements `outageDaysRemaining`, sets `gridUp: true` and clears `cause` at zero (`:263-266`), while fuel is reduced by the litres actually burned and the ledger is balanced (`:247-279`).
- Automation resumes naturally once `gridUp` is true (no skip reason).

## What is broken / missing for an AI agent

- No explicit recovery/resume notice is published, and the last-night execution readout is absent (F-05), so the agent cannot distinguish "resumed" from "never skipped".

## How to fix

Emit a `POWER_RESTORED` notice with the resumed rule count at recovery.
