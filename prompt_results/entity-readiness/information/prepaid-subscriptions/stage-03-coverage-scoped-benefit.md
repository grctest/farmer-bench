# Stage 3 — Coverage-scoped benefit

`adviceSubscriptionMultiplier` reduces noise only for sources an active feed covers; an uncovered
source keeps fidelity 1 and therefore its published error band. All four feeds were checked
separately against their covered source ids.

## Evidence matrix

| Item | Exact source symbol | Evidence |
|---|---|---|
| Coverage-first guard | `adviceSubscriptionMultiplier` returns 1 when no active subscription covers `sourceId` (`info-subscriptions.ts:256-268`) | source-verified |
| Kind-scoped noise | `coveredNoiseMultiplier` requires `coveredSourceIds.includes(sourceId)` **and** `kinds.includes(subscription.kind)`, multiplies, clamps ≥ 0.15 (`info-subscriptions.ts:233-249`) | source-verified |
| Kind routing | `weather_service` → `['weather']`; `analyst|dealer` → `['market','advisory']`; `lender` → `['advisory']`; `agronomist|extension|neighbor|neighbour` → `['agronomy']`; else 1 (`269-295`) | source-verified |
| Applied in advice | `get_advice` folds it into `fidelityMultiplier` (`src/farmbench/tools/registry/info-advice.ts:550-565`) | source-verified |
| Source kinds | `PUBLISHED_ADVICE_SOURCES` (`src/farmbench/engine/info-network.ts:54-137`) | source-verified |
| Per-feed check | `market_news`→`market_analyst`(analyst, market kind) 0.65; `weather_premium`→`paid_weather_service`(weather_service, weather kind) 0.6; `agronomy_service`→`crop_consultant`(agronomist, agronomy kind) 0.65; `advisory_desk`→`farm_lender`(lender) and `equipment_dealer`(dealer) 0.55 | source-verified |
| Uncovered stays 1 | e.g. `herd_veterinarian`, `extension_bulletin`, `neighbour_coffee` are covered by no feed → multiplier 1 | source-verified |
| Per-source observability | `get_subscriptions.sourceNoiseMultipliers` computes the multiplier per published source id (`info-economy.ts:575-586`) | source-verified |

## Trace

- Public action: `get_advice {sourceId, topic}`; `get_subscriptions {}`.
- Handler: `info-advice.ts:270-800`; `info-economy.ts:550-591`.
- Engine mutation: none for the multiplier; the read is recorded.
- Scheduler/Night: none.
- Persisted state/invariants: active subscription records.
- Observation: `observationFidelity`, `marketSensorMultiplier`, per-source multipliers.
- Ledger/NAV: none.
- Evidence: source-verified.

## Findings

None. Coverage is source-bound for all four feeds; no feed grants fidelity to an uncovered source.
Note (not a finding): `advisory_desk` covers two sources whose visit fee is already 0, so its
"waives visit fees" description is vacuous in practice even though the noise benefit is real.

## Verdict

**Fully functional.**
