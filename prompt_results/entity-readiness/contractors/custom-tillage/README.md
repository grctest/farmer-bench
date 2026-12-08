# Custom tillage (`till`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/contractors-07-custom-tillage.md`
Evidence base: **source-only**; no runtime probe. Ruleset `realism_v1`, 365-day horizon.

## Overall verdict

**Fully functional technically; economic result not established.** (Enhancement pass: verdict unchanged - 9 confirmed, 1 corrected, 0 invalidated, 2 new.)

Published terms match source: `BASE_RATE_CENTS.till = 2500`, `PEAK_WEEK.till = 5`, `BASE_POOL_CREW_DAYS.till = 30`, 2.5x ceiling (6,250c/acre), 25% cancellation (`src/farmbench/engine/contractor-capacity.ts`).

## Stage matrix

| # | Stage | Verdict | Evidence |
|---|---|---|---|
| 1 | Service discovery | Fully functional | service id + "Custom tillage" |
| 2 | Real field operation | Fully functional | `WO-CONTRACTOR-TILL` (line 1062) -> `applyFieldOperationCompletion` (1082) |
| 3 | No-till refusal | Fully functional | `tillageSystemForbids(field,'till')` rejects (line 298) rather than accepting a paid booking |
| 4 | Trafficability gate | Fully functional | `isTrafficable(field.soil)` rejects wet fields (line 310) |
| 5 | Capacity windows | Fully functional | peak week 5 (spring), 3-week spread, 30 crew-days |
| 6 | Booking/lead time | Fully functional | 8-week scan/horizon (`src/farmbench/engine/contractor-capacity.ts:415`, `src/farmbench/tools/registry/machinery/hire-contractor.ts:493-528`) - the "9-week scan" was stale; integer acres validated then whole-field acres settled (`hire-contractor.ts:339-362`) |
| 7 | Pricing/reputation | Fully functional | 2,500 x share curve, 6,250 cap (`src/farmbench/engine/commercial-helpers.ts:16-29`); standing also shifts the quoted rate via the adjusted remaining share (NEW-02) |
| 8 | Cancellation/failure | Fully functional | 25% penalty, -3 standing |
| 9 | Profit/invariants | Not established | needs a run |

## Findings

No material finding. The no-till and trafficability refusals are the important guard paths and both are live at source.

Enhancement pass - new findings (full evidence, fixes and regression scenarios in [verification.md](verification.md)):

- **NEW-01 (Low, source-verified)** - published documentation drift: `lat.md/machinery-labor.md:79` still says peak week `6` for till/plant/drill, while `src/farmbench/engine/contractor-capacity.ts:80` owns `PEAK_WEEK.till = 5` (plant/drill are 6). The report's week-5 claim is correct against source; the agent-facing doc is stale.
- **NEW-02 (Low, source-verified)** - contractor standing shifts the quoted rate as well as capacity: the rate is priced from the reputation-adjusted remaining share (`contractor-capacity.ts:381-400`), contradicting the published capacity-only model (`lat.md/machinery-labor.md:81`). Shared with custom-spraying and custom-trucking; fix once in the shared helper.

Method: [verification.md](verification.md).
