# Seasonal-predation farmer — agentic readiness audit (v2)

## Verdict

**Partially ready.** The nightly settlement is genuinely live and the seasonal band is no longer internal-only: `predationRiskView` publishes `predatorId`, `nightlyRiskPct`, `peakDay` and `daysToPeak`, alerts carry `requires`→`enablingTool`, and the disposal disease mapping is fixed. The core remaining gap is **reachability of the range-housing exposure lever** — `buy_livestock` reads a `housing` argument that the closed provider schema does not expose — plus no proactive seasonal-band alert and no predation driver/profit proof.

## Lens and scope

A fixed-seed (`--seed 1`) 365-day season through public tools: read seasonal predator bands, guard against fox raids and wildlife introductions, keep barn hygiene and night shelter, and profit from suppressed losses. Breeding, ration and marketing are out of scope. No live model provider invoked. Design intent: `lat.md/livestock.md#Herds`, `lat.md/livestock-systems.md#Predation and barn hygiene`, `lat.md/community-welfare.md#Housing and pasture` and `#Animal care`, `lat.md/events-markets.md#Events`, `lat.md/tool-domains.md#Schema fallbacks`, `lat.md/tool-catalog.md#Field and animals`, `lat.md/simulation.md#Tick ordering`, `lat.md/tools.md#Observations`, root `README.md`.

## Stage documents

| Stage | File | Status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Calendar and housing guide readable; detailed seasonal band only via opt-in tool. |
| 2. Seasonal risk | [stage-2-seasonal-risk.md](stage-2-seasonal-risk.md) | `PREDATOR_PROFILES` bands live and now published via `predationRiskView`. |
| 3. Introductions | [stage-3-introductions.md](stage-3-introductions.md) | Event flags wired; range housing lever not expressible in schema. |
| 4. Housing and hygiene | [stage-4-housing-and-hygiene.md](stage-4-housing-and-hygiene.md) | Hygiene/controls/disposal mutate state; housing choice blocked by schema. |
| 5. Nightly losses | [stage-5-nightly-losses.md](stage-5-nightly-losses.md) | `advancePredationNight` settles head/health/ledger loss; disease link modest. |
| 6. Observation | [stage-6-observation.md](stage-6-observation.md) | Kill/hygiene alerts with enabling tools; no proactive band view. |
| 7. Profit | [stage-7-profit.md](stage-7-profit.md) | Losses reach cash via head/output, but no driver and NAV ignores head loss. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings with file/symbol fixes. |

## Key source symbols

- `src/farmbench/engine/predation.ts`: `PREDATOR_PROFILES` (:24), `predationRisk` (:244), `predationRiskView` (:303), `checkBarnHygiene` (:407), `advancePredationNight` (:448), `predationIntroductionMultiplier` (:562), `predationAlerts` (:578), `DISPOSAL_METHODS` (:113+).
- `src/farmbench/engine/livestock.ts`: fox/wildlife/disease event flags (:333-348).
- `src/farmbench/engine/labor-system.ts:558` — night pass caller.
- `src/farmbench/tools/registry/predation.ts#predationToolEntries` (:20+).
- `src/farmbench/engine/observe.ts#buildObservation` / `observe-views.ts:1790-1804`.
- `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`.

## What works

Seasonal bands published via `manage_predation action=risk`; hygiene/controls/disposal mutate state; night pass settles real losses; event flags wired; alerts carry enabling tools.

## What is broken

No tool schema exposes `housing`, so range/fox-raid exposure is not selectable; observation shows only an event-count `predationRiskBand`, not the seeded peak band; no predation driver or NAV counterfactual; herd NAV ignores head loss.
