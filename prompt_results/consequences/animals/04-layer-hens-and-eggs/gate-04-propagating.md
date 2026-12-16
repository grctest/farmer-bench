# Gate 4 - Propagating

Prompt `04-layer-hens-and-eggs` | Evidence: **source-verified**; no runtime probe.

Trace tuple:

- **Trigger**: one sick bird, contaminated litter, dirty eggs.
- **Engine mutation**: `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease` (flock-wide
  hazard, quarantine) and `src/farmbench/engine/livestock-cohorts.ts#advanceAnimalsSeir` when a
  detail seam exists.
- **Spread paths**: flock-mates, shared litter/coop air, feed/water points, shared crew, egg lot
  (contamination stamp refuses the whole lot), buyer, depopulation order (whole flock).
- **Persisted**: disease, quarantine, contamination share, standstill.
- **Observation**: HPAI/standstill notices, sale gate codes.
- **Recovery**: treatment, vaccination, standstill, depopulation with indemnity.
- **Buyer gate**: `UNSOUND_LOT` and quarantine block every outlet.

Result: **PASS**.
