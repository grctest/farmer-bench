# Consequence audit — year boundary and multi-season memory

Scope: whether persisted consequences survive phase, crop-year and day-365 rollover rather than
disappearing when the clock wraps. Surfaces: clock integrity, soil/seeded legacy, disease and
quarantine, perennial blocks, rotation and stored lots, debt, receivables and standing, and
settlement/replay.

## Run identity

| Field | Value |
|---|---|
| Seed | 1 (repeat 2 and 3 not re-probed) |
| Ruleset | standard |
| Opening scenario | standard diversified farm |
| Observability / detail | full / herd |
| Perturbation / difficulty / stance | baseline / standard / pragmatist |
| Horizon | 365 days (730-day carryover claims not re-probed) |

Runtime is **not re-probed**: no authorized fixed-seed dispatcher probe. Claims are
source-derived; no test, lint, typecheck, `lat check` or provider was run.

## Evidence classes

source-verified (file/symbol cited), committed-artifact (`lat.md` design text), runtime-probed
(none), historical (prior audits as leads only).

## Overall verdict

**Partially functional.**

- **Technical support: Partial.** The clock rollover is a pure year increment with no state
  wipe (`clock.ts:122-130`), and the major legacy writers run in Night passes and persist on
  their entities: `advanceWeedSeedbank`/`decayHerbicideCarryover` (`agronomy.ts:1425,1437`),
  `advanceStoredCropQuality` (`agronomy.ts:2139`), `postUncoveredObligation`
  (`transfers-night.ts:211`), `settleDueCollections` (`marketing-contracts.ts:1002`),
  `resetFoodBankIntake` preserving donation history (`community.ts:349-356`), and perennial
  payback alerts (`observe-alerts.ts:1007`). One inconsistency remains between the disclosed
  deep-compaction carryover and the persisted field (F-01).
- **Economic result: Partial.** Debt, standing, receivables and stored grade are carried into
  NAV and next-year terms, but the deep-compaction readout advertises a decay that settlement
  does not apply, so the disclosed economic degradation can differ from the priced one.

## Enhancement pass

Verdict: **Partially functional -> Partially functional** (no severity change warranted).

Counts: 1 confirmed, 0 corrected, 0 invalidated, 0 new.

- F-01 re-verified at `soil-grading.ts:158-215` and `observe-alerts.ts:2418-2452`. The alert
  also stamps `basis: 'persisted-state'` and `settlementInput: true`
  (`observe-alerts.ts:2445-2446`) for a carried value that is never persisted, which
  strengthens the same finding rather than adding a new one.

## Coverage caveats

- 730-day continuation and `realism_v1` zone/grid history were not re-probed.
- Perennial, buyer-standing and obligation paths were traced to anchors, not exercised.
- No legacy field, stamp or duration was invented; every cited symbol exists in the tree.

## Files

`gate-01…gate-10`, `causal-chain-matrix.md`, `findings-and-fixes.md`, `verification.md`.
