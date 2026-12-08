# Verification - compost windrow (`compost windrow`)

## Fixed evidence setup

- Seed: 42
- Ruleset: current ruleset in `src/farmbench`
- Opening scenario: "standard diversified farm" (`configId: 'standard'`)
- Horizon: 365 days

## What was verified (source-verified)

- `COMPOST_TURNS_REQUIRED = 3`, `COMPOST_CURE_DAYS = 60`,
  `COMPOST_FINISHED_SHARE = 0.55`, `MAX_COMPOST_WINDROWS = 12`
  (`manure-storage.ts:102-111`).
- `buildCompostPile`, `turnCompost` and `applyFinishedCompost` are live tool
  handlers; the cure transition runs in the Night composer
  (`finance-system.ts:198`).
- `applyFinishedCompost` delegates to `applySoilAmendment` and to the shared
  setback/winter gates, and changes field nutrient state.
- Windrow feedstock is reconciled against the mass ledger by the invariant.
- `manureStorageSafe` and `manureReconciliation` have live callers (prompt
  premise stale).

## What could not be verified

- Runtime behaviour of any dispatcher path - **not re-probed**.
- A fixed-seed 365-day profit reconciliation and a second-season replay.
- Spreader-capacity failure behaviour: not modelled.

## Commands / queries used

Searches for `buildCompostPile`, `turnCompost`, `applyFinishedCompost`,
`COMPOST_TURNS_REQUIRED`, `COMPOST_CURE_DAYS`, `COMPOST_FINISHED_SHARE`,
`MAX_COMPOST_WINDROWS`, `applySoilAmendment`, `conditionPct`; direct reads of
`manure-storage.ts`, `soil-amendments.ts`, `manure-application.ts`,
`registry/manure-storage.ts`, `registry/manure.ts`, `manure-invariants.ts`,
`finance-system.ts`.

## Evidence-class summary

- source-verified: all findings and stage claims.
- committed-artifact: none relied on.
- runtime-probed: none.
- historical: none relied on.

## Enhancement pass

Re-checked against current source on the same fixed setup (seed 42, current ruleset, "standard
diversified farm", 365 days). Runtime **not re-probed**; no dispatcher probe was authorized.

What was re-verified (source-verified):

- `applyFinishedCompost` and its settlement path: `soil-amendments.ts:221-376` (idempotent no-op
  at `:253-261`, ledger at `:318-353`), `manure-storage.ts:976-1111` (nutrients `:1056-1088`,
  windrow removal `:1095`).
- Freeboard alert unreachability: `manure-storage.ts:1143-1168` and
  `waste-system.ts:406-422`.
- Turn/cure labour: `manure-storage.ts:625-676`, `:927-973`; owner hours
  `tools/registry/manure-storage.ts:31-78,241-256`.
- Facility wear and NAV: `finance/structure-wear-night.ts:12,33-52`;
  `scoring-nav-helpers.ts:58-70`; `machinery-repair.ts:437-579`.
- Winter boundary: `tools/registry/manure.ts:460-488`;
  `manure-application.ts:234-237`; `manure-storage.ts:1044`.
- Schema parity for `verb`: `tools/input-schema-fallbacks.ts:525,701,779,973-992`;
  `tools/registry.ts:276-283,339-355`; `tools/registry-types.ts:274-283`.

What was corrected or invalidated:

- CW-03: `apply_manure` uses `animalUnitCapacity` (design + storage), not `effectiveAnimalUnits`.
- CW-06: current line refs are `:12,33-52`; `repair_structure` rejects with `UNKNOWN_STRUCTURE`.
- CW-08: invalidated - `verb` is admitted through the shared fallback key set.

What could not be verified: any runtime behaviour, a fixed-seed 365-day profit reconciliation, or
a second-season replay (unchanged from the original pass).

Queries/reads used this pass: `grep` for `MANURE_STORAGE_KINDS|COMPOST_|applyFinishedCompost|
turnCompost|manureStorageSafe|manureStorageAnimalUnits|manureWinterSpreadAssessment|
mmpOverduePenaltyCents|mmpCadenceView|manureReconciliation|advanceManureStorageNight`; direct
reads of `manure-storage.ts` (full), `manure-application.ts` (winter/setback/nutrient ranges),
`soil-amendments.ts` (apply path), `waste-system.ts` (duty/inspection ranges),
`input-schema-fallbacks.ts`, `registry.ts`, `registry-types.ts`, `registry/manure-storage.ts`.

Evidence-class summary for this pass: all new/corrected claims are **source-verified**; no
committed-artifact, runtime-probed or historical claim was added.
