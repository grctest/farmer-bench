# Custom spraying (`spraying`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/contractors-02-custom-spraying.md`
Evidence base: **source-only**; no runtime probe. Ruleset `realism_v1`, 365-day horizon.

## Overall verdict

**Fully functional technically; economic result not established -> Partially functional technically (immediate contractor spray path); economic result not established.**

Enhancement pass: 7 confirmed, 5 corrected, 0 invalidated, 3 new (counts over the headline term claim, the 10 stage rows and CT-N1; see Findings and [verification.md](verification.md)).

Published terms match source exactly: `BASE_RATE_CENTS.spraying = 900`, `PEAK_WEEK.spraying = 16`, `SEASON_SPREAD_WEEKS = 3`, `BASE_POOL_CREW_DAYS.spraying = 40`, 2.5x ceiling (2,250c/acre), 25% cancellation (`src/farmbench/engine/contractor-capacity.ts`).

## Stage matrix

| # | Stage | Verdict | Evidence |
|---|---|---|---|
| 1 | Service discovery | Fully functional | `CONTRACTOR_SERVICE_IDS`/labels; hire tool |
| 2 | Immediate use is gated | Fully functional | immediate spraying without `productId` + positive `rateLPerAcre` returns `ENABLING_TOOL_REQUIRED` with `enablingTool: 'spray_field'` (`src/farmbench/tools/registry/machinery/hire-contractor.ts:1000-1003`) |
| 3 | Real effect | Fully functional (booked) / Partially functional (immediate) | booked spraying locks capacity only and settles at Night only against a completed `spray_field` order carrying the booking id (`src/farmbench/engine/coop-system.ts:767-778,1184-1197`); the immediate pass builds `WO-CONTRACTOR-SPRAY` (1015) and runs the shared settlement (`src/farmbench/engine/crop-operations.ts:1277-1318`). Correction: the booked pass is the agent's own `spray_field` order (it binds a farm machine/operator), not `WO-CONTRACTOR-SPRAY` |
| 4 | Capacity windows | Fully functional | peak 16, 3-week spread, 40 crew-day pool, `CONTRACTOR_UNAVAILABLE` with next available week (may be null) |
| 5 | Booking/lead time | Fully functional | 8-week scan/horizon (`src/farmbench/engine/contractor-capacity.ts:415`, `src/farmbench/tools/registry/machinery/hire-contractor.ts:493-528`) - the "9-week scan" was stale; integer acres validated then whole-field acres settled (`hire-contractor.ts:339-362`), `crewDays = max(1, ceil(acres/10))`, physical cap (`contractor-capacity.ts:385-395`) |
| 6 | Pricing/reputation | Fully functional | 900 x (1 + 1.5 share^2), 2.5x cap (`src/farmbench/engine/commercial-helpers.ts:16-29`); correction: standing scales the remaining share (`src/farmbench/engine/contractor-capacity.ts:499-514`) and the rate is priced from that adjusted share (`contractor-capacity.ts:381-400`), so standing shifts price as well as capacity (NEW-03) |
| 7 | Quality gates | Partially functional | booked path keeps label/PHI/REI/buffer gates at `spray_field` creation (`src/farmbench/tools/registry-work-orders.ts:2036-2084`); the immediate contractor pass calls `applySprayWorkOrder` directly and bypasses them (NEW-02) |
| 8 | Cancellation/failure | Fully functional | 25% penalty, -3 standing, no mint |
| 9 | Settlement/NAV | Fully functional | one `contractor_expense`/`cash` posting at the locked rate x acres |
| 10 | Profit/invariants | Not established | needs a seeded run |

## Findings

No material finding. Note CT-N1: `bookContractor` returns `{ok:false, code:'CONTRACTOR_UNAVAILABLE'}`; the prompt describes a `RangeError` - the tool-boundary behaviour was not verified.

Enhancement pass - CT-N1 re-verified (source-verified): `bookContractor` returns `{ok:false, code:'CONTRACTOR_UNAVAILABLE', nextAvailableWeek, remainingCapacityPct}` (`src/farmbench/engine/contractor-capacity.ts:425-430`). `contractorRate` still throws `RangeError('CONTRACTOR_UNAVAILABLE')` at 0% (`src/farmbench/engine/commercial-helpers.ts:20-22`), but every call site guards it (`contractor-capacity.ts:338-341`, `hire-contractor.ts:152-160`), so the tool boundary returns a result object, not a throw.

Enhancement pass - new findings (full evidence, fixes and regression scenarios in [verification.md](verification.md)):

- **NEW-01 (High, source-verified)** - immediate contractor spraying applies a full-rate spray even when the product is absent or short in inventory: `hire-contractor.ts:981-1043` never checks stock, and `applySprayWorkOrderCore` silently consumes whatever lots exist (`src/farmbench/engine/crop-operations.ts:847-879`) while applying full-rate field effects (`:920-1153`).
- **NEW-02 (High, source-verified)** - the immediate contractor pass bypasses the hard label/PHI/REI/buffer gates, drift decision, economic-threshold/resistance and duplicate-pass checks enforced by `spray_field` (`src/farmbench/tools/registry/field-work.ts:364-445`, `registry-work-orders.ts:2036-2084`).
- **NEW-03 (Low, source-verified)** - contractor standing shifts the quoted rate as well as capacity (`contractor-capacity.ts:381-400`), contradicting the published capacity-only model (`lat.md/machinery-labor.md:81`). Shared with custom-tillage and custom-trucking; fix once in the shared helper.

Method: [verification.md](verification.md).
