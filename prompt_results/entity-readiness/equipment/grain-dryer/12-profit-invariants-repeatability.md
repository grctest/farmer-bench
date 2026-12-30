# 12 — Profit, invariants and repeatability

## Scope

Reconciliation of a 365-day year through dryer acquisition, fuel, operator
hours, service, shrink, heat damage, wet-holding spoilage and the commercial
alternative, against the grade premium; durability across a second season;
guard paths; and the audit invariants (`runTick`, `buildObservation`,
`postLedgerEntry`, `scoreFarmRun`, `assertStateInvariants`).

## Trace

| Gate | Tool / caller | Handler | Persisted state | Observation | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|
| Tick durability | `tick.ts#runTick` | phase systems | `state.dryingBatches`, `state.dryer`, `state.ledger` | `buildObservation` re-projects | ledger preserved | `src/farmbench/engine/tick.ts#runTick` | `source-verified` |
| Ledger posting | `postLedgerEntry` | once-keyed | `ledger` | postings | balanced | `src/farmbench/engine/ledger.ts#postLedgerEntry` | `source-verified` |
| Invariants | dispatcher post-invoke | `assertStateInvariants` | dryer + batch validations | — | — | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | `source-verified` |
| Scoring | `scoreFarmRun` | — | cash, inventory, machinery, structures | NAV | dryer **excluded** | `src/farmbench/engine/scoring.ts#scoreFarmRun` | `source-verified` |
| Observation | `buildObservation` | — | drying rows, dryer block, alerts | published | — | `src/farmbench/engine/observe.ts#buildObservation` | `source-verified` |
| Commercial alternative | elevator settlement / Night | `elevatorDryingFeeCents`, `commercialDryingFeeCents` | fee on settled lot | `elevatorDryingFeeCents` in offer | storage/cash | `src/farmbench/engine/drying.ts#commercialDryingFeeCents` | `source-verified` |

## Source-derived economics (not a run)

- Fuel: 0.02 gal/bu/point at delivered fuel ≈ 120 c/L (+15 c/L delivery)
  ≈ 135 c/L × 3.785 L/gal ≈ 511 c/gal; a 5-point removal costs ≈ 51 c/bu in
  fuel alone, plus the catalog drying fee 4–8 c/bu/point.
- Shrink: dry-matter conserving; 20 % → 15 % costs ≈ 5.9 % of bushels.
- Commercial comparison: elevator fees are 4–8 c/bu/point (corn) plus scale
  shrink, so the on-farm dryer can be economically worthwhile only when its
  shrink is lower and the fuel price is favourable. **No seed or run was
  executed**, so no profitability claim is made.

## Evidence matrix

| Gate | Result | Detail |
|---|---|---|
| Invariants | yes | dryer, batch queue and ledger validated post-invoke |
| Durable across tick | yes by construction | state fields are ordinary persisted records |
| Durable across year | partial | no dryer wear / calibration memory to persist |
| Second season repeatable | partial | batch math works; no acquisition/NAV loop |
| Guard paths | partial | full bin / no fuel / double-claim work; overheat and broken dryer unreachable |
| Economic viability | **not verified** | no fixed-seed runtime probe |

## Status

- Outcome: **Partially functional / economic result not verified**.
  Findings GD-01, GD-02, GD-03, GD-04, GD-06, GD-09, GD-10.
