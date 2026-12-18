# Stage 7 - Profit

Design basis: `lat.md/scoring.md`, `lat.md/environmental-systems.md#Environmental readiness integration`, `lat.md/nutrient-herd-detail.md#Reserves and mortality`.

## Assessment

- Frozen water has real economics in the live paths: reduced drinkable share -> lower water sufficiency -> production loss, condition drift (-0.35/day at zero), water-cause mortality (0.035/day at zero) and blocked rotation. Heater installation and thaw/fill are real cash posts. All of this settles through `updateLivestock` and the ledger (source-verified, stages 2-6).
- The reward gradient is inverted by permanent heating: a 1,800-cent thaw (or a free `heated: true` fill) makes the herd freeze-immune for the rest of the season, while the intended 3,500-cent heater buys the same permanent immunity. After one purchase there is no recurring cost or risk to plan around (finding SW-1).
- The published counterfactual lens for this prompt (`herdLens('stock-water-freezing-farmer', 'herd health + value', HEALTHY, WEAK, ['watered', 'frozen'])`, `src/farmbench/runner/lifecycle-drivers-environmental.ts` lines ~936-942) does not exercise freezing, troughs, heaters or reserves. `HEALTHY`/`WEAK` only patch `healthPct`, `valueCents` and `feedReserveValueCents` (lines ~762-771), the lens runs one day (`horizonDays` default 1 in `runner/scenario-library.ts#runLensCounterfactual`), and `proxy` is not set, so the NAV delta is a guaranteed artefact of the value patch rather than evidence that the freeze mechanic pays (finding SW-10).
- No fixed-seed 365-day run was executed for this re-audit (static compute limit). The prior report's reference that seed-1-style baseline runs are unprofitable (`docs/reference/scripted-year-baseline.json`) remains **committed-artifact**, not re-probed.

## Assessment of the edge

The mechanic itself is live and consequential, so a water-secure herd genuinely outperforms a frozen one within a season. The decision edge an agent should face - pay for heat, stock reserves, rotate off frozen paddocks - is present but shallow: heat is permanent and cheap, the freeze alert arrives after the loss, and the published counterfactual does not measure any of it. Fixing SW-1 (day-scoped thaw, no caller-persisted `heated`) and SW-2 (forecast-driven alert) would restore a real winter-water decision.
