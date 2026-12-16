# Gate 8 - Valued and refused correctly

Prompt `04-layer-hens-and-eggs` | Evidence: **source-verified**; no runtime probe.

Trace tuple:

- **Outlets**: `sell_product` (`eggs`, `spent-hens`), `send_to_processing`, direct channels.
- **Gate**: `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`; egg lot
  consumption `src/farmbench/engine/food-safety.ts#lotConsumptionBlock` with
  `#eggLotContaminationShare`; `UNSOUND_LOT` refusal.
- **Valuation**: `src/farmbench/tools/livestock/registry-livestock-sales.ts#eggShellQualityMultiplier`
  (min of live flock basis, worst lot shell grade and `1 - contaminationFloor`),
  `#eggHousingPremiumMultiplier` from persisted housing, `#eggLotShellMultiplier`
  (B 0.6, C 0.5).
- **Caller labels**: may only lower a grade, never upgrade.
- **Disposal**: `#disposeContaminatedEggs` is the single lawful cure.

Result: **PASS**.
