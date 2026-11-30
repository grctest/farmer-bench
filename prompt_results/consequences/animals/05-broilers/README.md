# Consequence audit — broilers (`05-broilers`)

## Scope

Catalog id `broiler` (`src/farmbench/catalog/data/animals/animals.json`): 300–2,500 head per batch, `brooder`/`pen` housing, 0.11 kg feed and 0.22 L water per head per day, starter/grower/finisher phases with 21/42-day cut-offs, ~9-week grow-out (`BROILER_GROWOUT_DAYS = 63`), products `meat-chicken` and `manure`, confinement anchor `facility_broiler_confinement_barn`. Opening `LIVestock` contains only `H-001` layer, so a broiler batch is established through `buy_livestock` (and, if registered, `setIncubatorEggs` / `advanceHatcheryNight` / `placeChicks`) with generated herd/batch ids. Shared systems (ration, disease, disposal, processor, ledger) are followed only as coupling paths.

## Overall verdict

**Partially functional.** Every density, litter, water, phase, heat, disease, mortality, FCR, late-sale and processing-slot chain is implemented with live callers: both processing outlets now grade broilers through state-derived `meatChickenGrade` with FCR priced in, the 5% late-sale haircut posts through `applyLateSaleDiscountCents`, and the per-processor slot ledger refuses double-booked loads. Two source-verified gaps remain: nightly disposal compounding is a no-op under the default `standard` ruleset (documented opt-in), and no broiler barn-fire or feed/water spill state mutation exists. No runtime success is claimed.

## Technical-support result

Technical support is **fully functional**. `buy_livestock` (300 minimum, 2,500 cap), `manage_poultry` (`register`/`set_eggs`/`place`/`status`), `register_species_detail` / `perform_species_chore` (`check_brooder`/`manage_litter`/`mortality_pickup`), `manage_livestock` (`feed`/`water`/`treat`/`process`/`report_disease`/`depopulate`), `process_livestock`, `send_to_processing` and the Night close (`advanceHerdForTick`, `advanceSpeciesChoresNight`, `createLaborSystem`) are registered and reachable. Handlers mutate persisted `HerdState`, `SpeciesDetailState` and `PoultryBatchState` seams and publish alerts through `speciesChoreAlerts`, `poultryAlerts`, `poultryNextActions`, `careStatus` and `buildObservation`. The two open findings limit economic completeness, not harness reachability.

## Economic result

Economic viability is **not verifiable from a source-only audit**. Source arithmetic proves that weight, health, welfare, FCR, disease, quarantine and withdrawal reach cash through `meatChickenGrade`, `feedConversionAtWeight`, `applyLateSaleDiscountCents`, `gradeMultiplier`, `livestockSaleGate`, `processorDeliveryAcceptance` and `sellLivestockProduct`, and that feed, treatment, processing, disposal and indemnity post through `postLedgerEntry` into `computeNav` / `forcedLiquidationNav`. It cannot prove a dispatched seed reaches profit. No dispatcher probe was authorized or run.

## Run identity

- Seeds: `1`, `2`, `3` recorded as identity only; not replayed.
- Ruleset: `standard`; `realism_v1` referenced only for `advanceDisposalCompounding` and the natural poultry HPAI draw (`poultryHpaiDrawEnabled`).
- Opening scenario: only `H-001` layer exists, so a broiler batch is established by `buy_livestock`; `herd` detail, full observability, baseline perturbation, standard difficulty, pragmatist stance.
- Horizon: 365 days; 730 days noted for batch carry-over and disposal-clock assertions.
- Runtime: **not re-probed** — no dispatcher probe, tests, lint, typecheck, `lat check`, full check chain or providers.
- Bound: above the 2,500-head housing cap and 250-sentinel cap, per-bird claims are explicitly bounded.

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
| 3 Progressive and bounded | Partially functional | [gate-03](gate-03-progressive-and-bounded.md) |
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

- Disposal compounding posts only on `realism_v1` or with `enableDisposalCompounding`; under `standard` the Night publishes the would-be charge via `disposalCompoundingPreview` but posts nothing.
- No broiler-specific fire or spill consequence exists; litter decay must not be read as a spill path.
- Natural HPAI infection of poultry requires `realism_v1`; under `standard` only an operator-ordered `report_disease high_path_ai` standstill path applies.
