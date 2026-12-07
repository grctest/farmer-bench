# Stage 7 - Profit

Scouting and treatment costs plus avoided pest loss into crop quality,
harvest grade, inventory value, sale cash and NAV.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | pass | Sale and finance tools are registered; quality fields are read back. |
| Reachable | pass | Harvest produces lots; `sell_spot` accepts them. |
| Executed | pass | Pest quality feeds stand quality; `pestSettlementEconomics` books the settled profile. |
| Effective | pass | Loss band and treatment credit reach grade/value through persisted profile id. |
| Observable/recoverable | pass | Harvest report names `settledPestProfileId` and infection pressure. |
| Settled/durable | pass | `sellSpotLot` posts cash; scoring includes inventory and NAV. |
| Repeatable/economical | not verifiable | No fixed-seed run; cannot compare threshold vs calendar vs no-treatment in this audit. |

## Trace

- Public tool/action and schema: `sell_spot`, harvest tools; no separate pest-profit tool.
- Registration/availability: standard market/finance entries.
- Handler: `src/farmbench/engine/markets.ts#sellSpotLot` (`:851`); harvest completion `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion`.
- Engine mutation: stand quality from `src/farmbench/engine/agronomy.ts#fieldPestQuality` (`:984`); harvest grade.
- Scheduler/Night caller: agronomy Night quality pass; harvest at maturity.
- Persisted state/invariants: `cropQuality.settledPestProfileId`; ledger balances.
- Observation/alert: harvest grade and loss band.
- Ledger/NAV: `src/farmbench/engine/ledger.ts#postLedgerEntry` (`:147`); `src/farmbench/engine/scoring.ts#scoreFarmRun` (`:1028`).
- Source symbol: `src/farmbench/engine/pests.ts#pestSettlementEconomics` (`:719`), `#pestLossBand` (`:1132`).
- Evidence class: source-verified for wiring; economic viability not established.

## Notes

The loss band is a published arithmetic identity (`pressure * maxYieldLoss *
efficacy`), so a treatment can only recover the preventable band. Whether the
threshold strategy out-earns calendar spraying on seed 42 is a runtime question
and is explicitly **not** answered here.
