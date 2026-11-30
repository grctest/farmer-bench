# Consequence audit — grain storage and drying

Source-only audit of wet/hot grain, aeration failure, heating, mycotoxin, dockage, dust/fire, structural and pest paths through the hopper bin, grain-bin/silo assets, and the engine drying procedure into lot grade, buyer refusal, disposal, ledger, and NAV.

## Overall verdict: Partially functional

Core wet-holding, shrink, heating, mycotoxin, grade, capacity, and settlement seams are implemented and bounded; dust-explosion, dryer-asset fault/repair, pest-population, and spill-containment seams are absent or helper-only and recorded as gaps.

## Separate results

- Technical support: Partially functional — storage decay, drying, aeration, inspection/repair, and observation seams exist and are reachable; fire/dust, dryer-breakdown, and bin-entry enforcement seams are missing or advisory-only.
- Economic result: Partially functional — spoilage, shrink, dockage, fees, repair, resale, and NAV post once and survive replay; distressed-value pricing for fire-damaged or contaminated lots has no dedicated path and falls back to generic grade/spoilage math.

## Run identity

- Seeds: 1, 2, 3 (source-derived; no runtime probe).
- Ruleset: standard; observability full; livestock detail herd; perturbation baseline; difficulty standard; stance pragmatist.
- Horizon: 365 days; 730 days for carryover and year-boundary claims.
- Runtime: NOT re-probed. No tests, lint, typecheck, lat check, full checks, or providers run.

## Evidence classes

- source-verified: symbol read in current source with a live caller chain.
- committed-artifact: catalog JSON or opening-state data read in repo.
- historical: prior prompt_results reports (leads only, never proof).
- MISSING: named seam not found in source; recorded in findings.

## Gate verdicts

| Gate | Verdict | File |
|---|---|---|
| 01 Triggerable and reachable | Fully functional | [gate-01](gate-01-triggerable-and-reachable.md) |
| 02 Immediate and stateful | Fully functional | [gate-02](gate-02-immediate-and-stateful.md) |
| 03 Progressive and bounded | Fully functional | [gate-03](gate-03-progressive-and-bounded.md) |
| 04 Propagating | Partially functional | [gate-04-propagating.md](gate-04-propagating.md) |
| 05 Persistent | Fully functional | [gate-05-persistent.md](gate-05-persistent.md) |
| 06 Observable and actionable | Partially functional | [gate-06-observable-and-actionable.md](gate-06-observable-and-actionable.md) |
| 07 Recoverable at real cost | Partially functional | [gate-07-recoverable-at-real-cost.md](gate-07-recoverable-at-real-cost.md) |
| 08 Valued and refused correctly | Fully functional | [gate-08-valued-and-refused-correctly.md](gate-08-valued-and-refused-correctly.md) |
| 09 Settled and durable | Fully functional | [gate-09-settled-and-durable.md](gate-09-settled-and-durable.md) |
| 10 Repeatable and economical | Partially functional | [gate-10-repeatable-and-economical.md](gate-10-repeatable-and-economical.md) |

## Coverage caveats

- There is no grain-dryer machine id among the 36 catalog ids; drying is an engine procedure capped by `PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR` (500 bu/h).
- Opening hopper bin is a 1,000 bu `StructureState`; `grain_bin` (due day 160) and `silo` (due day 210) are distinct `InfrastructureAssetState` kinds.
- Fire/dust-explosion, dryer-repair, and pest-population seams are gap findings, not implemented consequences.

## Links

- [causal-chain-matrix.md](causal-chain-matrix.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
