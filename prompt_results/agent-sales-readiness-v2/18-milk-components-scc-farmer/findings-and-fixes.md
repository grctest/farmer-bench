# Findings and fixes

Severity: **High** = blocks or mints value; **Medium** = reachable but wrong or
unobservable; **Low** = provenance/evidence debt.

## F1 (Low) — The milk `grade` is a label, not a price step

- **Where:** `src/farmbench/engine/dairy-operations.ts#milkGrade`.
- **Observed:** the grade string is derived from the already-priced multiplier
  and stored on the lot; nothing applies a second grade-based adjustment. This
  avoids double counting but means an agent that reads only `grade` cannot see
  the actual cents.
- **Fix:** return the multiplier and its cents impact beside the grade in every readout (the sale already reports `netMultiplier`), and document that grade is descriptive.

## F2 (Low) — SCC pricing is a coarse three-band step

- **Where:** `src/farmbench/engine/calibrated-livestock.ts#sccPriceAdjustmentCentsPerCwt`.
- **Observed:** premium ≤100k, zero in between, fixed penalty 350-500k, reject
  ≥750k. A herd at 300k prices identically to one at 120k, so the agent's
  health improvements may show no cash change until a band is crossed.
- **Fix:** publish the band edges in the dairy desk (already partly shown) and consider a continuous interpolation between the calibrated points; keep the reject threshold.

## F3 (Low) — No committed milk-check probe

- **Where:** `docs/reference/scripted-year-baseline.json` lens set.
- **Observed:** the component/SCC/dump path is source-verified but not recorded as an artifact.
- **Fix:** add a deterministic fixture (two milk lots, one warm/high-SCC, one clean) asserting posted cents, and a spoilage case at 8 °C.

## Non-findings (checked, no defect)

- Components and SCC adjust the multiplier applied to settled revenue.
- `sccPriceAdjustmentCentsPerCwt` has live callers and rejects at the calibrated threshold.
- Warm-tank dump and spoilage reduce revenue; full dump refuses the sale.
- `sell_product` is exposed, settles an engine quote, and ignores caller prices.
- Milk and cull are separate outputs with separate settlement.
