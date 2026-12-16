# Stage 8 — Observation, durability and profit

**Verdict: partially functional (technical); economic viability not established.**

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Zone alerts | pass | `buildZoneAlerts` emits a flower line with cut count, grade, vase life (ZO-05) | source-verified |
| Ledger settlement | pass | per-zone cut labour and lot value post once | source-verified |
| Invariants after Night | pass | `assertStateInvariants`; zone acre and history invariants | source-verified |
| Year boundary | pass | year-keyed cut cycles and histories | source-verified |
| Per-zone revenue reconciliation | partial | no per-zone revenue report; flower budget is per crop | source-verified |
| 365-day terminal state | not probed | no authorized run | not re-probed |
| Economic viability | not established | no fixed-seed run | not verifiable |

## Trace

- Engine: `buildZoneAlerts` (`zone-observability.ts`), `buildObservation` (`observe.ts`), `domainObservationAlerts` (`observe-alerts.ts`), `postLedgerEntry`, `scoreFarmRun`, `detailedNavSync` (`state/nav.ts`), `assertStateInvariants`.

## Notes

Zone-level state is observable and durable; a per-zone economic readout is not published. No seed establishes profitability.
