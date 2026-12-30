# Stage 12 — Profit, invariants and repeatability

**Verdict: Partially functional (source-verified; economic viability not re-probed).**

## Evidence matrix

| Gate | Public surface | Registration / availability | Handler → mutation | Night/scheduler | Persisted state | Observation / alert | Ledger / NAV | Source symbol | Class |
|---|---|---|---|---|---|---|---|---|---|
| Tick kernel | — | `runTick` with `CANONICAL_SYSTEM_ORDER` | advances clock, runs 16 systems, validates system set and order | every phase | all | — | — | `engine/tick.ts#runTick` | source-verified |
| Ledger | `postLedgerEntry` | double-entry | debit/credit amounts; idempotent once keys | — | `state.ledger` | — | — | `engine/ledger.ts#postLedgerEntry` | source-verified |
| Observation | `observe` (buildObservation) | provider-visible read | returns herds, egg lots, poultry flock observation, alerts, next actions | read-only | — | `poultryFlockObservation` / `herdDecisionProjection` / `poultryNextActions` | — | `engine/observe.ts#buildObservation`; `observe-alerts.ts#herdDecisionProjection` | source-verified |
| Scoring | `scoreFarmRun` | run terminal | NAV holding + forced liquidation marks; profit = terminal − opening | — | `openingState`, `terminalState` | — | includes herd `valueCents` and inventory | `engine/scoring.ts#scoreFarmRun` | source-verified |
| Invariants | `assertStateInvariants` | tick | summary every tick; full hub at Night; stock bounds + ledger cash equality | tick | — | TypeError | — | `state/invariants.ts#assertStateInvariants` | source-verified |
| Second cycle memory | — | persisted `poultryCycle.moltCount`, `batch` ids, `grade`, `manureKg`, `treatments` | survive tick/phase/year boundary | tick | yes | observation | — | `poultry.ts#advanceLayerProgramNight`; invariants | source-verified |
| Guard paths fail safe | buy/sell/feed/treat | caps, `INSUFFICIENT_FUNDS`, `HOUSING_CAP_EXCEEDED`, `VALIDATION_ERROR` | rejected before mutation | — | — | specific codes | no pre-gate write | stages 01-11 | source-verified |

## Trace

1. `runTick` is the single choke point: clock advances, systems run in the
   canonical order (including `livestock`, `labor`, `markets`, `finance`,
   `scoring`, `observation`), then `assertSummaryInvariants` runs every tick
   and the full `assertStateInvariants` at Night.
2. `scoreFarmRun` values terminal state as NAV (holding or forced liquidation
   depending on bankruptcy/outcome); herd `valueCents`, egg inventory and
   receivables are included.
3. Persisted state carries flock age, poultry cycle (batches, photoperiod,
   molt count), treatments/withdrawal clocks, manure and grades across the
   year boundary; a second cycle re-reads them.
4. Guard paths reject before mutation (over-cap purchase, stale/withdrawal sale,
   HPAI control zone, insufficient funds).

## Economic arithmetic (not a profitability claim)

- Eggs: 60 hens × 0.85/head/day ≈ 51 eggs/day ≈ 4.25 dozen/day × 320c
  ≈ 1,360c/day gross at reference price (before feed, labour, bedding, vet).
- Feed: 60 × 0.11 kg = 6.6 kg/day; at nominal feed value plus a 3-day starter
  reserve per head on purchase.
- Purchase: 60 × 350c = 21,000c plus starter feed/water reserve.
- Spent hens: 150c/head floor at cull.
- These are catalog inputs; a fixed-seed 365-day run was **not** executed, so
  flock profitability is unverified, and one seed/reference cannot prove it.

## Report

This stage is reported separately as **technical support (Partially
functional)** and **economic viability (Not verified)**. No runtime probe was
performed.
