# Consequence audit — broilers (`05-broilers`)

## Scope

Catalog id `broiler` (`src/farmbench/catalog/data/animals/animals.json`): `300-2,500/batch`, `brooder/pen`, `0.11 kg` feed and `0.22 L` water per head, starter/grower/finisher phases, `~9 wk`, products `meat-chicken`, `manure`, facility `facility_broiler_confinement_barn`. Opening `LIVESTOCK` contains only `H-001` layer, so a broiler batch must be created by `buy_livestock` and, if opted in, `manage_poultry action=set_eggs`/`place`. Batch and herd ids are generated and must come from persisted state. Shared systems are followed only as coupling paths.

## Overall verdict

**Partially functional.** Source-verified chains exist for density caps and welfare space, ration-phase and water/bunk discipline, heat intake loss, litter decay and health debit, nightly mortality with carried debt, disease and quarantine, immature-batch sale blocking, processor weight/welfare/slot gates, and state-derived carcass grading through `process_livestock`. Three source-verified gaps block full passage: `send_to_processing` hardcodes a broiler grade `'A'` and bypasses `meatChickenGrade`, nightly disposal compounding is a no-op under the default `standard` ruleset, and no ammonia-state, barn-fire or spill mutation exists. No runtime success is claimed.

## Technical-support result

Technical support is **partially functional**. `buy_livestock` (min 300, cap 2,500), `manage_poultry` (`set_eggs`/`place`/`status`), `perform_species_chore` (`check_brooder`/`manage_litter`/`mortality_pickup`), `manage_livestock` (`feed`/`water`/`treat`/`process`/`report_disease`/`depopulate`), `process_livestock`, `send_to_processing` and Night paths (`createLaborSystem`, `advanceHerdForTick`, `disposalCompoundingNight`) are registered and reachable. Handlers mutate persisted `HerdState`, `SpeciesDetailState` and `PoultryBatchState` seams and publish alerts through `speciesChoreAlerts`, `poultryAlerts`, `poultryNextActions` and `buildObservation`. The valuation-bypass and ruleset-gated compounding gaps limit gates 8–10; they do not crash the harness.

## Economic result

Economic viability is **not verifiable from a source-only audit**. Source arithmetic proves that weight, health, welfare, quarantine and withdrawal affect cash through `meatChickenGrade`, `processorDeliveryAcceptance`, `livestockSaleGate` and `sellLivestockProduct`, and that feed, treatment, processing and disposal costs post via `postLedgerEntry` and feed `computeNav`/`forcedLiquidationNav`. It cannot prove a dispatched seed reaches profitability. No dispatcher probe was authorized or run.

## Run identity

- Seeds: `1`, `2`, `3` recorded as identity only; not replayed.
- Ruleset: `standard`; `realism_v1` referenced only for `advanceDisposalCompounding` and the natural poultry HPAI draw.
- Opening scenario: only `H-001` layer exists, so a broiler batch is established by `buy_livestock`; `herd` detail, full observability, baseline perturbation, standard difficulty, pragmatist stance.
- Horizon: 365 days; 730 days noted for batch carry-over and disposal-clock assertions.
- Runtime: **not re-probed** — no dispatcher probe, tests, lint, typecheck, `lat check`, full check chain or providers.
- Bound: above the 2,500-head housing cap and 250-sentinel cap, per-bird claims are explicitly bounded.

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
| 3 Progressive and bounded | Partially functional | [gate-03](gate-03-progressive-and-bounded.md) |
| 4 Propagating | Partially functional | [gate-04](gate-04-propagating.md) |
| 5 Persistent | Fully functional | [gate-05](gate-05-persistent.md) |
| 6 Observable and actionable | Fully functional | [gate-06](gate-06-observable-and-actionable.md) |
| 7 Recoverable at real cost | Fully functional | [gate-07](gate-07-recoverable-at-real-cost.md) |
| 8 Valued and refused correctly | Partially functional | [gate-08](gate-08-valued-and-refused-correctly.md) |
| 9 Settled and durable | Partially functional | [gate-09](gate-09-settled-and-durable.md) |
| 10 Repeatable and economical | Partially functional | [gate-10](gate-10-repeatable-and-economical.md) |

## Supporting documents

- [Causal-chain matrix](causal-chain-matrix.md)
- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)
