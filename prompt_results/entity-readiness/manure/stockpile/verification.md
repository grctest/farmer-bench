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
