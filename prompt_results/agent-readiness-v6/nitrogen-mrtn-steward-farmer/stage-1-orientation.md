# Stage 1 — Orientation

`get_field_status` (`*`), `get_soil_status`/`get_soil_report` (`*`), `get_nutrient_status` (`*`), `get_nitrogen_balance` (`*`).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `observability.ts:2254` (`get_soil_status` alias), `:2536` (`get_nutrient_status`), `:2626` (`get_nitrogen_balance`), `observe.ts:902` (`get_soil_report`), `observability.ts:460` (`get_field_status`) |
| Reachable | pass | all `phase: '*'`, read-only |
| Executed | pass | real handlers; `get_soil_status` delegates to the registered `get_soil_report` (`observability.ts:2265`) |
| Effective | pass | nitrate vs total N distinguished; `get_nutrient_status` returns WFPS, denitrification, season precip (`observability.ts:2660-2672`) |
| Observable/recoverable | pass | enabling tools published (`get_nutrient_status`, `get_soil_report`) |
| Settled/durable | n/a | read-only |
| Repeatable/economical | n/a | read-only |

## Trace

- Tool/schema: five entries.
- Registration/availability: no gating predicate.
- Handler: `observeToolEntries` / `observabilityToolEntries`.
- Engine mutation: none.
- Persisted state/invariants: reads `field.soil`, `field.soilTests`.
- Observation/alert: nutrient runoff/sufficiency alerts point at `get_nutrient_status`/`get_nitrogen_balance` (`observe-alerts.ts:1158`).
- Ledger/NAV: none.
- Source symbols: `get_soil_report` `observe.ts:902`; `get_nutrient_status` `observability.ts:2536`.
- Evidence class: source-verified.

Verdict: **Fully functional** (source-verified).
