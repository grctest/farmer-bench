# Gate 2 — Immediate and stateful

Run identity: seed 1, standard, 365-day horizon. Runtime not re-probed.

| Failure | Immediate persisted effect | Evidence |
|---|---|---|
| Late seeding | Stand yield multiplied by `alfalfaEstablishmentFactor` (population, soil water, day) | `crop-completion.ts:1050` |
| Cut quality | `harvestQualityOverlay` computes `alfalfaForageQuality` for alfalfa | `crop-quality.ts:979` |
| Rain on windrow | `rainDamagePct = min(1, 4-day precip / 30)` | `crop-completion-harvest.ts:550` |
| Late cut / age | `forageFactor = forageMaturityFeedFactor({daysDelayed, cumulativeQuality, standAge})` stamped as `forageFeedFactor` | `crop-completion-harvest.ts:1180`, `:1380` |
| Wet bale | `combustionRiskPct` on the forage lot | `engine/forage.ts` bale path (`FORAGE_COMBUSTION_MAX_LOSS_SHARE`) |
| Stand age | `alfalfaStandAgeFactor` read at agronomy and observe | `agronomy.ts:2040`, `observe-views.ts:1983` |

All effects change persisted stand/lot/quality state. **Verdict: pass (source-verified).**
