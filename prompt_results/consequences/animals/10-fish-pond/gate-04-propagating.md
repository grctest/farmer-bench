# Gate 4 - Propagating

Prompt `10-fish-pond` | Evidence: **source-verified**; no runtime probe.

Trace tuple:

- **Trigger**: one diseased/low-oxygen pond, shared water source, drought.
- **Engine mutation**: `src/farmbench/engine/animal-enterprises.ts#pondDiseasePressure` adds
  `+5` per other stocked pond above the disease alert threshold, so illness crosses shared water;
  `pondWaterSupplyL` shares finite well/allocation supply across stocked ponds, so one pond's
  demand curtails another's delivered litres.
- **Spread paths**: shared wells/rights, shared water, harvest work orders/inventory, buyers,
  shared cash/labour, the pond's field (crop development excluded).
- **Persisted**: pond health/oxygen/disease and water stamps.
- **Observation**: per-pond alerts.
- **Recovery**: treat, aerate, wait for water, repair.
- **Buyer gate**: harvested lots carry grade; grade-C lots are refused.

Result: **PASS**.
