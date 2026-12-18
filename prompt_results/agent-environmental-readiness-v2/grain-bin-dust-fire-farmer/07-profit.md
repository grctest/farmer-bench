# Stage 7 — Profit

Question: does a fixed-seed 365-day year reward cooling and drying and punish hot bins?

## What works

- **source-verified** both sides settle: aeration and drying cost fan/fuel cash and lower moisture (`storage.ts:1705-1749`, `storage.ts:1151-1703`), while hot wet bins accrue the mycotoxin index, wet-bin spoilage, silo-heating loss and grade haircuts (`market-system.ts:602-747`, `drying.ts:1330-1473`). The dust entry loss and the Night explosion additionally post real ledger losses.
- **source-verified** two paired bin lenses now exist: `grain-bin-dust-fire-farmer` (safe-bin vs dust-fire, with a `smoke_damaged` arm) and `ambient-humidity-aeration-farmer`, both exported through `COUNTERFACTUAL_LENSES` (`lifecycle-drivers-environmental.ts:1060-1066, 1114-1120, 1613-1624`). This closes the previous F3 in the narrow sense.

## Gaps

- The lenses are **declarative opening-state lot proxies** evaluated by `computeNav` (value 120,000 vs 30,000; 110,000 vs 35,000), not a 365-day bin simulation. They prove that the grade/value distinction moves NAV, not that cooling and drying pay over a season.
- Aeration can *rewet* grain for free in humid weather (M6), so the "cooling and drying are rewarded" claim depends on ambient humidity and can reverse with no counterfactual to teach the agent that.
- Heat damage is effectively unreachable for grain (M7), so the downside of over-drying is under-priced.
- The dust hazard's recovery is dead (H2), so a bad bin can keep exploding rather than respond to management.
- **No runtime probe was run** in this audit (operator compute limit), so no fixed-seed season was executed to confirm the profit sign. The mechanism-level evidence above is source-verified; the season-level reward claim remains unverified.

## Fix

- Add a season-level paired bin lens (aerated/dried vs untouched damp lot) with a NAV metric over the 365-day horizon, and publish moisture, spoilage bushels and grade deltas. Regenerate the reference artifact after the lens is added.
