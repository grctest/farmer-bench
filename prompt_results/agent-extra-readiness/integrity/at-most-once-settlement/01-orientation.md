# Stage 1 - Orientation

Identify which verified ecosystem records are eligible for a one-time credit payment.

## What the docs say

`lat.md/marketing-channels.md#Ecosystem markets` describes the lifecycle: `ecosystemPracticeEligible` gates enrollment, `verifyEcosystemCredits` issues credits after practice and evidence checks, and `ecosystemCreditPaymentCents` prices the payment. Rates are 0.35 carbon, 12 water-quality, 1 biodiversity and 8 nitrogen credits per acre-year, reduced by measurement uncertainty. The contract term can shorten to one year (`ECOSYSTEM_SHORT_TERM_CONTRACT_YEARS`) so settlement is reachable in a season. The doc states that "settlement stamps typed year/day fields alongside the note once-guard".

## What the code shows

- A record is eligible for payment when `status === 'verified'`, `creditsIssued > 0`, its term has ended (`ecosystemRecordExpired`, `ecosystem-markets.ts:628-636` for the auto paths; the explicit tool does not require expiry), and the completion marker is absent.
- `ecosystemCreditPaymentCents(program, creditsIssued)` is the pricing authority; live callers are the explicit tool (`advanced-systems.ts:2165`), the Night lifecycle pass (`financial-lifecycle.ts:257`), verification quote stamping (`ecosystem-markets.ts:399,489`), clawback (`:798,815`) and the NAV view (`:779`).
- `get_enterprise_status` and the observation expose ecosystem records and `settle_ecosystem_credits` as the enabling tool (`observe-alerts.ts:962`, `observe-views.ts:1368`, `profit-opportunities.ts:359`), so the action is discoverable.

## What is missing

- The docs do not state that the explicit tool may settle a record **before** expiry while the auto paths settle only at expiry; both are legal, but an agent reading only the docs could believe settlement waits for the term to end.

## Verdict

Functional.
