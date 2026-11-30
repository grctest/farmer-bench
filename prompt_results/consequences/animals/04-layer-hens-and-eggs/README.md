# Consequence audit — layer hens and eggs (`04-layer-hens-and-eggs`)

## Scope

Catalog id `layer` (`src/farmbench/catalog/data/animals/animals.json`): `60 starter, cap 1,500`, `coop + range`, `0.11 kg` feed and `0.25 L` water per head, `0.85` product units per head, products `eggs`, `spent-hens`, `manure`, facility `facility_layer_cagefree_barn`. Opening `LIVESTOCK` seeds `H-001` (60 layers, 126 days, zero feed/water reserve) at `src/farmbench/engine/scenario.ts#LIVESTOCK`. Eggs sell per dozen; `spent-hens` is the carcass outlet. Shared paths are followed only as coupling paths (disease, sale gate, ledger, scoring).

## Overall verdict

**Partially functional.** Source-verified chains exist for feed/water neglect, stale/wet litter, overcrowding, light/molt state, uncollected egg accrual, shell-quality downgrade, flock disease/quarantine, standstill, depopulation with indemnity, and a unified sale gate. Two source-verified gaps block full passage: the `collect_eggs` species chore mints a grade-A lot without consuming accrued product units or stamping origin, and no time-based egg grade decay or cold-chain/storage state exists anywhere in current `src/`. HPAI depopulation from a natural draw is gated behind `realism_v1`; `standard` reaches it only by operator order. No runtime success is claimed.

## Technical-support result

Technical support is **partially functional**. `manage_poultry`, `perform_species_chore`, `register_species_detail`, `manage_livestock` (`feed`/`water`/`collect`/`treat`/`report_disease`/`standstill_status`/`depopulate`/`movement`), `sell_product`, `process_livestock`, `send_to_processing` and the Night paths are all registered and reachable through `TOOL_REGISTRY`. Handlers mutate real `HerdState` and `SpeciesDetailState` seams, post balanced ledger entries via `postLedgerEntry`, and surface causes through `speciesChoreAlerts`, `poultryAlerts`, `poultryNextActions`, `careStatus` and `buildObservation`. The missing egg-decay/cold-chain seam and the defective chore-collection seam limit gates 8–10; they do not crash the harness.

## Economic result

Economic viability is **not verifiable from a source-only audit**. Source arithmetic proves that shell quality, withdrawal, quarantine and food-safety state reach cash through `eggShellQualityMultiplier`, `eggHousingPremiumMultiplier` and `sellLivestockProduct`, and that indemnity, evasion fines and chore labour post through `postLedgerEntry` and feed `computeNav`/`forcedLiquidationNav`. It cannot prove that any dispatched seed reaches profitability. No dispatcher probe was authorized or run.

## Run identity

- Seeds: `1`, `2`, `3` recorded as identity only; not replayed.
- Ruleset: `standard`; `realism_v1` referenced only for the natural poultry HPAI draw behind `poultryHpaiDrawEnabled`.
- Opening scenario: `H-001` 60 layers at day 126, zero reserve, `herd` detail, full observability, baseline perturbation, standard difficulty, pragmatist stance.
- Horizon: 365 days; 730 days noted for lay-cycle, molt and year-boundary claims.
- Runtime: **not re-probed** — no dispatcher probe, tests, lint, typecheck, `lat check`, full check chain or providers.
- Bound: above the 1,500-head housing cap and the 250-sentinel cap, per-bird claims are explicitly bounded.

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
| 9 Settled and durable | Partially functional | [gate-09](gate-09-settled-and-durable.md) |
| 10 Repeatable and economical | Partially functional | [gate-10](gate-10-repeatable-and-economical.md) |

## Supporting documents

- [Causal-chain matrix](causal-chain-matrix.md)
- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)
