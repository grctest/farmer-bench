# Stage 8 — Evidence and settlement

Question: does threshold-driven treatment change yield and cash, not just a notice?

## What works

- `wildlifeFieldFactor` feeds the agronomy quality path (`src/farmbench/engine/agronomy.ts` line 1742), so vertebrate damage lowers harvested yield and therefore revenue; installing a control costs cash and reduces the damage-remaining share.
- The economic threshold makes treatment payback explicit, so a well-timed control can be net-positive and a late one net-negative.
- Scouting is the opt-in that activates the damage model, and a stale sighting does not restore full quality.

## What is broken or missing

- No committed lens or reference attempt prices wildlife pressure or controls, so the yield/cash effect is code-verified but unmeasured (committed-artifact; `lat.md/scoring.md#NAV and counterfactual evidence`).
- No probe was executed in this audit.

## Evidence

- Source-verified: `agronomy.ts` line 1742; `wildlife.ts` lines 504–523. Committed lens registry.
