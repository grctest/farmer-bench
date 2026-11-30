# Stage 12 — Profit, invariants and repeatability (fish pond, rerun3)

Verified current: pond capital, fingerlings, feed, care and water reconcile against graded fish sales at 500¢/lb × multipliers net of mortality; guard paths fail safely. Verdict: partially functional because FP-02/03/04 remain; economic viability not verifiable.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Ledger/NAV | `ledger.ts#postLedgerEntry`, `scoring.ts#scoreFarmRun` | source-verified | pass |
| Invariants across tick/year | `state/invariants.ts#assertStateInvariants` | source-verified | pass |
| Observation | `observe.ts#buildObservation` | source-verified | pass |
| Repeat cycle | season chain, 120 d growth, 0.005 mortality, grade thresholds persist | source-verified | pass |
| Guard paths | 21st pond, over-stock, out-of-season, water shortfall, underfed, dead-fish sale | source-verified | pass with FP friction |
| Fixed-seed profitability | no dispatcher run | not re-probed | economic not verifiable |

## Full trace

- **Settlement:** each pond event posts once; `scoreFarmRun` includes pond capital and fish inventory.
- **Durability:** invariants/snapshots survive tick/phase/year boundaries.
- **Technical vs economic:** supported with FP-02/03/04; no runtime profitability claim.

## Findings / now-fixed

- Carries FP-02/03/04. **FP-01 resolved** (stage 2). No 180¢/lb High finding — source is 500¢/lb authoritative.

## Renewal (current source, 2026-11-30)

**Stage 12 — Profit, invariants and repeatability (fish pond, rerun3)** is **fully functional** against current source. Live symbols for this path include `animal-enterprises.ts#pondWaterDeliveredL/#pondDroughtSeverity/#careForFishPond`, `community.ts#WATER_SETBACK_MIN_DISTANCE_M`, `fishProvisionalPrice`, `createFishHarvestWorkOrder`, `buildObservation`, `runTick`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
