# Stage 4 — Aeration and equilibrium

`manage_storage action=aerate` (`M/A/E`) with lot, airflow, exchange rate and current weather; equilibrium moisture, fan cost, persisted metadata, safe-storage decisions.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `manage_storage` action `aerate` (`storage.ts:1850`) |
| Reachable | pass | requires a lot with `moisturePct` (`drying.ts:1724`) |
| Executed | pass | `aerateGrainLot` (`drying.ts:1712`) called `storage.ts:1233` |
| Effective | pass | `aerationEquilibriumMoisturePct` (`drying.ts:809`) uses weather air (`storage.ts:1232`) |
| Observable/recoverable | pass | `VALIDATION_ERROR` for unsupported profile/inputs; `INSUFFICIENT_FUNDS` |
| Settled/durable | pass | fan cost posted (`drying.ts:1765-1777`); metadata persisted (`withAerationMetadata`) |
| Repeatable/economical | not re-probed | no runtime |

## Trace

- Tool/schema: `manage_storage` action.
- Registration/availability: one entry.
- Handler: `aerateStorage` (`storage.ts:1226`).
- Engine mutation: lot moisture/grade/quantity, cash, ledger.
- Scheduler/Night caller: none.
- Persisted state/invariants: aeration metadata (air source, equilibrium).
- Observation/alert: returns `airSource`, equilibrium, costs.
- Ledger/NAV: utilities debit.
- Source symbols: `aerateGrainLot` `drying.ts:1712`; `aerationEquilibriumMoisturePct` `:809`.
- Evidence class: source-verified.

The advisory `estimate` is distinct from the mutation: `estimateStorage` (`storage.ts:1683`) writes nothing, while `aerate` posts the fan cost.

Verdict: **Partially functional** (aeration works; the published `resolveAerationHumidity` helper is dead, see P31-01).
