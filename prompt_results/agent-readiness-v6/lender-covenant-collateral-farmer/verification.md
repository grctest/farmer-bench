# Verification - lender covenant and collateral

## Fixed setup

- Seed: 42 (recorded; no run executed)
- Ruleset: `realism_v1` (sole ruleset)
- Opening scenario: default single-mode run (1 m zones/grid, individual livestock detail, standard difficulty)
- Horizon: 365 days
- Runtime: **not re-probed**

## What was verified (source-verified)

| Query | Result |
| --- | --- |
| `read lender.ts:90-330, 330-566, 560-900, 1000-1413` | thresholds, collateral from state, advance rate, line limit, pledge/payoff/release, lien guard, covenant inputs/results/remedy/check, rollover, guarantee pricing |
| `read finance/lending-night.ts:1-190` | interest, disbursements, covenant Night, overdraft distress |
| `read finance-credit.ts:180-600, 735-1125` | request credit, guarantee pricing and fee, denial, pledge, payoff, release |
| `read finance.ts:330-470, 820-905, 1379-1560` | operating line draw, disbursement settlement, lender status what-if |
| `grep new_debt_without_consent` | write `finance.ts:454`, read `lender.ts:1050`, no clearing path |
| `grep withCovenantCapex` | only `machinery.ts:1291` |
| `grep lienSaleGuard` | consumers in markets, machinery, logistics, market-channels, markets-specialty, leases, structures |
| `grep eligibleCollateralFromState` | `lender.ts:233`, used by `borrowingBaseFromState:309` |

## What was not verified

- Registry/schema/dispatcher parity for every finance tool.
- The day-1/day-30/day-275/day-306 behaviours as a whole timeline.
- Whether a caller-claimed denial can ever unlock government direct (source says no: `record_credit_denial` is advisory and `commercialDenialOnRecord` reads only engine-written markers).
- Profit across clean, breached and denied seasons.

## Environment limitations

- None encountered (no mount EIO on any path read).

## Evidence summary

- 0 Critical, 2 High (LEND-01, LEND-02), 1 Medium (LEND-03), 2 Low (LEND-04, LEND-05).
- M-43-1: not reproducible at current source.
- Overall verdict: **Partially functional**.
- Economic result: **not verifiable** without an authorized fixed-seed run.
