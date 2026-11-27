# Stage 7 — Profit

**Question:** does a fixed-seed 365-day year reward protecting young stock and punish neglect through losses?

## Source-verified consequentiality

- Bedding stamps, brooder temperature and creep-warmth flags are paid, persisted mutations (`perform_animal_care`, `manage_livestock action=microclimate`) that change `headLost`, `healthPenalty` and condition (`livestock-husbandry.ts:457-472,539-551`).
- Live-stock losses and health changes feed cull/market value and welfare premiums (`lat.md/livestock-systems#Welfare and husbandry`), so neonatal protection is NAV-relevant rather than cosmetic.
- `lat.md/nutrient-herd-detail#Reserves and mortality` confirms `dailyMortality` and `conditionDrift` are the live settlement authorities.

## Evidence limitation

- The persona counterfactual is `herdLens('cold-wet-newborn-farmer', 'herd health + value', HEALTHY, WEAK, ['bedded','chilled'])` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:807-810`), a declarative opening-state health patch evaluated by `computeNav` (`:120-136`) — not a season in which bedding/brooders prevent neonatal deaths.
- Root `README.md` reports the scripted driver unprofitable on seeds 1–3 and the benchmark partial.

## Runtime status

**Runtime-probed: none.** `bun` unavailable; no seed-1 run, dispatch or lens execution was performed. All claims are source-verified.

**Verdict:** mechanically consequential; end-to-end profit reward for neonatal protection is **unproven**.
