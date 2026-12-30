# Stage 11 — Profit, invariants and repeatability

**Status: Not verifiable (no fixed-seed dispatcher run).** Source-derived observations only.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Treatment cost posted once per completed spray | `weedCompletionCharges` + `weedChargeOrderTag` (`agronomy.ts:804-862`), `settleAgronomyCharges` (`agronomy-charges.ts:81-103`) | source-verified |
| Resistance state persists across seasons | `fieldMoaResistanceDetail` rebuilds from all completed orders, resetting streak but not accumulation | source-verified |
| Pest-quality accumulator persists in the stand | `field.cropStand.qualityAccumulator.pestQualitySum` and `qualityHistory` | source-verified |
| Harvest lot retains `pestEconomics` | `storage-state.ts:116`, written at `crop-completion-harvest.ts:1666` | source-verified |
| Invariant bounds | `invariants.ts:763` (resistance), `:1262` (accumulator finite) | source-verified |
| Score is NAV-based | `scoreFarmRun` (`scoring.ts:1408`) folds holding / forced-liquidation | source-verified |
| Terminal 365-day run completes without harness faults | **not run** | not verified |

## Source-derived economics (not a proof of profit)

- Soybean catalog: 70 bu/ac × 1,150 ¢/bu = 80,500 ¢/acre gross.
- Profile: 2,200 ¢/acre, efficacy 0.8, max loss 0.2.
- Economic threshold per `economicThresholdPressure`: 2,200 / (80,500 × 0.2 × 0.8) ≈ **17.1 %**
  pressure.
- The live quality integral yields roughly **5–9 %** loss for realistic seeded aphid pressure —
  ≈ 3.5–6.3 bu/ac ≈ 4,000–7,200 ¢/acre at catalog price — but does not realise the full 20 %.
- The ledger also pays the catalog insecticide purchase (~3,400 ¢/L, e.g. 1,700 ¢/acre at
  0.5 L/ac) on top of the 2,200 ¢/acre completion charge (F-05), so the threshold's cost
  assumption is optimistic.

Net: the source arithmetic is internally inconsistent (threshold 17.1 % vs realised 5–9 % loss vs
cost 2,200 + product). Economic viability cannot be asserted without a fixed-seed run.

## Repeatability

- The same seed reproduces the same `pestPressureComponents` because the hash is deterministic;
  the seeded weather stream is deterministic; the profile is stable; resistance accumulates from
  completed work orders.
- A second soybean season should carry resistance forward through `fieldMoaResistanceDetail`,
  but the harvest settlement defect (F-01) will repeat identically.
- **Not executed** — repeatability is a source-level expectation only.

## Technical vs economic

- **Technical support:** partial (F-01 blocks the authored loss band; F-02/F-03/F-04 are friction).
- **Economic result:** not established.
