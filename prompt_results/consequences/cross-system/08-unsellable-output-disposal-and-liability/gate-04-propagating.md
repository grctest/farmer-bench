# Gate 04 — Propagating

A refusal or spill reaches sibling lots, herd, food-bank intake, neighbours, water/soil,
processor capacity, insurance markers and NAV via real callers.

- Shared-outlet parity reaches donation, neighbour sale, insurance and water
  (`community.ts:294,423`, `insurance.ts:99`, `water-rights.ts:409`).
- Food-bank intake is a bounded shared seam (`FOOD_BANK_DAILY_INTAKE_CAP_UNITS`, asserted by
  `assertFoodBankIntake`; reset preserves history, `community.ts:341-357`).
- Waste liability reaches the ledger and obligations (`finance/obligations-night.ts:289`).
- Processing capacity and head removal are ledger-keyed
  (`livestock-processing.ts#processorCapacityGate`, `livestock-value.ts#removeHeadAndValue`).

Verdict: **pass** (source-verified coupling). Cross-entity runtime not probed.
