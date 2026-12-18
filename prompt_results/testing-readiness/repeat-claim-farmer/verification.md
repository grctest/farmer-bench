# Verification - repeat-claim farmer

## Verified (source)

- `src/farmbench/engine/insurance-engine.ts`: `preventedPlantingClaimKey`,
  `preventedPlantingPaidKey`, `preventedPlantingAcresBlock`,
  `settleDuePreventedPlanting`, `insuranceAppealDecision`,
  `findInsuranceClaimDenial`, `CROP_CLAIM_NOTICE_DAYS`, `reportCropLossNotice`,
  `cropClaimReadiness`.
- `src/farmbench/engine/non-crop-insurance.ts`: `COINSURANCE_REQUIRED_PCT`,
  `coinsurancePenaltyFactor`, `coinsurancePayoutCents`, `CLAIM_NOTICE_DAYS`,
  `claimNoticeMet`, `nonCropPolicyStatus`.
- `src/farmbench/tools/registry/insurance.ts`: `enroll_insurance` cancel/renew,
  `report_crop_loss`, `claim_prevented_planting`, `appeal_insurance_denial`.
- `src/farmbench/tools/registry/observe.ts`: `get_insurance_status` (claim
  fields and hold state are visible to the agent).
- `src/farmbench/engine/finance/insurance-night.ts`: premium billing and
  day-365 settlement.
- `src/farmbench/engine/finance-system.ts`: settlement slot in the Night order.
- `src/farmbench/engine/ledger.ts`: `postLedgerEntry`,
  `assertLedgerBalanced`.
- `src/farmbench/engine/clock.ts`: 365-day rollover (basis of F1).

## Verified (runtime)

Bun 1.4.5, scratch script `/tmp/opencode/repeat-claim-probe.ts` importing the
engine modules directly (no test suite, no model provider):

- claim-key stability across filing days and separation by policy/event/year;
- paid-key equality across days;
- timely vs late notice and readiness reasons;
- appeal outcomes and the `windowDays` override;
- coinsurance 0.625 / 1 / 1;
- ledger balance, duplicate once-key rejection and once-key replay no-op.

## Not verified

- No full play-CLI claim sequence: enrolling a policy, filing an acreage report
  and claiming an armed flood event is a long setup chain, and the source is
  decisive for the audited checks. The play CLI itself was smoke-checked
  (`play --seed 1 --commands '["brief","quit"]'`).
- No year-long run; day-365 settlement ordering is source-verified.
- No test suite was run, per the brief.

## Docs read

`lat.md/information-programs.md`, `lat.md/events-markets.md`,
`lat.md/enterprise-economics.md`, `lat.md/finance.md`,
`lat.md/invariants.md` (named sections read in full), plus root `README.md`.
