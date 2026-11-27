# Drought-pasture-failure livestock farmer — agentic readiness audit (v2)

## Verdict

**Partially ready.** Both halves of the tech tree are now wired: the declared-drought event raises per-head water demand 1.5× and withers pasture regrowth, `pastureAcres` has real tool writers, and forage disaster aid is state-backed with an enabling tool and a horizon-clamped payout. The core remaining gap is **economic bite and proof** — water can be topped up for free, dead livestock keep a fixed NAV book value, and no fixed-seed drought driver or NAV counterfactual publishes a survival profit.

## Lens and scope

A fixed-seed (`--seed 1`) 365-day season through public tools: detect the drought declaration, raise water demand, track withering pasture and grazing growth, draw down feed reserves and bridge the gap with forage disaster aid. Crop irrigation hardware, breeding and marketing are out of scope. No live model provider invoked. Design intent: `lat.md/events-markets.md#Events`, `lat.md/land-water.md#Water operations`, `lat.md/compliance-trade.md`, `lat.md/nutrient-herd-detail.md#Reserves and mortality`, `lat.md/livestock-systems.md#Housing and grazing`, `lat.md/tool-domains.md#Schema fallbacks`, `lat.md/tool-catalog.md`, `lat.md/simulation.md`, `lat.md/scoring.md`, root `README.md`.

## Stage documents

| Stage | File | Status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Event, reserve cover and drought forage factor are readable; no dedicated water-demand alert. |
| 2. Drought declaration | [stage-2-drought-declaration.md](stage-2-drought-declaration.md) | Event flag wired into the herd system; rolling is catalog-backed. |
| 3. Water demand | [stage-3-water-demand.md](stage-3-water-demand.md) | 1.5× multiplier applied and debits reserves, but top-ups are free. |
| 4. Pasture failure | [stage-4-pasture-failure.md](stage-4-pasture-failure.md) | Drought withers regrowth and `pastureAcres` now has tool writers. |
| 5. Feed reserves | [stage-5-feed-reserves.md](stage-5-feed-reserves.md) | Real consumption and shortfall mortality; cover days observable. |
| 6. Forage disaster aid | [stage-6-forage-disaster-aid.md](stage-6-forage-disaster-aid.md) | Filing-verified claim settles a receivable; prerequisites and enabling tool surfaced. |
| 7. Profit | [stage-7-profit.md](stage-7-profit.md) | No drought driver; mortality not priced into NAV; seed 1 loses money. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings with file/symbol fixes. |

## Key source symbols

- `src/farmbench/engine/livestock.ts`: `createLivestockSystem` (:319), drought flag (:328-333), `droughtForageFactor` call (:399).
- `src/farmbench/engine/livestock-tick-helpers.ts:319` — drought water multiplier 1.5.
- `src/farmbench/engine/grazing.ts`: `DROUGHT_FORAGE_FACTOR`/`droughtForageFactor` (:106-111), `isPastureGrowingSeason` (:132), `paddockGrowthKgHa` (:150-171).
- `src/farmbench/engine/disaster-aid.ts`: `FORAGE_DISASTER_EVENTS` (:12), `evaluateDisasterAid` (:146), `recordAidFiling` (:83), `farmAcreageForAid` (:106).
- `src/farmbench/tools/registry/disaster-aid.ts#claim_disaster_aid` (:81-269), `tools/registry/logistics.ts#file_disaster_aid_documents` (:1369).
- `src/farmbench/engine/observe.ts#buildObservation` / `observe-alerts.ts#reserveAlerts` (:1211).

## What works

Drought flag → water multiplier and zeroed pasture regrowth; `manage_pasture action=assign` / `assign_pasture` / `lease_pasture` write pasture acres; verified `claim_disaster_aid` settles a funded receivable with a clamped due day.

## What is broken

Free `manage_livestock action=water` top-ups erase the water cost; herd NAV stays at fixed `valueCents` despite mortality; no drought-livestock driver/lens; no proactive drought water-demand alert; `housing-grazing.ts:2-7` still carries a stale "dead code" banner despite being live.
