# Sheep (`sheep`) entity readiness audit

**Overall verdict: Partially functional.**

- **Technical support:** partial. The flock identity, purchase caps, ration/copper settlement, sale gate, withdrawal chain, annual wool clip, cull class, welfare index, manure accrual and pregnancy clock are live and source-verified. Several advertised sheep mechanics are dead or only partial at the aggregate level: herd growth is capped at zero, the flock never acquires an age clock, the processor pays a flat per-head value with no maturity gate, and no sheep heat window is surfaced.
- **Economic viability:** **not established.** No fixed-seed 365-day run was executed (no operator authorization for a runtime probe), so profitability is not claimed in either direction. Source-level evidence already shows two distortions that would move economics: the inert growth path and the flat sheep processor payout.

## Audit context

| Knob | Value |
|---|---|
| Seed | engine default `farmbench` (fixed, not randomized) |
| Ruleset | `realism_v1` (single supported ruleset, `resolveRunConfig`) |
| Livestock detail | `individual` |
| Opening scenario | `standard` / canonical opening |
| Horizon | 365 days (1,460 ticks) |

**Runtime probe:** none. No public-dispatcher probe was authorized, so no claim in this folder is `runtime-probed`. Claims are **source-verified** (read from current source), **committed-artifact** (a checked-in test or doc), or **historical** (prior report notes).

## Deliverables

| File | Stage |
|---|---|
| [01-identity-and-acquisition.md](01-identity-and-acquisition.md) | Catalog identity, purchase range, cash/ledger |
| [02-housing-and-siting.md](02-housing-and-siting.md) | Housing caps, pasture, paddock rest, shear relief |
| [03-ration-and-nutrition.md](03-ration-and-nutrition.md) | Hay + sheep-mineral, cattle mineral-mix trap, copper |
| [04-weather-and-thermal.md](04-weather-and-thermal.md) | Heat intake, humidity, flystrike, shear relief |
| [05-health-and-biosecurity.md](05-health-and-biosecurity.md) | Treatments, withdrawal, disease, welfare, vet |
| [06-breeding-and-lifecycle.md](06-breeding-and-lifecycle.md) | Ewe window, 147-day gestation, 1.5 litter, genetics |
| [07-daily-chores.md](07-daily-chores.md) | Care tasks, routine procedures, night callers |
| [08-products-and-quality.md](08-products-and-quality.md) | Wool clip, fleece grade, lamb, grades |
| [09-sell-and-cull.md](09-sell-and-cull.md) | Cull class, price by grade, gate parity |
| [10-manure-and-byproducts.md](10-manure-and-byproducts.md) | Manure accrual, storage, application |
| [11-death-and-disposal.md](11-death-and-disposal.md) | Mortality, copper deaths, deadstock gate |
| [12-profit-invariants-repeatability.md](12-profit-invariants-repeatability.md) | Tick, observation, ledger, scoring, invariants |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings with fixes and regression scenarios |
| [verification.md](verification.md) | What was checked, how, and what was not |

> Note: the folder also contains an earlier `stage-01…stage-12` set written by a previous run on Dec 16. Those files are retained untouched as historical evidence and are not part of this audit's verdict. The documents indexed above are the current result.

## Key findings (summary)

| ID | Severity | Finding |
|---|---|---|
| [SHEEP-01](01-identity-and-acquisition.md) | High | Sheep herd growth is inert: no age clock and a zero growth-potential cap |
| [SHEEP-02](09-sell-and-cull.md) | High | Flat 20,000¢/head processor payout with no weight or maturity gate |
| [SHEEP-03](06-breeding-and-lifecycle.md) | Medium | Breeding age gate falls back to "mature" when the flock has no age |
| [SHEEP-04](02-housing-and-siting.md) | Medium | No pre-purchase siting/heat disclosure (guide is dairy-only) |
| [SHEEP-05](04-weather-and-thermal.md) | Medium | No sheep heat-window or shear opportunity alert |
| [SHEEP-06](06-breeding-and-lifecycle.md) | Medium | No seasonal lambing window; breeding works any day |
| [SHEEP-07](08-products-and-quality.md) | Medium | Annual fleece caps at grade B; grade A is practically unreachable |
| [SHEEP-08](03-ration-and-nutrition.md) | Medium | Nightly copper dose repeats daily from a non-depleting mineral reserve |
| [SHEEP-09](07-daily-chores.md) | Medium | Two shear authorities with different costs (`shear_wool` is free) |
| [SHEEP-10](08-products-and-quality.md) | Low | Published `WOOL_KG_PER_HEAD` 3.5 kg disagrees with the live 8 lb clip |
| [SHEEP-11](09-sell-and-cull.md) | Low | Processor weight bounds are vacuous for sheep |
| [SHEEP-12](02-housing-and-siting.md) | Low | Range housing promises fox exposure that only applies to poultry |
| [SHEEP-13](05-health-and-biosecurity.md) | Low | Scrapie tag is a herd-level `animalTag`, not per-animal |
| [SHEEP-14](06-breeding-and-lifecycle.md) | Low | Advisory reproduction helper uses gestation days as breeding maturity |
| [SHEEP-15](10-manure-and-byproducts.md) | Low | Manure spreading cost and residual N are not modelled |

## What is verified working

- Catalog row `sheep` (8–80 units, 25,000¢/head, 147 d gestation, lamb/wool/manure) loads through `parseAnimalCatalog` (**source-verified**).
- Buy-side minimum 8 and species cap 80 are enforced before the structure branch (**source-verified**, pinned by `tests/unit/entity-readiness/animals-sheep.test.ts`, **committed-artifact**).
- Hay + sheep-mineral is a complete ration; cattle `mineral-mix` is forbidden and carries the copper poisoning path (**source-verified**).
- Copper toxicity applies mortality, a 28-day withdrawal and a 5,000¢ + 750¢/head vet charge at dosing time, and the pre-feed inventory warning is live (**source-verified**).
- Every live and product outlet goes through `livestockSaleGate`, which blocks withdrawal, quarantine, standstill, clinical sickness and deadstock (**source-verified**).
- The annual wool gate (`woolLastShearYearIndex` + per-year lot id) prevents a second clip in the same year across all three shear entry points (**source-verified**, pinned by `tests/unit/engine/enh-sheep-shear.test.ts`, **committed-artifact**).
- `cullClassForHerd` derives `lame_ewe` from persisted condition, health, disease, lameness score and age (**source-verified**).
- Manure accrues at 1 kg/head/day across the four phases and is drawable by `apply_manure` / `sell_bulk_lot` (**source-verified**).
