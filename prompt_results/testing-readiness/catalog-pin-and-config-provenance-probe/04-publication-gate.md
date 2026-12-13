# Path 4: publication gate

Objective 4 - two differently configured runs cannot land on the same ranked
board.

## Intended behaviour

`lat.md/validity.md#Publication gates`: V1 covers fairness and pins five run
knobs plus rules/tools/settings hashes; V10 blocks one-run boards; boards stay
separate by source. `lat.md/design-decisions.md`: a ruleset change needs a
separate board.

## Source evidence

- `src/farmbench/validity/gates.ts#evaluateFairness` (654-744) rejects a model
  whose `seedSetHash`, `startStateHash`, `promptHash`, `rulesHash`,
  `toolsHash`, `settingsHash`, `inspectionProbability`, `stance`,
  `difficulty`, `observability` or `perturbation` differs from the first
  model, and requires the five knobs to be non-null (688-699).
- `rulesHash` is `canonicalHash(runConfig)` (`src/farmbench/season/attempt.ts:332`),
  so cell size, livestock detail, difficulty, observability, perturbation and
  the strict flags are covered by V1 *if* they are in `RunConfigState`.
- `catalogHash` is **not** compared by V1. `FairnessModelEvidence`
  (`gates.ts:51-66`) has no catalog field.
- `src/farmbench/validity/bundles.ts#detectAdapterDrift` (86-116) does compare
  `catalogHash`, `rulesHash`, `scoringHash`, provider/model/settings, and
  `assertSameAdapterEntry` (118-128) throws on drift - but its only caller is
  V12's disclosure path (`src/farmbench/validity/disclosure.ts:191`), and V12
  is emitted only when disclosure evidence is supplied (`gates.ts:537-549`).
- `src/farmbench/validity/bundles.ts#compareRunArchives` (29-72) has no
  production caller (grep over `src` and `scripts`).
- `src/farmbench/validity/gates.ts#evaluateRankedSample` enforces the V10
  floor (`MIN_RANKED_ATTEMPTS`, `src/farmbench/runner/rankability.ts`), and
  `src/farmbench/season/reports.ts#joinBoardViews` refuses mixed board sources
  (`MIXED_BOARD_SOURCES`) per `lat.md/validity.md:75`.
- `src/farmbench/validity/publish-gate.ts#evaluatePublicationGate` (47-127)
  decides on `report.publishable && verifiersSatisfied && evidenceComplete &&
  !strictProfileFailed`; it never compares catalogs itself - it trusts the
  evidence file.

## Assessment

The *configuration knobs* are well gated by V1; the *catalog* is gated only by
the conditional V12 and by per-run archive verification (V3 verifies each
archive against its submitted root, not that all models share one catalog). A
catalog change that leaves `startStateHash`, `promptHash`, `toolsHash`,
`settingsHash` and `rulesHash` unchanged would pass V1 - e.g. a change to a
price, yield or weather constant that does not alter the opening state or the
prompt. That is a **LOW-1** gap, not a demonstrated merge: the evidence file is
operator-supplied and V3/V12 would usually catch gross drift.

Runtime not re-probed.
