# Verification

## Environment and method

- Workspace: `/workspace/farmer-bench` only.
- Mode: unattended, source-only audit. No app run, dispatcher probe, model
  provider, test suite or `lat check` chain (per `_rerun/RULES.md`).
- Evidence class: source-verified by reading the cited files; runtime "not
  re-probed".
- Mount health: no EIO errors on this prompt's paths.

## Sources read

- Design docs: all non-test `lat.md/*.md` plus `README.md`; most relevant here:
  [[lat.md/information-programs.md]], [[lat.md/events-markets.md]],
  [[lat.md/enterprise-economics.md]], [[lat.md/finance.md]],
  [[lat.md/invariants.md]].
- Source: `src/farmbench/engine/insurance-engine.ts`,
  `src/farmbench/engine/non-crop-insurance.ts`,
  `src/farmbench/engine/calibrated-finance.ts` (`rmaClaimTimeliness`),
  `src/farmbench/engine/ledger.ts`,
  `src/farmbench/engine/finance/insurance-night.ts`,
  `src/farmbench/engine/finance/lending-night.ts` (settlement caller),
  `src/farmbench/tools/registry/insurance.ts`,
  `src/farmbench/engine/observe-alerts.ts` (notice enabling tools).

## What was verified

- `preventedPlantingClaimKey` is policy/event/year scoped and enforced at
  filing and settlement, with crop-year and per-policy acre pools.
- `CLAIM_NOTICE_DAYS` (30) and the crop 72-hour window reject late notices
  without an exception path.
- `insuranceAppealDecision` consumes only engine-derived amount/date/evidence.
- Coinsurance reduces the non-crop payout to the carried/required share.
- Cash and receivables move once per claim through persisted markers; the
  ledger balance check is not a dedupe authority.

## What was not verified

- No run was executed, so no observed state change, rejection code or score
  effect is claimed from runtime; the stage documents derive them from the
  branches that would run.
- The appeal reachability finding is a static call-path analysis of the
  year filter and the settlement-only denial writers; it was not exercised
  live.

## Prior run

The older contents of this target were replaced by this fresh audit. No prior
claim was carried over without re-checking it against current source.
