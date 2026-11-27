# Stage 7 — Profit

**Question:** does a fixed-seed 365-day year reward winter preparation and punish under-feeding through mortality?

## Source-verified consequentiality

- Cold uplifts increase stored-feed demand and trigger inventory top-ups with real cash charges (`livestock-tick.ts:993-1018`).
- Wind-chill and thermal penalties feed `conditionDrift` and `dailyMortality` (`livestock-reserves.ts:136-188,194-269`), so under-prepared herds lose live head and condition; `lat.md/nutrient-herd-detail#Reserves and mortality` confirms these are the live settlement authorities.
- Housing/bedding mitigation and trough heaters are priced tools (`move_herd`, `manage_water_ops heater`, `manage_livestock microclimate`), so preparation has a real cost versus avoided loss.

## Evidence limitation

- The persona counterfactual is `herdLens('livestock-cold-winter-ration-farmer', 'herd feed reserve + health', HEALTHY, WEAK, ['full-ration','short-ration'])` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:811-817`), a declarative opening-state patch evaluated by `computeNav` (`:120-136`) — not a winter played with and without rations.
- Root `README.md` reports the scripted driver unprofitable on seeds 1–3 and the benchmark partial.

## Runtime status

**Runtime-probed: none.** `bun` unavailable; no seed-1 winter run, dispatch or lens execution was performed. All claims are source-verified.

**Verdict:** mechanically consequential; end-to-end profit reward for winter preparation is **unproven**.
