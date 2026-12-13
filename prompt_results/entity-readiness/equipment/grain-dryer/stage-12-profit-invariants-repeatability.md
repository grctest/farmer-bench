# Stage 12 - Profit, invariants and repeatability

Verdict: **Not verifiable** (economic); technical support **partial** (source-verified).

## Claim under test

Reconcile a fixed-seed 365-day year through dryer acquisition or hire, fuel at the calibrated band, operator hours, service and repair, shrink and heat damage, wet-holding spoilage and the commercial-drying alternative, against the grade premium earned at sale. Repeat a second season to prove calibration, condition, weather and storage memory are durable; prove guard paths fail safely. Confirm the dryer, its batches and fuel ledger entries survive the next tick and year boundary.

## Evidence

| Element | Evidence | Class |
|---|---|---|
| Tick/year boundary | `src/farmbench/engine/tick.ts#runTick` (87); batch queue and lot moisture persist | source-verified |
| Observation | `buildObservation` (`observe.ts` 3336) via storage risk readouts | source-verified |
| Ledger once | `postLedgerEntry` (`ledger.ts` 147); batch fee/fuel once keys | source-verified |
| Scoring | `scoreFarmRun` (`scoring.ts` 1320) - dryer **not** included (GD-06) | source-verified |
| Invariants | `assertStateInvariants` (`state/invariants.ts` 121); `assertDryingBatchState` (`drying.ts` 330-366) | source-verified |
| Guard paths | no fuel, full bin, already dry, non-grain, broken dryer (unreachable), heat damage | source-verified |
| Second season | Structural: condition, fuel tank, batch queue and lot moisture persist | source-verified |
| Profitability | No run executed (seed `gd-audit-2026`, ruleset `standard`, 365 recorded only) | not verified |

## Economics (source-derived)

- Fuel per wet bushel per point at the midpoint: 0.02 gal * 3.785 L/gal ~= 0.0757 L; at 15 cents/L delivery ~1.14c per bu-point. Drying 1,000 bu from 20% to 15% (5 points) ~= 5,700c fuel, plus the drying fee.
- At 500 bu/h the 5,000 bu per-call cap is a 10 h window; the combine/header harvest rate is far below that, so the dryer is rarely the field bottleneck.
- The commercial alternative is `commercialDryingFeeCents(base + perPoint + handling)`; the on-farm dryer's advantage is the fee saved, not the fuel.
- **Not established** without a played season and a dryer purchase price (which no tool exposes).

## Notes

- Technical and economic results are reported separately; no reference or seed-1 profitability is assumed.
