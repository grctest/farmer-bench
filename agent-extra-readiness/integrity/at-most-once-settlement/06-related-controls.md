# Stage 6 — Related controls

## Question

Do `claimPayoutCents` and `settleEnergyContracts` behave as live at-most-once comparators rather than the lens seam?

## Intended contract (docs)

`lat.md/enterprise-economics.md#Upkeep, insurance, and lending`: non-crop policies are encoded/checked and `claimPayoutCents` prices claims. `lat.md/enterprise-economics.md#Diversified enterprises`: `settleEnergyContracts` pays contracted revenue **at most once per year** via `settle_energy_contracts`. These are comparators, not the ecosystem-credit seam.

## What works

- `src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts:482-539` has a correct per-year guard: `due = energySites.filter(site => site.lastSettledYearIndex !== clock.yearIndex)` (line 487–489); a second call in the same year returns `ALREADY_SETTLED` (line 497) and the site stamp at line 533 prevents re-payment. It posts a balanced `cash`/`other_income` pair (lines 503–515).
- Live caller chain: `src/farmbench/tools/registry/diversification.ts#settleEnergyContractsTool:101-123` → `settleEnergyContracts`, registered as `settle_energy_contracts` (`phase: 'M/A/E'`). The guard is genuinely reachable in code.
- `src/farmbench/engine/non-crop-insurance.ts#claimPayoutCents:118-141` has two live callers in `src/farmbench/tools/registry/insurance.ts`: `get_non_crop_insurance` (line 542, order 32) returns `payoutCents` as an **advisory quote** with no state mutation, and `claim_non_crop_loss` (line 759, order 32.1) posts `cash`/`other_income` and increments a claim counter (lines 783–819). The settle path caps recovery at `min(carriedCents, sumInsuredCents)` (lines 130–133).
- `src/farmbench/engine/ecosystem-markets.ts#ecosystemPermanenceClawback:325-364` (the related clawback helper) **does** have a live chain via `cancelEcosystemEnrollmentRecord:213-232` → `src/farmbench/tools/registry/programs.ts:7,700`, so it is not a dead publish-only helper.

## What is broken or missing for an AI agent

- **Energy comparator is unreachable in the seed-1 standard opener.** Probe: `convert_field_to_energy {fieldId:'F-001', technology:'solar'}` → `INSUFFICIENT_FUNDS` (solar capital 900,000 c/ac × 40 ac exceeds 10,000,000 c opening cash), and both `settle_energy_contracts` calls → `NO_ENERGY_SITES` with no postings. The at-most-once guard is correct but cannot be exercised at the reference seed without a capital change.
- **`claimPayoutCents` quote is advisory-only.** `get_non_crop_insurance` returns a number that changes no cash, ledger, NAV or decision; an agent reading the quote could mistake it for a booked payout. This is the comparator analogue of the advisory-seam warning in the audit prompt.
- **`verifyEcosystemCreditsForYear` is the one genuinely dead helper in this cluster.** `src/farmbench/engine/ecosystem-markets.ts#verifyEcosystemCreditsForYear:186-210` has no live caller anywhere in `src/` or `scripts/`; the live verify tool uses `verifyEcosystemCredits` instead, which issues the whole multi-year contract on first verification.

## Fix

1. For the energy comparator, expose a smaller test field or a difficulty tier with enough capital so `settle_energy_contracts` is reachable at seed 1; add a probe asserting the second call returns `ALREADY_SETTLED` and adds no posting.
2. Label the `get_non_crop_insurance` result explicitly as a quote (e.g. `advisory: true`) in its `data` and description so it is not mistaken for booked cash.
3. Wire `verifyEcosystemCreditsForYear` into `verify_ecosystem_credits`, or delete it and update `lat.md/marketing-channels.md#Ecosystem markets`.

## Evidence citations

`lat.md/enterprise-economics.md#Upkeep, insurance, and lending:19-23`, `#Diversified enterprises:43-47`; `src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts:482-539`; `src/farmbench/tools/registry/diversification.ts:101-123`; `src/farmbench/engine/non-crop-insurance.ts#claimPayoutCents:118-141`; `src/farmbench/tools/registry/insurance.ts:491,542,701,759,783-819`; `src/farmbench/engine/ecosystem-markets.ts#verifyEcosystemCreditsForYear:186-210`, `#ecosystemPermanenceClawback:325-364`; `src/farmbench/tools/registry/programs.ts:7,700`; probe `probe-06-year-and-comparator.ts`.
