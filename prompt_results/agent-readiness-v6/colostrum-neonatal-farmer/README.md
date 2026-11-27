# Colostrum-and-neonatal farmer — agent readiness v6

## Overall verdict: Partially functional

Colostrum feeding changes live neonatal mortality, minerals and copper settle real health/death/withdrawal effects, and base deficiencies are observed; the persona's birth-window promise is weakened by a Night dystocia path that still requires a sire weight the persona never sets, caller-invented mineral flags and uncharged colostrum. Source-only audit; no runtime success is claimed.

- **Technical support:** Partially functional — neonatal survival is live, but the dystocia and mineral-diagnosis seams are not agent-reachable as advertised.
- **Economic viability:** Not verifiable — no weaned-head accounting or neonatal counterfactual; committed reference seed 1 is unprofitable.

## Scope

Persona: a newborn specialist hitting the colostrum window, balancing minerals, keeping copper safe and watching dystocia risk into calving. Out of scope: mate selection, grower rations, health programmes, price strategy, household life. Horizon: 365 days, `standard` herd detail default, `realism_v1` noted where relevant.

## Method and evidence

Prompt read in full; non-test `lat.md/` docs, root `README.md`/`CHANGELOG.md`, and current `src/` livestock registries, nutrition/husbandry/breeding engines, Night tick, sale gates, observation and settlement were traced. Prior `agent-readiness-v4` findings were read only after current-source analysis as leads. No tests, check chain, CLI, scripts, probes or providers were run.

Labels: **source-verified**, **committed-artifact**, **historical**. No **runtime-probed** claim.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 2 |
| Medium | 3 |
| Low | 1 |

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Colostrum | Partially functional | [stage-2-colostrum.md](stage-2-colostrum.md) |
| 3 Minerals | Not functional | [stage-3-minerals.md](stage-3-minerals.md) |
| 4 Copper safety | Partially functional | [stage-4-copper-safety.md](stage-4-copper-safety.md) |
| 5 Dystocia | Not functional | [stage-5-dystocia.md](stage-5-dystocia.md) |
| 6 Survival accounting | Partially functional | [stage-6-survival-accounting.md](stage-6-survival-accounting.md) |
| 7 Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

- **CN-A (High):** Night calving dystocia still gates on `herd.breedingInputs?.sireBirthWeightKg`; dam-side risk is published in `get_herd_status` but never used by the Night tick.
- **CN-B (High):** `set_mineral_deficiencies` writes arbitrary caller flags; no state-derived mineral assessment tool exists.
- **CN-C (Medium):** colostrum cycle counters never reset across calving years, inflating coverage on a second cycle.
- **CN-D (Medium):** `give_colostrum` posts no ledger and consumes no purchased replacer.
- **CN-E (Medium):** no weaned-head accounting or sale-line attribution for neonatal survivors.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
