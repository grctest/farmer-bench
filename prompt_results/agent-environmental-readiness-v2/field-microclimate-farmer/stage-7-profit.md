# Stage 7 — Profit

**Question:** does a fixed-seed 365-day year make per-field microclimate consequential so identical regional weather yields different field results?

## Source-verified consequentiality

- `fieldWeather` changes per-field tMin/tMax/precip from the same regional day (`weather.ts:730-786`); those values feed crop GDD and quality (`agronomy.ts:880-890`, `agronomy-field-weather.ts:94-104`).
- `hailDamageForField` scales damage by the field multiplier (`weather.ts:1318-1327`) and `crop-completion.ts:1592-1640` prices field-specific harvest moisture into the lot. These are real NAV-relevant settlements.
- The published field profile catalog (`weather.ts:640-683`) has materially different drydown (0 vs 0.72 %/day) and hail multipliers (0.85 vs 1.45), so differentiation is substantive when applied.

## Evidence limitation

- The persona counterfactual is `cropLens('field-microclimate-farmer', 'growing crops yield', 160, 80, ['sheltered','exposed'])` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:803-806`). It is a declarative yield patch (`lifecycle-drivers-environmental.ts:441-455`) evaluated by `computeNav` on two opening states (`:120-136`) — not a season in which two fields share weather and diverge.
- Root `README.md` reports the scripted driver unprofitable on seeds 1–3. No fixed-seed two-field microclimate comparison is committed.

## Runtime status

**Runtime-probed: none.** `bun` unavailable; no seeded run, dispatch or lens execution was performed. All claims are source-verified.

**Verdict:** mechanically consequential; end-to-end profit differentiation is **unproven** and requires agent-authored profiles beyond the default single field.
