# Findings and fixes - beef cow-calf

## C-F1 - RESOLVED: THI conception/early-loss authority

- Evidence: `src/farmbench/engine/livestock-breeding.ts#thiConceptionPenalty` is exported and applied inside `gestationLossProbability`, which `advanceHerdGestation` feeds day weather; bounded at 0.15 (source-verified). Do not re-report as open.

## C-F2 - No fixed-seed proof of in-run calving (High for evidence, not necessarily for code)

- Evidence: 283-day gestation fits 365 days (arithmetic, source-verified); no dispatcher run exists in this audit.
- Fix: add a unit test that breeds on day 1, advances 283 days, and asserts a calf row plus dam state in `tests/unit/engine/livestock-breeding-calving.test.ts`.
- Regression: positive - calf appears, dam lactation starts; negative - an unbred cow produces no calf.

## C-F3 - Verification limit only

- The pony check can confirm shapes but not the realized calving; not a source defect.

## C-F4 - No pre-sale calf grade (Medium)

- Evidence: `processorDeliveryAcceptance` grades at delivery; no pre-sale grade is published on the calf lot (source-verified absence on the sale path read).
- Fix: `src/farmbench/engine/livestock-processing.ts#beefCarcassGradeForHerd` - expose the projected grade on `get_herd_status` before sale.
- Regression: positive - projected grade matches settled grade on the same state; negative - a withheld weight changes the projection, not the settled truth.

## C-F5 - Dystocia assistance path not re-probed (Medium)

- Fix: `src/farmbench/engine/livestock-breeding.ts#dystociaAtCalving` - assert the unassisted path raises calf loss and the assisted path clears it in a unit test.
