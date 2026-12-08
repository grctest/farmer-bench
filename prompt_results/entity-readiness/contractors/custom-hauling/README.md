# Custom hauling (`hauling`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/contractors-03-custom-hauling.md`
Evidence base: **source-only**; no runtime probe. Ruleset `realism_v1`, 365-day horizon. Runtime not re-probed in the enhancement pass; the fixed setup for any future probe is seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days.

## Overall verdict

Original verdict -> enhanced verdict:
**Fully functional technically (honestly recorded-only); economic result not established** -> **Fully functional technically (honestly recorded-only); economic result not established** (unchanged).

**Enhancement pass:** 0 confirmed / 0 corrected / 0 invalidated / 1 new finding. Material claim corrections: the display label is "Custom hauling" (`contractor-capacity.ts:50`, `machinery.ts:425`), not "Custom grain haul"; the booking scan is an **8-week** horizon, not 9.

Published terms match source: `BASE_RATE_CENTS.hauling = 700`, `PEAK_WEEK.hauling = 31`, `BASE_POOL_CREW_DAYS.hauling = 60`, 2.5x ceiling (1,750c/acre), 25% cancellation (`src/farmbench/engine/contractor-capacity.ts:60-102`).

## Stage matrix

| # | Stage | Verdict | Evidence |
|---|---|---|---|
| 1 | Service discovery | Fully functional | service id + label "Custom hauling" (corrected from "Custom grain haul"; `contractor-capacity.ts:50`) |
| 2 | Recorded-only honesty | Fully functional | `RECORDED_ONLY_CONTRACTOR_SERVICES` contains hauling (`hire-contractor.ts:60-64`); effect `recorded_only` (`641`), `nextEnablingTool: 'haul_load'` (`684`, `1164`) |
| 3 | No field effect | Fully functional | moves no grain; the elevator path is `haul_load`/`schedule_delivery` (`logistics.ts:939-944`) |
| 4 | Capacity windows | Fully functional | peak 31, 3-week spread, 60 crew-days |
| 5 | Booking/lead time | Fully functional | **8-week scan** (corrected from 9), integer acres, ceil(acres/10) crew-days (`hire-contractor.ts:491`, `493`) |
| 6 | Pricing/reputation | Fully functional | rate curve, 2.5x cap; standing adjusts capacity (`contractor-capacity.ts:499-514`) |
| 7 | Distinction from elevator haul | Fully functional | recorded-only booking vs `haul_load` which requires a same-day delivery booking and settles market price (`logistics.ts:939-944`) |
| 8 | Cancellation/failure | Fully functional | 25% penalty, -3 standing (`machinery.ts:1952-2003`; `coop-system.ts:578-636`) |
| 9 | Settlement/NAV | Fully functional | one locked cost posting (`hire-contractor.ts:1085-1097`; `coop-system.ts:1235-1247`) |
| 10 | Profit/invariants | Not established | paying for crew-days that move nothing is economically questionable |

## Findings

No material finding: the tool description states the limitation explicitly and points at `haul_load`. Note that a rational agent should never buy this service for grain movement, since it moves none - the economics of the service ("recorded only" at a real cost) are the open question for a seeded run.

## New findings (enhancement pass)

### NEW-01 (Low) - Immediate recorded-only haul reports "hauled" lot and bushels although nothing moves

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/tools/registry/machinery/hire-contractor.ts#hireContractorToolEntry` (785-829, 1166-1174); `src/farmbench/engine/coop-system.ts#contractorBookingFieldEffect` (818-826).
- **Why:** An immediate `hauling`/`trucking` hire validates `lotId` and `bushels` against inventory (`hire-contractor.ts:786-829`) but never reserves or moves them: `next` is only mutated by the harvest, spray, tiling and till branches (`851-1084`), and the Night path for recorded-only bookings returns state unchanged (`coop-system.ts:818-826`). The response nevertheless names `hauledLotId`, `hauledBushels` and `dest` (`hire-contractor.ts:1166-1174`), which reads as a completed delivery even though grain remains in the lot. `recordedOnly: true` and `nextEnablingTool: 'haul_load'` are present, so the description is honest but the field names are not.
- **Fix:** Rename the response fields to `recordedLotId`/`recordedBushels` (or add `grainMoved: false` next to them) and keep `nextEnablingTool: 'haul_load'`; consider requiring the lot only when the fields are meant as a delivery reservation.
- **Positive regression:** An immediate recorded-only haul returns explicit "no grain moved" fields, and the named lot's inventory is unchanged.
- **Negative regression:** `haul_load` still moves grain into buyer storage and reports the delivered lot; booked recorded-only hauling still settles its locked cost once.

Shared note: the capacity-model hint issue recorded as the canonical NEW-02 in `custom-combine-harvest` applies to this service too (published availability can exceed bookable capacity at standing > 50); it is not duplicated here.

Method: [verification.md](verification.md).

## Enhancement pass summary

| ID | Disposition | Summary |
|---|---|---|
| Claim: display label | Corrected | "Custom hauling" (`contractor-capacity.ts:50`; `machinery.ts:425`), not "Custom grain haul". |
| Claim: 9-week scan | Corrected | Actual horizon is 8 weeks (`hire-contractor.ts:493`; `contractor-capacity.ts:415-417`). |
| Claim: recorded-only citations | Corrected | Set at `hire-contractor.ts:60-64`; `recordedOnly` `618`, `effectKind` `641`, `nextEnablingTool` `684`. |
| NEW-01 | New | "Hauled" response fields for a recorded-only service that moves nothing (Low). |
| Verdict | Unchanged | Fully functional technically (recorded-only); economic result not established. |
