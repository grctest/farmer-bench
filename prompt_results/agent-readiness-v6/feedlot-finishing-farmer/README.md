# Feedlot finishing farmer — agent readiness v6

## Overall verdict: Partially functional

Technical support is partial: feeder purchase stamps an engine-derived age and the 380 kg placement weight, gain is driven by feed conversion and a live Night discipline multiplier, ration completeness and switch windows are enforced in the Night caller, and the finishing sale gate enforces standstill/quarantine/withdrawal/certificate before a state-derived cash posting. Three defects block a clean narrow strategy: feedlot stock is breedable and can calve, the ration-switch penalty reduces health but not sale weight, and the cattle-phase gain penalty can be avoided by a caller-supplied phase label. Economic viability is not verifiable from source alone; no fixed-seed season was run.

## Scope

One narrow strategy over a 365-day horizon: buy feeder cattle, convert feed to liveweight, sell at weight, and repeat with a second batch — no breeding or calving branch. Dairy, cow-calf, bees, processing and land expansion are out of scope except where they supply feed or housing.

## Method and evidence

- Source-only audit of current `src/farmbench`, non-test `lat.md/` docs, root `README.md` and `CHANGELOG.md`; traced registry → schemas → dispatcher → handlers → Night → observation → ledger/NAV → invariants.
- No seed/ruleset/opening/horizon committed; no `bun test`, check chain, CLI, dispatcher probe or live model. Runtime behaviour is **not re-probed**.
- Evidence labels: **source-verified** for current-source traces, **committed-artifact** for design docs. No runtime-probed claim. Prior audits not used as authority.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 |
| Medium | 2 |
| Low | 0 |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Feeder identity | Fully supported by source | [stage-1-feeder-identity.md](stage-1-feeder-identity.md) |
| 2 | Gain math | Fully supported by source | [stage-2-gain-math.md](stage-2-gain-math.md) |
| 3 | Ration discipline | Partially functional | [stage-3-ration-discipline.md](stage-3-ration-discipline.md) |
| 4 | Sale gates | Fully supported by source | [stage-4-sale-gates.md](stage-4-sale-gates.md) |
| 5 | No calving branch | Partially functional | [stage-5-no-calving-branch.md](stage-5-no-calving-branch.md) |

## Top open issues

1. **F103-01 (High)** — `src/farmbench/engine/advanced-reproduction.ts#breedable` returns `'cow'` for `feedlot`, and `src/farmbench/tools/livestock/registry-livestock-sales.ts#breedingSpeciesForHerd` also maps `feedlot` to `'cow'`; bought-in finishers can be bred and calve, violating the no-calving scope.
2. **F103-02 (Medium)** — `src/farmbench/engine/livestock-ration.ts#rationSwitchPenalty` returns only `healthPenaltyPerDay: 0.6` for the 7-day acidosis window; `herdDiscipline` adds it to `healthPenalty`, not `gainMultiplier`, so an abrupt switch does not directly reduce finishing sale weight.
3. **F103-03 (Medium)** — `src/farmbench/tools/livestock/registry-livestock.ts` writes a caller-supplied `phase` onto `feedLot.phase`, and `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline` grades that label against `cattlePhaseForAgeDays`, so a convenient phase label avoids the nightly gain penalty.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
