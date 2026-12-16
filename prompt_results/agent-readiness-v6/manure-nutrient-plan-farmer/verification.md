# Verification - manure-nutrient-plan-farmer

## Method

- Current source first; design docs as context; prompt notes as leads.
- Traced registry -> schema -> validation -> dispatcher -> handler -> engine -> Night -> observation -> ledger/NAV -> invariants.
- Runtime: **not probed** (no dispatcher run, no tests, no check chain, no provider; probe not authorized).
- Hypothetical run basis: seed `1`, `realism_v1`, default opening scenario, 365 days.

## Proved by source

| Claim | Class |
|---|---|
| Status computes MMP cadence with zero grace; Night uses 30 days | source-verified |
| Generic filing fallback uses caller `daysLate` while echoing it as ignored | source-verified |
| Storage mass conservation is invariant-checked within 1 kg | source-verified |
| Application nutrient credit is efficacy-scaled once | source-verified |
| Finished compost routes through `applySoilAmendment` | source-verified |

## Not proved

- Dispatcher success of each manure action (runtime).
- Actual overflow/penalty amounts in a live season.
- Profitability of the manure enterprise.

## Minimal probe (if later authorized)

Seed 1, realism ruleset: file an MMP, then read `get_mmp_status` on the anniversary and on anniversary+29/+30 to compare status against charges. Apply manure and verify soil N rises by the efficacy-scaled amount, not the gross record.
