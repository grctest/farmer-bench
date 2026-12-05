# 60 Stage 1 — Orientation

Gate verdict: **Partial** (source-verified). M-60-1 resolved; L-60-1r remains.

| Tool/schema | Registration | Handler | Mutation | Night caller | State | Observation | Ledger/NAV | File:symbol | Class | Gate |
|---|---|---|---|---|---|---|---|---|---|---|
| `get_intercrop_status` `*` readOnly, ignores args (all fields) | `intercroppingToolEntries` order 154 | maps fields with `intercrop`, age/rest/parasite/`terminationEligible`/`qualityFactor` | none | agronomy/herd ticks | `field.intercrop`, `coverGrazingPaddock` | per-field rows; `alerts: <count only>` | none | `tools/registry/intercropping.ts:135-192`; `engine/intercropping.ts#coverTerminationReady:477,#intercropFactor:493` | source-verified | Partial |
| `get_field_status` `*` | observability | field rows incl. nutrients/residue/forage | none | agronomy | soil pools | cover_ready decisions | none | `engine/observe-alerts.ts:1858-1870` | source-verified | Pass |
| `get_herd_status` `*` | foundation | herd/reserve reads | none | livestock tick | `feedReserveKg/ValueCents`, `manureKg` | reserves/coverage | NAV livestock bucket | `tools/registry/foundation.ts:135` | source-verified | Pass |

Alerts verified live: `fieldDecisionProjection`-adjacent loop emits `field:<id>:cover_ready` with `requires/enablingTool: terminate_intercrop` when `coverTerminationReady`; `intercropAlerts` (published via observe-views) names `terminate_intercrop`, graze-floor → `get_intercrop_status`, no-herd → `buy_livestock`. Residual: status tool publishes alert **count**, not the alerts (L-60-1r, Low).
