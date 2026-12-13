# Verification

## Fixed evidence setup

- Seed: `1` (persona example). Current ruleset. Opening scenario: "standard diversified
  farm". Horizon: 365 days.
- No dispatcher probe, harness run, `bun test`, full check chain or live model provider was
  used. Runtime behaviour is **not re-probed**; every claim is **source-verified** from the
  current tree.
- No mount errors were encountered while reading this project.

## What was verified

- RMA profile, premium, harvest price and timeliness:
  `src/farmbench/engine/calibrated-finance.ts:134-276`.
- Enrollment authority, ignored caller arguments, APH derivation and premium:
  `src/farmbench/tools/registry/insurance.ts:181-412`.
- Loss report, first-loss binding, duplicate rejection, readiness and appeal:
  `src/farmbench/engine/insurance-engine.ts:289-519`, `:830-880`, `:1029-1226`;
  `src/farmbench/tools/registry/insurance.ts:419-1108`.
- Day-365 settlement, fraud checks, coverage-void gate, denial notices and posting:
  `src/farmbench/engine/finance/insurance-night.ts:1-377`;
  `src/farmbench/engine/finance-system.ts:140-196`.
- Prevented-planting claim and settlement:
  `src/farmbench/engine/insurance-engine.ts:587-827`;
  `src/farmbench/tools/registry/insurance.ts:693-943`;
  `src/farmbench/engine/finance/lending-night.ts:108-118`.
- Status readout: `src/farmbench/tools/registry/observe.ts:1185-1295`.
- Market price exists and has no insurance caller:
  `src/farmbench/engine/markets.ts:651-653`.

## What could not be verified

- The actual seed-1 dispatcher result: realized yields, whether an agent files a claim in a
  real run, the cash amount, and whether the standing-acre mint is reachable inside one
  season's phase order. These need a runtime probe that was not authorized.
- Whether `assertStateInvariants` accepts every intermediate state on the settlement path
  (only the code path was read).

## Queries used

- `grep` over `src/farmbench` for `RMA_CROP_PROFILES`, `rmaProducerPremiumCentsPerAcre`,
  `rmaHarvestPriceCentsPerBu`, `rmaClaimTimeliness`, `aphYieldFromHistory`,
  `harvestYieldsBefore`, `insurancePremium`, `insuranceSubsidyCents`,
  `rmaInsurancePremiumCents`, `insuranceSettlementNight`, `insuranceBillingNight`,
  `settleDuePreventedPlanting`, `latePlantingGuaranteeFactor`, `latePlantingMaxDays`,
  `latePlantingLossPctPerDay`, `harvestPriceCentsPerBu`, `marketPrice`, `plantedAcres`,
  `harvestLog`, `growingCropValueCents`, `prevented_planting`.
- Direct reads of the cited files and of the listed `lat.md` sections.
- `lat search` / `lat locate` returned no sections in this workspace during the run, so
  direct reads and `grep` were used instead.

## Evidence-class summary

| Class | Count |
| --- | --- |
| source-verified | all 12 findings |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |

## Known-good checks

- Caller price/APH/rate/subsidy overrides are ignored and echoed
  (`src/farmbench/tools/registry/insurance.ts:344-349`).
- One settlement per policy year is enforced by `settledYear` in every branch
  (`src/farmbench/engine/finance/insurance-night.ts:147-154`, `:340-344`).
- The indemnity posting is balanced and cash is refreshed from the ledger
  (`src/farmbench/engine/effects.ts:126-140`).
