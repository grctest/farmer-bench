# Stage 7 - Profit over a fixed-seed 365-day year

Design basis: `lat.md/scoring.md`, `lat.md/crops.md#Yield and harvest`.

## What works in principle

- The crust penalty lowers realized yield and therefore revenue when it runs
  (whole-field stands), so avoiding heavy rain after planting or replanting early
  has a priced upside.
- Replant economics compare the remaining-season GDD path with second seed and
  pass costs (`src/farmbench/engine/timing-curves.ts#replantEconomics`,
  `src/farmbench/engine/varieties.ts#remainingSeasonGddForDay`,
  `registry-work-order-planting.ts#replantAssumptionsFor`), so the decision is
  priced rather than cosmetic - subject to the quote defects in M7.
- Replanting is not free: seed is consumed/posted, and machine and operator
  capacity are consumed. The incident path charges 2,200c + 3,200c through the
  ledger.
- No crust-specific score bonus exists; the reward is through yield and NAV,
  which is the correct shape.

## Not verified at runtime

No fixed-seed season was executed in this audit (operator override: static audit
only). Whether a given seed rewards avoidance over replanting is a runtime
question.

The committed lens evidence does not answer it either (M9): in
`docs/reference/scripted-year-baseline.json` the `heavy-rain-crusting-farmer`
counterfactual is recorded with a +54,392c NAV delta, but its spec in
`src/farmbench/runner/lifecycle-drivers-environmental.ts` (lines 775-782) patches
`field.compaction + soil N` (FERTILE vs DEPLETED) - not rain or crust. The
separate paired rain lens (lines 481-527, 1827-1835) patches
`field.rainMmLast48h`, a field the live crust path never reads (it reads
`rainMmLast24h + dayRainMm` or `stand.crustRain48hMm`), and is labelled
`proxy: false`; it has no row in the committed artifact, so no committed NAV
delta exists for it at all. The committed artifacts cannot prove a
crust-response edge.

## Assessment

The loop is economically live only where it runs (whole-field stands): crust loss
lowers yield, replanting costs cash and capacity and recovers stand, and both
settle through the same ledger. On the default zoned run the emergence loss is
cosmetic (it never happens), so a fixed-seed year cannot reward a crust response
there. The highest-value changes for this lens are C1 (make zone stands crust),
H1 (make zone population observable), M4/M3 (make the trigger trustworthy) and
M7 (make the replant quote honest).
