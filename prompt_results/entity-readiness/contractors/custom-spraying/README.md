# Custom spraying (`spraying`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/contractors-02-custom-spraying.md`
Evidence base: **source-only**; no runtime probe. Ruleset `realism_v1`, 365-day horizon.

## Overall verdict

**Fully functional technically; economic result not established.**

Published terms match source exactly: `BASE_RATE_CENTS.spraying = 900`, `PEAK_WEEK.spraying = 16`, `SEASON_SPREAD_WEEKS = 3`, `BASE_POOL_CREW_DAYS.spraying = 40`, 2.5x ceiling (2,250c/acre), 25% cancellation (`src/farmbench/engine/contractor-capacity.ts`).

## Stage matrix

| # | Stage | Verdict | Evidence |
|---|---|---|---|
| 1 | Service discovery | Fully functional | `CONTRACTOR_SERVICE_IDS`/labels; hire tool |
| 2 | Immediate use is gated | Fully functional | immediate spraying without `productId` + positive `rateLPerAcre` returns `ENABLING_TOOL_REQUIRED` with `enablingTool: 'spray_field'` (`src/farmbench/tools/registry/machinery/hire-contractor.ts:1000-1003`) |
| 3 | Real effect | Fully functional | booked spraying locks capacity only; an actual pass builds `WO-CONTRACTOR-SPRAY` (1015) with `kind: 'spray_field'` and the shared spray settlement consumes the product |
| 4 | Capacity windows | Fully functional | peak 16, 3-week spread, 40 crew-day pool, `CONTRACTOR_UNAVAILABLE` with next week |
| 5 | Booking/lead time | Fully functional | 9-week scan, integer acres, `crewDays = max(1, ceil(acres/10))`, physical cap |
| 6 | Pricing/reputation | Fully functional | 900 x (1 + 1.5 share^2), 2.5x cap; standing adjusts capacity not price |
| 7 | Quality gates | Fully functional | label/PHI/REI and pollinator gates still apply inside the spray path |
| 8 | Cancellation/failure | Fully functional | 25% penalty, -3 standing, no mint |
| 9 | Settlement/NAV | Fully functional | one `contractor_expense`/`cash` posting at the locked rate x acres |
| 10 | Profit/invariants | Not established | needs a seeded run |

## Findings

No material finding. Note CT-N1: `bookContractor` returns `{ok:false, code:'CONTRACTOR_UNAVAILABLE'}`; the prompt describes a `RangeError` - the tool-boundary behaviour was not verified.
Method: [verification.md](verification.md).
