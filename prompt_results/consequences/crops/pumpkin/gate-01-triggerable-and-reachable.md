# Gate 1 — Triggerable and reachable (pumpkin)

Verdict: **Partial (source-verified pieces, not re-probed).**

| Trace element | Evidence |
|---|---|
| Public tool/action & schema | Planting, hand-pick harvest, holding and sale tools; exact schemas not enumerated. |
| Registration / availability | `TOOL_REGISTRY`; predicate not traced. |
| Handler | `plantingFrostStandFails`; `requiredHivesPerAcre` (`bees.ts:650`); `pumpkinFrostInjuryPct` (`crop-quality.ts:2122`). |
| Engine mutation | Stand/fruit frost injury, pollination shortfall. |
| Scheduler/Night caller | Night agronomy (`agronomy.ts:1939`) and harvest completion. |
| Persisted state | `cropStand`, lot quality, `frostInjuryPct`. |
| Observation/alert | Frost alert hook at `observe-alerts.ts:1422`. |
| Recovery | Replant / re-hand-pick / sort / re-cool. |
| Buyer/disposal gate | Specialty/direct outlets via `settledLotPriceCents`. |
| Ledger/NAV | Not traced. |
| Source symbol | `pumpkinFrostInjuryPct`. |
| Evidence class | source-verified call sites. |

Late planting with a 1100 °C-day requirement can leave fruit filling when the October frost arrives;
the path is not re-probed.
