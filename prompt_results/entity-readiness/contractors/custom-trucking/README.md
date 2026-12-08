# Custom trucking (`trucking`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/contractors-06-custom-trucking.md`
Evidence base: **source-only**; no runtime probe. Ruleset `realism_v1`, 365-day horizon.

## Overall verdict

**Fully functional technically (honestly recorded-only); economic result not established.** (Enhancement pass: verdict unchanged - 7 confirmed, 3 corrected, 0 invalidated, 2 new.)

Published terms match source: `BASE_RATE_CENTS.trucking = 900`, `PEAK_WEEK.trucking = 31`, `BASE_POOL_CREW_DAYS.trucking = 50`, 2.5x ceiling (2,250c/acre), 25% cancellation (`src/farmbench/engine/contractor-capacity.ts`).

## Stage matrix

| # | Stage | Verdict | Evidence |
|---|---|---|---|
| 1 | Service discovery | Fully functional | service id + "Custom trucking" |
| 2 | Recorded-only honesty | Fully functional | recorded-only set; effect `recorded_only`; enabling tool points to the real delivery path (`hire-contractor.ts:618,641,684`) |
| 3 | No field effect | Fully functional | moves no grain; `haul_load`/`schedule_delivery` do the delivery. Caveat: the immediate response echoes `hauledLotId`/`hauledBushels`/`dest` although inventory is unchanged (`hire-contractor.ts:1166-1174`) - see NEW-01 |
| 4 | Capacity windows | Fully functional | peak 31, 3-week spread, 50 crew-days |
| 5 | Booking/lead time | Fully functional | 8-week scan/horizon (`src/farmbench/engine/contractor-capacity.ts:415`, `src/farmbench/tools/registry/machinery/hire-contractor.ts:493-528`) - the "9-week scan" was stale; integer acres validated then whole-field acres settled (`hire-contractor.ts:339-362`); `distanceKmBasis` + `distanceChargeCount: 1` echoed for an immediate haul (`:1166-1174`) |
| 6 | Pricing/reputation | Fully functional | rate curve, 2.5x cap (`src/farmbench/engine/commercial-helpers.ts:16-29`); correction: standing also shifts the quoted rate via the adjusted remaining share (NEW-02) |
| 7 | CDL/axle rules | Fully functional | remain with the operator and the real delivery path: `haul_load` gates on payload, GVW and spring-frost axle limits via `haulLoadGate` (`src/farmbench/engine/crop-haul.ts:360-405`, `src/farmbench/tools/registry/logistics.ts:717,1092`) |
| 8 | Cancellation/failure | Fully functional | 25% penalty, -3 standing |
| 9 | Profit/invariants | Not established | paying for crew-days that move nothing is economically questionable |

## Findings

No material finding; the limitation is explicit at the tool boundary.

Enhancement pass - new findings (full evidence, fixes and regression scenarios in [verification.md](verification.md)):

- **NEW-01 (Low, source-verified)** - the immediate trucking hire validates a real grain lot and bushels and echoes them as `hauledLotId`/`hauledBushels`/`dest`, but no inventory moves (`hire-contractor.ts:785-829,1166-1174`; `next` stays `state` for trucking). The names assert a haul that did not happen; `recordedOnly: true` and `nextEnablingTool: 'haul_load'` are the only honest signals.
- **NEW-02 (Low, source-verified)** - contractor standing shifts the quoted rate as well as capacity (`contractor-capacity.ts:381-400`), contradicting the published capacity-only model (`lat.md/machinery-labor.md:81`). Shared with custom-spraying and custom-tillage.

Method: [verification.md](verification.md).
