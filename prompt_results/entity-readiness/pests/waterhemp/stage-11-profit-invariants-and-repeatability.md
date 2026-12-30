# 11. Profit, invariants and repeatability

## Scope

Reconcile a fixed-seed 365-day season with waterhemp pressure (scouting, 1,800¢/acre treatment, yield/grade saved vs loss, resistance carryover), repeat a second season, and confirm `assertStateInvariants` plus scoring cover the relevant assets/liabilities. Report technical support and economics separately.

## Evidence matrix

| Check | Source symbol | Evidence | Result |
|---|---|---|---|
| Fixed-seed season | `tick.ts#runTick` (CANONICAL_SYSTEM_ORDER: agronomy at slot 5, scoring at 14, observation at 15) | source-verified | deterministic systems; seed threaded through `TickSystemContext` |
| Treatment cost | `agronomy.ts#weedCompletionCharges` → `pests.ts#pestTreatmentChargeCents` | source-verified | 1,800¢/acre per chemical pass, order-tag dedupe |
| Yield/grade saved vs loss | `phenology.ts#advanceCropStandTick` (`dailyGrowthSufficiency`), `crop-quality.ts#grainTestWeightBand` | source-verified | floor 0.70 (0.45 outbreak), saved bushels/grade |
| Resistance carryover | `agronomy.ts#fieldMoaResistanceDetail` / `#priorYearSpraysByMode` | source-verified | prior-year completed sprays replayed; streak resets yearly; stamp carries |
| Invariants | `state/invariants.ts#assertStateInvariants` (line 256) → `assertFieldChemicalState` | source-verified | `weedSeedbank`/`herbicideCarryover` 0..1; `fieldMoaResistance` 0..1; `weedResistance` stamp validated (mode, streak, orderId, day) |
| Every-tick guard | `tick.ts#runTick` calls `assertSummaryInvariants` always; full hub when `validate` (default true) | source-verified | state corruption rejected on the tick it appears |
| Scoring | `scoring.ts#scoreFarmRun` (line 1408) with `crop-valuation.ts` + inventory NAV | source-verified | crop inventory and growing value enter NAV |
| Second season | year boundary in `clock.tsadvancePhase` + `advanceFieldCrop` year reset | source-verified | persisted field/seedbank/work-order state survives the boundary |
| Economics | source arithmetic only | source-arithmetic | corn net benefit ~24,006¢/acre at full pressure; soybean ~18,727¢/acre; not runtime-proved |

## Trace

- **Technical support:** the loop is assembled end-to-end (scout → threshold → book → complete → charge → quality/yield → harvest → lot → sale → invariants).
- **Repeatability:** prior-year sprays, seedbank and disease pressure persist; the year boundary resets reaction streaks but replays prior-year resistance.
- **Economy:** not established. The verified arithmetic does not prove a run reaches terminal state without harness faults, nor that a specific seed is profitable.

## Status

- Evidence class: `source-verified` + `source-arithmetic`
- Outcome: **invariants wired; economics unprobed**
- Related findings: F-01..F-07 (none block the invariant loop)
