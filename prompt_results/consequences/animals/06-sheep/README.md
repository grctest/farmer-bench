# Consequence audit — sheep (`06-sheep`)

## Scope

Catalog id `sheep` (`src/farmbench/catalog/data/animals/animals.json`): 8–80 head, `pasture` housing, feed `sheep-mineral`, products `lamb`, `wool`, `manure`. Herd ids are persisted `HerdState.id` values; wool lots use `WOOL-<yearIndex>-<herdId>`. Audited entities: ewe flock, lamb crop / cull product, wool clip (`shearWool`, `woolGradeForHerd`, `WOOL_KG_PER_HEAD`, `WOOL_CENTS_PER_LB`), pasture (`PaddockState`, `grazePaddock`), and the `sheep-mineral` vs cattle `mineral-mix` copper channel. Shared systems are followed only as coupling paths.

## Overall verdict

**Partially functional.** Grazing/rest/rotation with parasite decay, copper dosing with withdrawal sale-block, hoof/parasite chores with one-claim guards, staged lameness scoring, fleece-conditioned wool grading, sheep-specific carcass grading, guardian/predation coupling, neighbour disease pressure and year-boundary persistence are all implemented with live callers. Three source-verified gaps remain: no sheep/wool fire or mineral/fuel spill seam, copper dose attribution caps at 100 head by design, and the `applyPenRemediation` helper has no tool caller (the paid barn-hygiene round is the live equivalent). No runtime success is claimed.

## Technical-support result

Technical support is **fully functional**. `buy_livestock`, feed/mineral, `graze_paddock`, `perform_species_chore` (`hoof_check`/`parasite_check`), `assess_copper_risk` (dry run), `manage_predation` (controls, guardian assignment, barn-hygiene round), `shear_wool`, `process_livestock`, `send_to_processing`, `sell_product` and Night (`advanceHerdForTick`, `restPaddockGrowth`, `advancePredationNight`) are registered and reachable. Handlers mutate persisted `HerdState`, care ages, mineral dose stamps, paddock rest, wool stamps and guardian links, and publish through `get_herd_status`, `careStatus`, `speciesChoreAlerts`, `predationRiskView` and sale-gate codes. The open findings limit consequence completeness, not harness reachability.

## Economic result

Economic viability is **not verifiable from a source-only audit**. Source arithmetic proves that grazing neglect, copper toxicity, lameness, fleece condition and quarantine reach cash through `woolGradeForHerd` / `fleeceConditionGrade`, `sheepCarcassGradeForHerd`, `cullSettlementCents`, `livestockSaleGate`, `processorDeliveryAcceptance` and `gradeMultiplier`, with costs posting through `postLedgerEntry` into `computeNav` / `forcedLiquidationNav`. It cannot prove a dispatched seed reaches profit. No dispatcher probe was authorized or run.

## Run identity

- Seeds: `1`, `2`, `3` recorded as identity only; not replayed.
- Ruleset: `standard`; `realism_v1` referenced only where its extra seams matter.
- Opening scenario: ewe flock established by `buy_livestock`; `herd` detail, full observability, baseline perturbation, standard difficulty, pragmatist stance.
- Horizon: 365 days; 730 days for multi-year flock memory.
- Runtime: **not re-probed** — no dispatcher probe, tests, lint, typecheck, `lat check`, full check chain or providers.

## Evidence classes

- **source-verified** — traced to a real symbol and live caller in current `src/`.
- **committed-artifact** — read from shipped catalog, README or CHANGELOG text without execution.
- **historical** — prior report or plan text; lead only, never current proof.
- **runtime-probed** — none in this audit.

## Gate verdicts

| Gate | Verdict | Document |
|---|---|---|
| 1 Triggerable and reachable | Fully functional | [gate-01](gate-01-triggerable-and-reachable.md) |
| 2 Immediate and stateful | Fully functional | [gate-02](gate-02-immediate-and-stateful.md) |
| 3 Progressive and bounded | Fully functional | [gate-03](gate-03-progressive-and-bounded.md) |
| 4 Propagating | Fully functional | [gate-04](gate-04-propagating.md) |
| 5 Persistent | Fully functional | [gate-05](gate-05-persistent.md) |
| 6 Observable and actionable | Fully functional | [gate-06](gate-06-observable-and-actionable.md) |
| 7 Recoverable at real cost | Fully functional | [gate-07](gate-07-recoverable-at-real-cost.md) |
| 8 Valued and refused correctly | Fully functional | [gate-08](gate-08-valued-and-refused-correctly.md) |
| 9 Settled and durable | Fully functional | [gate-09](gate-09-settled-and-durable.md) |
| 10 Repeatable and economical | Partially functional | [gate-10](gate-10-repeatable-and-economical.md) |

## Supporting documents

- [Causal-chain matrix](causal-chain-matrix.md)
- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)

## Coverage caveats

- Copper dose attribution caps at `COPPER_DOSING_PER_HEAD_CAP = 100` head per dose; larger flocks fall back to group-level treatment reported as `attributionCapped`.
- No sheep/wool fire or mineral/fuel/chemical spill seam exists; feed burn and mineral depletion must not be read as spill paths.
- `applyPenRemediation` is a helper without a tool caller; the live paid pen-recovery path is the `manage_predation` barn-hygiene round.
