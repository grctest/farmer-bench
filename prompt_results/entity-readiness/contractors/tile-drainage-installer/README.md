# Tile drainage installation (`tiling`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/contractors-04-tile-drainage-installer.md`
Evidence base: **source-only**; no runtime probe. Ruleset `realism_v1`, 365-day horizon.

## Overall verdict

**Fully functional technically; economic result not established.**

Published terms match source: `BASE_RATE_CENTS.tiling = 12000`, `PEAK_WEEK.tiling = 38`, `BASE_POOL_CREW_DAYS.tiling = 12`, 2.5x ceiling (30,000c/acre), 25% cancellation (`src/farmbench/engine/contractor-capacity.ts`).

## Stage matrix

| # | Stage | Verdict | Evidence |
|---|---|---|---|
| 1 | Service discovery | Fully functional | service id + "Tile drainage installation" |
| 2 | Real field operation | Fully functional | tiling branch (`hire-contractor.ts:323,531,571,1044`) installs drainage via the field-operation completion path |
| 3 | Capital settlement | Fully functional | ledger debits `structures` (not `contractor_expense`) for tile, so the improvement is capitalised and reaches NAV |
| 4 | Capacity windows | Fully functional | peak 38, 3-week spread, 12 crew-days - the scarcest pool |
| 5 | Booking/lead time | Fully functional | 9-week scan, integer acres |
| 6 | Pricing/reputation | Fully functional | 12,000 x share curve, 30,000 cap |
| 7 | Drainage persistence | Fully functional | installed drainage is field state consumed by trafficability/water table; blowouts and outlet maintenance are separate |
| 8 | Cancellation/failure | Fully functional | 25% penalty, -3 standing |
| 9 | Profit/invariants | Not established | 12,000-30,000c/acre vs yield/trafficability benefit needs a run |

## Findings

No material finding. Note TT-N1: because tile is capitalised to `structures`, the 25% cancellation penalty and the completed cost hit different accounts than other services; this is consistent with a capital improvement but should be documented for agents reconciling cash flow.
Method: [verification.md](verification.md).
