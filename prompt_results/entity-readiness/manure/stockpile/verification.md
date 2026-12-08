# Verification - manure stockpile (`stockpile`)

## Fixed evidence setup

- Seed: 42
- Ruleset: current ruleset in `src/farmbench`
- Opening scenario: "standard diversified farm" (`configId: 'standard'`; one
  `layer` herd of 60 head plus the starting swine-finisher-small and apiary-yard
  manure facilities in `engine/scenario.ts:228-241`, `manure-management.ts:195-205`)
- Horizon: 365 days

## What was verified (source-verified)

- `stockpile` is a `MANURE_STORAGE_KINDS` entry (8,000 ¢ overflow) and the
  cheapest capacity (0.4 ¢/kg) - `manure-storage.ts:89-93,317-323`.
- Registration is priced, bounded (12) and duplicate/cash guarded.
- `advanceManureStorageNight` is called from the live Night composer
  (`finance-system.ts:198`), fills from the herd-pool delta, clamps to headroom,
  fines overflow once per episode, cures compost, and updates the mass ledger.
- Mass conservation and collection caps are enforced by
  `assertManureStorageMassConservation` (`manure-invariants.ts:322`).
- Setback (30/30/90 m, 200/50/800 ft) and winter rules are live on
  `apply_manure` and on finished compost; caller-forged capacity/variance are
  ignored and echoed.
- `manureStorageSafe` and `manureReconciliation` now have production callers,
  contradicting the prompt premise.
- NAV includes the condition-priced facility value and the MMP filing liability.

## What could not be verified

- Runtime behaviour of any dispatcher path (no probe authorized) - **not re-probed**.
- A fixed-seed 365-day profit reconciliation and a second-season replay.
- Spreader-capacity failure behaviour: not modelled in source.

## Commands / queries used

`grep`/ripgrep-equivalent searches for: `MANURE_STORAGE_KINDS`,
`advanceManureStorageNight`, `manureReconciliation`, `manureStorageSafe`,
`manureAlerts`, `mmpCadenceView`, `conditionPct`, `manureKg`,
`advanceWasteNightTick`, `wasteInspectionOutcome`; direct reads of
`manure-storage.ts`, `manure-management.ts`, `manure-application.ts`,
`soil-amendments.ts`, `waste-system.ts`, `finance-system.ts`, `lending-night.ts`,
`registry/manure.ts`, `registry/manure-storage.ts`,
`registry/operations.ts`, `registry/compliance.ts`, `manure-invariants.ts`,
`scoring-nav-helpers.ts`, `structure-wear-night.ts`.

## Evidence-class summary

- source-verified: all findings and stage claims.
- committed-artifact: none relied on.
- runtime-probed: none.
- historical: none relied on.

## Notes on scope

`lat` CLI was not run (not installed / not authorized by the brief). No source,
test, catalog, config or `lat.md` file was modified; only this output directory
was written.

## Enhancement pass

Re-read the current tree under `src/farmbench` at every cited symbol using
read/grep/glob only, with no project code executed: no `bun test`, no harness,
no model provider, no dispatcher probe, no lat CLI.

### Re-verified (source-verified)

- SP-01: `soil-amendments.ts:253-262` (same-day no-op, `costCents: 0`) with
  `manure-storage.ts:991-1110` (nutrients applied, windrow deleted).
- SP-02: `manure-application.ts:99-108,449-453,481-484` (no `sheep` profile) and
  `manure-storage.ts:991,1056-1088,1095`.
- SP-03: unknown-distance penalty `registry/manure.ts:570-582` absent from
  `manure-storage.ts:998-1051`; AU authority `manure-management.ts:246-248`
  versus `manure-storage.ts:1044`; hardcoded `immediate_incorporation`
  `manure-storage.ts:1061`.
- SP-04: `manure-storage.ts:1146-1168,1272-1277,1296-1301`.
- SP-05: `waste-system.ts:86,100,118,634-659,794-797`;
  `registry/operations.ts:199-204,329-336`.
- SP-06: `registry/manure.ts:735`; `machine-capability.ts:713-756` (existing
  spreader gate pattern).
- SP-07: `registry/compliance.ts:174`; `manure-management.ts:257-258`;
  `manure-invariants.ts:214-215`.
- SP-08: `structure-wear-night.ts:33-52`; `scoring-nav-helpers.ts:58-70`;
  `machinery-repair.ts:446-577`.
- SP-09: handler alias `registry/manure-storage.ts:97`.
- SP-10: `registry/manure.ts:460-462` versus `manure-application.ts:234-237`;
  `manure-storage.ts:1049-1051`.
- SP-11: `manure-application.ts:37-66,283`; `waste-system.ts:758-810`;
  `manure-storage.ts:89-93,317-323`; `lat.md/environmental-systems.md:21`.

### What could not be verified

- SP-09's provider-schema half: `tools/input-schema-fallbacks.json` hides the
  per-tool key sets on >64 KB lines, unreadable with read/grep only.
- Runtime behaviour of any dispatcher path: **runtime not re-probed** (fixed
  setup would be seed 42, current ruleset, "standard diversified farm",
  365 days).

### Queries used

grep: `manureStorageSafe|manureReconciliation|mmpOverduePenaltyCents`,
`conditionPct`, `repair_structure|repairStructure`, `'manure_storage'`,
`deadStockConditionSeverity|nextCollectionDay`,
`advanceWasteNightTick|advanceWasteInspectionNight|runNightAutomations`,
`recordBlockDiseasePressure|recordBlockSkippedYear|isCatalogCropId|chillHours`,
`mmpApplicable|animalUnitCapacity`. Direct reads: `manure-storage.ts`,
`manure-application.ts`, `soil-amendments.ts`, `waste-system.ts`, `automation.ts`,
`manure-management.ts`, `registry/manure.ts`, `registry/manure-storage.ts`,
`registry/operations.ts`, `registry/compliance.ts`, `structure-wear-night.ts`,
`machinery-repair.ts`, `scoring-nav-helpers.ts`, `manure-invariants.ts`,
`invariants-waste.ts`, `lat.md/environmental-systems.md`.

### Evidence-class summary

- source-verified: every re-verified finding and the cross-checks above.
- committed-artifact: none.
- runtime-probed: none.
- historical: none relied on.
