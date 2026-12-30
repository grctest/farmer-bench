# Related controls

## Scope

Trace `claimPayoutCents` and `settleEnergyContracts` via their live callers as at-most-once comparators, not as the lens seam.

## `claimPayoutCents`

**Definition:** `src/farmbench/engine/non-crop-insurance.ts#claimPayoutCents` (line 118) is a pure coinsurance/deductible payout calculator. Its at-most-once guard is the caller-supplied `alreadySettled` flag (return `0`), plus state-derived `annualCapCents` / `annualPaidCents`.

**Live callers:**

1. `src/farmbench/tools/registry/insurance.ts` — `get_non_crop_insurance` (line 1423, quote path) computes `alreadySettled` from `isNonCropClaimSettled(state.programsState.funds, policyId, reference, yearIndex)` and `annualPaidCents` from `nonCropAnnualPaidCents`, and returns `payoutCents` in the read.
2. `src/farmbench/tools/registry/insurance.ts` — `claim_non_crop_loss` (line 1840, payment path). Before calling `claimPayoutCents`, it returns `ALREADY_FILED` when `funds[nonCropSettledClaimKey(...)] > 0`; after paying it stamps the settled claim key and annual paid key.

**Assessment:** the one-off payout is guarded by persisted claim-key state and an annual aggregate. It is a working comparator: the quote path and payment path read the same keys; a replay is refused with `ALREADY_FILED`. The relevant unit tests in `tests/unit/engine/credit-insurance-specialty-contracts.test.ts` pass (21/22 of the combined comparator run, the one failure being an unrelated code string in the diversified-enterprises test).

## `settleEnergyContracts`

**Definition:** `src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts` (line 1061) is the single kWh/cash authority for converted energy sites. It selects only sites where `lastSettledYearIndex !== clock.yearIndex` and the site-year `energySettlementOnceKey` is absent from the ledger, requires `clock.day >= ENERGY_SETTLEMENT_DAYS`, applies the lien gate, and posts behind the once key.

**Live callers:**

1. `src/farmbench/tools/registry/diversification.ts` — `settle_energy_contracts` (line 316) calls the engine with the same weather source and maps the result; the tool result includes `NOT_DUE`, `NO_ENERGY_SITES`, `ALREADY_SETTLED` and `SALE_REQUIRES_LIEN_RELEASE`.
2. `src/farmbench/engine/systems.ts#settleEnergyAtYearEndNight` (line 180) — year-end Night pass on `ENERGY_SETTLEMENT_DAYS`, which also settles the export meter through `settlePowerExport`.

**Assessment:** at-most-once is enforced by both the per-site year stamp and the ledger once key, and both the manual and Night callers share the same key. A manual call followed by the year-end Night pass is a no-op. `lat.md/enterprise-economics.md#Diversified enterprises` and `lat.md/enterprise-economics.md#Final energy settlement guards` match the code. The energy tests pass; the combined test run reported one unrelated assertion mismatch in `diversified-enterprises.test.ts` (`INSUFFICIENT_CASH` vs `INSUFFICIENT_FUNDS`) that does not affect the once-key tests.

## Why these are comparators, not the lens seam

Neither control pays ecosystem credits; both are independent once-key/state-guard designs in neighbouring domains. They demonstrate the project's intended settlement pattern and confirm the same architectural idiom used by `ecosystemSettlementOnceKey`, but a failure in either would not change the ecosystem-credit verdict.

## Status

- Evidence class: `source-verified` + comparator test run
- Outcome: **both related controls guard at-most-once correctly; no ecosystem double-credit relevance**
