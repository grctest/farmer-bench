# Stage 7 - Profit

Does a fixed-seed 365-day year reward shearing and hygiene and punish
fly/lameness through health and condition loss, or is it cosmetic?

Source-only: no season was run for this audit (RULES.md), so this is a
mechanics argument, not a measured P&L.

## What reaches the P&L

- Fly-season penalties add health loss and species mortality for ruminants
  (`livestock-husbandry.ts:889-903`), and mortality settles through
  `settleMortality` in the Night tick.
- A stale footbath in the wet adds 0.25 health/day
  (`livestock-husbandry.ts:904-918`), and cull-level lameness adds 0.25/day
  (`LAMENESS_HEALTH_PENALTY`).
- Shearing pays wool value and relieves heat intake and fly mortality
  (`livestock-husbandry.ts:896-902`, `1806-1826`).
- Paid actions have real costs: footbath 1,000, hygiene 1,200 plus care,
  remediation 3,500.

## What is cosmetic or mispriced

1. **One footbath mutes the fly hazard.** A 1,000-cent footbath removes the
   fly-strike penalty and mortality (stage 2) without any fly control, so the
   optimization is "buy the wrong thing once", not "manage the season".
2. **Hygiene is unpaid in the lens.** Barn hygiene costs cash but changes no
   fly or lameness penalty (stage 3), so it cannot improve the score it is
   advertised against.
3. **Shear relief is season-blind.** A flat 120-day window can cover a season
   it should not (stage 4).
4. **The husbandry counterfactual is a static herd patch.**
   `runner/lifecycle-drivers-environmental.ts` registers
   `weather-fly-lameness-farmer` through `herdLens` with `HEALTHY` vs `WEAK`
   patches; it shows the value seam, not a 365-day managed-vs-unmanaged run.

## Verdict

The pressure is live and costly, but the management levers are not reliably
connected: the cheapest action suppresses the hazard, the hygiene action does
not reach it, and the shear window is season-blind. The year does not yet
reward good weather-driven husbandry.

## Fixes

- Fix the programme hazard gating (stage 2).
- Wire bedding/pest state into lameness and discipline (stage 3).
- Make shear relief season-aware (stage 4).
- Add a fixed-seed reference season asserting the signed NAV difference
  between a managed and an unmanaged herd.
