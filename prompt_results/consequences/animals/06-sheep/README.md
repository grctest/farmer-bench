# Consequence audit — sheep (`06-sheep`)

## Scope

Catalog id `sheep` (`src/farmbench/catalog/data/animals/animals.json`): `8-80` head, `pasture`, feed `sheep-mineral`, products `lamb`, `wool`, `manure`; facility `facility_sheep_shed`. Herd ids are persisted `HerdState.id` values; wool lots use `WOOL-<yearIndex>-<herdId>`. Audited entities: ewe flock, lamb/cull product, wool clip, `PaddockState`/`grazePaddock`, and the `sheep-mineral` vs cattle `mineral-mix` copper channel. Shared systems are followed only as coupling paths.

## Overall verdict

**Partially functional.** Source-verified chains exist for grazing rest and parasite pressure, `hoof_check`/`parasite_check` with one-claim-per-tick guards, copper toxicity from cattle `mineral-mix` with a 28-day withdrawal and dose stamps, flock disease/quarantine, predation with guardian deterrence and disposal-method exposure, annual wool grading from persisted health, and unified sale/processing gates with ledger/NAV settlement. Three source-verified gaps limit full passage: no fleece-contamination or wet/dirty-wool grade seam, no progressive lameness score beyond a derived cull class and footbath stamp, and no sheep/wool fire or spill state mutation. No runtime success is claimed.

## Technical-support result

Technical support is **partially functional**. `buy_livestock` (min 8, cap 80), `graze_paddock`, `manage_livestock` (`feed`/`minerals`/`treat`/`collect`/`sell`/`report_disease`/`depopulate`), `perform_species_chore`, `shear_wool`, `manage_predation`, `assess_copper_risk`, `schedule_health_programme` and Night paths (`advanceHerdForTick`, `createLaborSystem`, `advancePredationNight`) are registered and reachable. Handlers mutate persisted `HerdState`, `SpeciesDetailState` and `PaddockState` seams, and observations name cause, severity, herd ids and enabling tools. The missing fleece/lameness/fire seams limit gates 4, 8 and 10; they do not crash the harness.

## Economic result

Economic viability is **not verifiable from a source-only audit**. Source arithmetic proves that copper withdrawal, disease quarantine, wool grade and cull condition reach cash through `woolGradeForHerd`, `gradeMultiplier`, `livestockSaleGate`, `processorDeliveryAcceptance` and `sellLivestockProduct`, and that feed, vet, chore and cull costs post via `postLedgerEntry` and feed `computeNav`/`forcedLiquidationNav`. It cannot prove a dispatched seed reaches profitability. No dispatcher probe was authorized or run.

## Run identity

- Seeds: `1`, `2`, `3` recorded as identity only; not replayed.
- Ruleset: `standard`; `realism_v1` referenced only where extra realism seams matter (none required for the sheep chains below).
- Opening scenario: `LIVESTOCK` contains only `H-001` layer, so a sheep flock is established by `buy_livestock`; full observability, `herd` detail, baseline perturbation, standard difficulty, pragmatist stance.
- Horizon: 365 days; 730 days noted for multi-year flock memory and unshorn-year carry-over.
- Runtime: **not re-probed** — no dispatcher probe, tests, lint, typecheck, `lat check`, full check chain or providers.
- Bound: derived `HerdState.id` values and `WOOL-<year>-<herdId>` lot ids must come from persisted state; no id is invented here.

## Evidence classes

- **source-verified** — traced to a real symbol and caller in current `src/`.
- **committed-artifact** — read from shipped catalog, README or CHANGELOG text without execution.
- **historical** — prior report or plan text; lead only, never current proof.
- **runtime-probed** — none in this audit.

## Gate verdicts

| Gate | Verdict | Document |
|---|---|---|
| 1 Triggerable and reachable | Fully functional | [gate-01](gate-01-triggerable-and-reachable.md) |
| 2 Immediate and stateful | Fully functional | [gate-02](gate-02-immediate-and-stateful.md) |
| 3 Progressive and bounded | Fully functional | [gate-03](gate-03-progressive-and-bounded.md) |
| 4 Propagating | Partially functional | [gate-04](gate-04-propagating.md) |
| 5 Persistent | Fully functional | [gate-05](gate-05-persistent.md) |
| 6 Observable and actionable | Fully functional | [gate-06](gate-06-observable-and-actionable.md) |
| 7 Recoverable at real cost | Fully functional | [gate-07](gate-07-recoverable-at-real-cost.md) |
| 8 Valued and refused correctly | Partially functional | [gate-08](gate-08-valued-and-refused-correctly.md) |
| 9 Settled and durable | Fully functional | [gate-09](gate-09-settled-and-durable.md) |
| 10 Repeatable and economical | Partially functional | [gate-10](gate-10-repeatable-and-economical.md) |

## Supporting documents

- [Causal-chain matrix](causal-chain-matrix.md)
- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)
