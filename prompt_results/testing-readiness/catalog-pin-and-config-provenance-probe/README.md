# Catalog-pin and configuration-provenance probe

Comparability audit: a run must pin its catalog and behaviour-affecting configuration at
creation, refuse a mid-season swap, and never share a leaderboard row with a differently
configured run.

## Verdict

**Partially functional.** The catalog hash is recorded in the run identity and
`restoreRun` refuses a mismatched catalog, but the *session/replay* path loads the catalog
from disk and never checks it against the recorded hash. Behaviour-affecting knobs
(livestock detail, spatial cell size, ruleset) are hardcoded in result provenance rather
than read from configuration, and the adapter-config digest omits stance, inspection
probability, difficulty, observability, perturbation and cell size.

`original verdict -> enhanced verdict`: Partially functional -> Partially functional (verdict held on
re-verification).

**Enhancement pass:** 5 original findings re-verified: 5 confirmed, 0 corrected, 0 invalidated, 1 new
(NEW-01 Low). See `findings-and-fixes.md`.

## Technical result

- Pin recorded: `facade.ts:223` stores `catalogHash: catalog.hash`.
- Pin enforced on restore: `facade.ts:262-266` throws `TypeError` on mismatch.
- Pin NOT enforced in `createSession`: `dispatcher.ts:378-424` uses `run.catalog`
  directly; `runReplay`/`runReplayResume` pass `catalogHash` from the run meta but the
  session ignores it (`replay.ts:221-232`, `345-356`).
- Provenance mislabels config: `results.ts:589-591` writes `rulesetId:'realism_v1'`,
  `livestockDetail:'cohort'`, `spatialCellM:1` regardless of input, while
  `resolveRunConfig` stamps `livestock.detail:'individual'` and allows cellM 5/10
  (`run-config.ts:243`, `122-127`).
- Drift detection incomplete: `detectAdapterDrift`/`adapterConfigDigest` cover rules,
  catalog, scoring, engine build, CLI identity, model settings, horizon, season
  commitment, bundle - not the optional knobs (`bundles.ts:86-116`,
  `results.ts:680-694`).

## Economic result

A silently repriced replay or a merged leaderboard row can misstate a run's score without
any ledger error. Not re-probed at runtime.

## Evidence setup

Seed 42, current ruleset (`realism_v1`), opening scenario "standard diversified farm",
horizon 365 days. Runtime **not re-probed**.

## Stages

- [stage-pin-at-creation.md](stage-pin-at-creation.md)
- [stage-no-hot-swap.md](stage-no-hot-swap.md)
- [stage-config-in-provenance.md](stage-config-in-provenance.md)
- [stage-publication-gate.md](stage-publication-gate.md)
- [stage-replay-uses-pin.md](stage-replay-uses-pin.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Findings

High 1, Medium 2, Low 2 (original) -> High 1, Medium 2, Low 3 (enhanced: +NEW-01). See
[findings-and-fixes.md](findings-and-fixes.md).
