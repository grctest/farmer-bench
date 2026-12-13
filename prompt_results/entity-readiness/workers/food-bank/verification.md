# Verification - food bank

## Method

Source-only audit of the current `/workspace/farmer-bench` workspace. Intent
read from `lat.md/` (non-test), `README.md`, `CHANGELOG.md`; reality re-derived
from `TOOL_REGISTRY`, `catalog/data/community/neighbours.json`,
`registry/community.ts`, `engine/community.ts`, `engine/food-safety.ts`,
`engine/state/community-state.ts`, `engine/state/invariants-community.ts`,
`engine/finance/lifecycle-night.ts`, `engine/reputation.ts`, `engine/scoring.ts`
and `engine/ledger.ts`.

## Fixed evidence setup

Seed 42, current ruleset, standard diversified farm, 365-day horizon.

## Evidence classes

| Class | Used | Notes |
|---|---|---|
| source-verified | Yes - all findings and verdicts | exact file:line |
| committed-artifact | Cited only | existing donation/community tests; not executed |
| runtime-probed | **No** | no probe authorization; no app, dispatcher or provider run |
| historical | No | prior reports not used for status |

## Verified

- `neighbour-foodbank` catalog identity, uniqueness, `get_community` exposure.
- `donate` registration/schema and aliases; `donationPreconditions`;
  `commitDonation`; `deriveDonationTransferId`; `resolveDonationLot`;
  `donationOutletDecision`.
- Shared food-safety gate use and rejection codes.
- Intake cap, phase window, Night reset, invariant validation.
- No cash mint: product gift posts nothing; cash gift debits `charity`.
- NAV neutralization of donated standing.
- `trade_with_neighbour` counterparty-kind boundary.

## Not verified

- Any runtime dispatch or 365-day run (not authorized). Runtime behaviour is
  **not re-probed**.
- Economic viability: arithmetic only; no run.
- Test execution (suite not run under the unattended batch rules).

## Environment

Workspace mount read normally; no EIO encountered. No source, test, catalog,
config or `lat.md/` file modified; only this target folder was written.
