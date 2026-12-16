# Stage 1 — Orientation

Question: does observation expose the run-level enforcement setting and whether the buyer requires
delivery?

## What works

- **source-verified** The sale result discloses the effective setting:
  `deliveryEnforcementEnabled: enforceDelivery` (`markets-tool-sell-spot.ts:951`), and the elevator
  and booking results do the same (`logistics.ts:1266`, `:2060`).
- **source-verified** `get_elevator_matrix` shows per-destination capacity and ranked offers, which is
  what a delivery plan needs.
- **source-verified** `hasDeliveryInfrastructure` and `effectiveDeliveryEnforcement` are state-derived and escalate-only; a caller `false` is echoed in `ignoredArgs` (`markets-tool-sell-spot.ts:861-865`).

## What is missing for an agent

- **source-verified** Nothing in `buildObservation` states whether this run requires delivery; the
  agent learns it only when a sale returns DELIVERY_REQUIRED or from the result echo. There is no
  pre-sale readout of `deliveryEnforcementEnabled(state)`.
- **source-verified** The two computations disagree in the default run (stage 2 vs 3), so the echoed
  `deliveryEnforcementEnabled` is the *local* decision, not the run-level authority.

Fix: publish the run-level flag in observation and make the sale echo the authority, not a local override.
