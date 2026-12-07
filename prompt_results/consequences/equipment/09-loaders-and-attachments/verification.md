# Verification

## Run identity

seed 42, `standard`, "standard diversified farm", 365 days (730 for infrastructure persistence), observability full, livestock herd, perturbation baseline, difficulty standard, stance pragmatist. **Runtime not re-probed.**

## Verified (source-verified)

- Catalog ids: `skid_loader:412`, `skid_loader_bucket:441`, `skid_loader_blade:470`, `skid_loader_forks:499`.
- `constructAttachmentGate` (`application-constraints.ts:2021`), `loaderOverloadWearUpliftPct` (`:2063`), `loaderTipHazardPct` (`:2081`), `loaderOperatorSafetyGate` (`labor.ts:650`).
- `repair_structure` construct-order precondition and bounded gain (`tools/registry/machinery-repair.ts:39`, `:430`, `:478`).
- `infrastructureToolEntries` (`tools/registry/infrastructure.ts:113`).

## Not verified

- No run; no probe. Fire/spill settlement, worker injury, 730-day persistence, replay idempotency.

## Queries

- `constructAttachmentGate|loaderOverloadWearUpliftPct|loaderTipHazardPct|ratedLoadT|suitableConstructTasks` over `src/farmbench`.
- Catalog id grep over `catalog/data/equipment.json`.

## Evidence summary

source-verified: catalog ids, loader constraint/safety helpers, infrastructure tools. runtime-probed: none. historical: none.
