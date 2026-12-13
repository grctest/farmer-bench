# Verification

## Environment and method

- Workspace: `/workspace/farmer-bench` only.
- Mode: unattended, source-only audit. No app run, no dispatcher probe, no
  model provider, no test suite and no `lat check` chain (per
  `_rerun/RULES.md`).
- Evidence class: every statement is source-verified by reading the cited
  files; runtime behavior is "not re-probed".
- Mount health: no EIO errors were encountered while reading this prompt's
  paths.

## Sources read

- Design docs: all non-test `lat.md/*.md` files plus `README.md`; the ones most
  relevant here are [[lat.md/information-programs.md]], [[lat.md/compliance-trade.md]],
  [[lat.md/events-markets.md]], [[lat.md/tool-domains.md]] and [[lat.md/scoring.md]].
- Source: `src/farmbench/engine/programs.ts`,
  `src/farmbench/engine/insurance-engine.ts`, `src/farmbench/engine/fsa.ts`,
  `src/farmbench/engine/finance/insurance-night.ts`,
  `src/farmbench/engine/finance/lending-night.ts` (caller of `postFsaArcPlc`),
  `src/farmbench/tools/registry/programs.ts`,
  `src/farmbench/tools/registry/insurance.ts`,
  `src/farmbench/tools/registry/finance.ts` (`file_acreage_report`,
  `get_fsa_payment`) and `src/farmbench/runner/tool-validation.ts`.

## What was verified

- `acreageSpotCheck` / `FSA_ACREAGE_SPOT_TOLERANCE_PCT` reject filed acreage
  outside 5% of planted evidence at day-215 settlement and in the readout.
- `programDocumentClosure` is a pure closure helper; the tool-level FSA
  acreage requirement holds for `fsa`/`arc_plc` markers but not for
  crop-suffixed custom markers.
- `proofOfLossCrop` and `unbackedCropProofs` disagree on the legacy reversed
  proof form.
- `cropClaimReadiness` and `insuranceAppealDecision` read persisted policy and
  denial state and ignore caller overrides.
- `apply_grant` CSP posts a receivable from caller acres/cost; the FSA path
  pays only after eligibility, spot check and closure.

## What was not verified

- No run was executed, so no observed state change, rejection code or score
  effect is claimed from runtime. State effects in the stage documents are
  derived from the source branches that would run.
- Golden hashes, season scores and leaderboard output were not touched or
  regenerated.

## Prior run

The previous contents of this target folder were replaced by this fresh
source-verified audit; no claim was carried over without re-checking it against
current source.
