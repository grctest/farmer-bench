# Stage 12 - Profit, invariants and repeatability

Invariants and NAV are durable; profitability is unprobed and cannot be inferred from one seed.

## Evidence matrix

| Gate | Symbol | Evidence | Result |
|---|---|---|---|
| Invariants | caps/ids | `src/farmbench/engine/state/invariants-extra.ts:133-156,847-875` | Pass |
| Repeat season | persisted collections | `src/farmbench/engine/postharvest.ts:136-142`; `value-added-processing.ts:471-488` | Not probed |
| Profit | none | - | Not verifiable |

## Source-derived economics (not runtime-probed)

- Flower grading bench: 350,000 c capital, 15% premium, 12 min/kg labour at 30 c/min = 6 c/kg labour + 2 c/kg energy for 300 kg/day.
- Bouquet line: 1,800,000 c capital, 40 min/kg at 25 c/min = ~16.7 c/kg labour + 60 c/kg energy, price 4,200 c/kg.
- Both premia/prices are provisional bands; no seeded run was executed to establish profitability.

## Verdict

Technical: durable and invariant-safe. Economic: Not verifiable.
