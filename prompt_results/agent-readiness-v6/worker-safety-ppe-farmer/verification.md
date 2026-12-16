# Verification - worker-safety-ppe-farmer

## Method

- Current source first; design docs as context; prompt notes as leads.
- Traced registry -> schema export -> validation -> dispatcher -> handler -> engine -> Night -> observation -> ledger/NAV -> invariants.
- Runtime: **not probed** (no dispatcher run, no tests, no check chain, no provider; probe not authorized).
- Hypothetical run basis: seed `1`, `realism_v1`, default opening scenario, 365 days.

## Proved by source

| Claim | Class |
|---|---|
| `set_worker_schedule` provider schema omits `shiftHours`/`timeOffDays`/`housing` | source-verified |
| `get_safety_status` omits injuries and workers-comp claims | source-verified |
| Both bin-entry handlers call the same `performBinEntry` | source-verified |
| `ppeHazardFactor` and `heatInjuryFactor` feed live Night/observation paths | source-verified |
| Labour filings and payroll post once through the ledger | source-verified |

## Not proved

- Dispatcher success for `buy_ppe`/`file_labour_compliance` (runtime).
- Any injury-rate reduction measured over a season.
- Profitability of a safety spend on any seed.

## Minimal probe (if later authorized)

Seed 1, realism ruleset: compare two scripted crews (same tasks) - one with full PPE + certifications, one without - over 365 days, recording injury days lost, claims, wages, cash and NAV. Also call `set_worker_schedule` with `shiftHours: 10` through the dispatcher to observe the schema rejection.
