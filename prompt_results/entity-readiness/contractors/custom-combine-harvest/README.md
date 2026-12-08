# Custom combine harvest (`combine_harvest`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/contractors-01-custom-combine-harvest.md`
Evidence base: **source-only**; no runtime probe (not authorised). Ruleset `realism_v1`, 365-day horizon, no seed simulated. Runtime not re-probed in the enhancement pass; the fixed setup for any future probe is seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days.

## Overall verdict

Original verdict -> enhanced verdict:
**Fully functional technically; economic result not established** -> **Partially functional technically (the booked-harvest settlement path loses combine and grain-handling parity); economic result not established.**

**Enhancement pass:** 0 confirmed / 2 corrected / 0 invalidated / 2 new findings. Material claim corrections: the booking scan is an **8-week** horizon (`currentWeek + 7`), not 9 weeks; and `publishedCustomJobOffers` is the off-farm custom-work subsystem, not contractor-market discovery.

The service is one of nine in `CONTRACTOR_SERVICE_IDS` (`src/farmbench/engine/contractor-capacity.ts:32-42`), with the prompt's exact published numbers:
- base rate `BASE_RATE_CENTS.combine_harvest = 3500`, peak week `PEAK_WEEK.combine_harvest = 30`, `SEASON_SPREAD_WEEKS = 3`, base pool `BASE_POOL_CREW_DAYS.combine_harvest = 24`, `CONTRACTOR_CANCELLATION_PCT = 0.25` (`contractor-capacity.ts:60-102`) - all confirmed.
- `contractorPoolCrewDays` (seeded weekly pool with 0.85-1.15 variation), `contractorBookedShare`, `contractorRemainingCapacityPct`, `contractorQuotedRateCents` (rate curve, 2.5x ceiling), `nextWeekWithCapacity`/`nextWeekWithCapacityFor` (**8-week scan** - corrected from 9; `bookContractor` scans 8 quotes and `hire_contractor` rejects `startWeek > currentWeek + 7`), `contractorWeekQuote`, `bookContractor`, `contractorAdjustedRemainingPct` (reputation 0.8 + score/250 applied to capacity), `cancellationPenaltyCents`.
- The hire is not a ledger line: `src/farmbench/tools/registry/machinery/hire-contractor.ts` refuses a non-mature stand with `CROP_NOT_MATURE` and an `advance_one_day` enabling tool (lines 830-844), header-accounts the contractor combine (a named header must cover the crop, else a published scoped header is chosen; lines 860-947), builds the synthetic `WO-CONTRACTOR-HARVEST` (line 949) and calls `applyCropWorkOrderCompletion` (line 970), then posts one `contractor_expense`/`cash` (or `structures` for tile) entry (lines 1085-1097).
- Crew-days substitute for owned kit: the contractor order uses `machineId: 'CONTRACTOR'` and does not wear or fuel an owned machine (`hire-contractor.ts:1098-1100`, response `fuelCents: 0`, `wearHours: 0`).
- Reputation is imported from `src/farmbench/engine/reputation.ts` and applied on honour/cancel paths (`hire-contractor.ts:1136-1150`; `coop-system.ts:1248-1275`, `578-636`).

## Stage matrix

| # | Stage | Verdict | Evidence |
|---|---|---|---|
| 1 | Service discovery | Fully functional | `CONTRACTOR_SERVICE_IDS`, `CONTRACTOR_SERVICE_LABELS` (`contractor-capacity.ts:32-57`), `get_contractor_market`/`get_machinery_status` 8-week market (`machinery.ts:1924-1948`, `638-664`), `hire_contractor` |
| 2 | Real effect vs record | Fully functional | mature gate -> `applyCropWorkOrderCompletion`; locked cost; grain/stand outcome (`hire-contractor.ts:830-980`) |
| 3 | Seasonal capacity windows | Fully functional | peak week 30, 3-week spread, 24 crew-day pool, `CONTRACTOR_UNAVAILABLE` with next week (`contractor-capacity.ts:150-175`, `396-431`) |
| 4 | Booking/lead time | Fully functional | **8-week scan** (corrected from 9), integer acres, `crewDays = max(1, ceil(acres/10))`, capacity capped by physical free crew-days (`contractor-capacity.ts:385-395`; `hire-contractor.ts:486-528`, `699-700`) |
| 5 | Pricing/reputation | Fully functional | 3500 x (1 + 1.5 share^2), 2.5x ceiling; standing adjusts capacity, never price (`commercial-helpers.ts:16-29`; `contractor-capacity.ts:499-514`) |
| 6 | Quality/enabling gates | Fully functional -> **Partially functional** | header compatibility, maturity gate and enabling tool are live, but the Night-settled booked harvest omits the combine flag and grain-handling catalog, so moisture/loss/dockage parity is missing (NEW-01) |
| 7 | Cancellation/failure | Fully functional | 25% penalty, -3 standing, no grain/cash/crew-day mint (`machinery.ts:1952-2003`; `coop-system.ts:578-636`) |
| 8 | Field/crew interaction | Fully functional | booking consumes a real field in M/A/E; harvest changes that field only; contractor crew does not double-count owned labour |
| 9 | Settlement/NAV | Fully functional | single ledger posting at locked `rate x acres`; crop and expense reach NAV (`hire-contractor.ts:1085-1097`; `coop-system.ts:1235-1247`) |
| 10 | Standing consequences | Fully functional | +2 honour / -3 cancel from persisted score, surfaced in observation (`observe-views.ts:3711-3712`, `3974-3975`) |
| 11 | Profit/invariants | Not established | 3500-8750c/acre vs saved harvest loss needs a seeded run |

## Findings

No material finding -> one Medium and one Medium new finding below; the two original Low notes are disposed as follows.

- **CT-N1 (Low) - Corrected.** Original: "the prompt describes `RangeError CONTRACTOR_UNAVAILABLE`; the pure `bookContractor` returns `{ok:false, code:'CONTRACTOR_UNAVAILABLE', nextAvailableWeek, remainingCapacityPct}`. Whether the tool layer throws is unverified."
  Re-verified (source-verified): `bookContractor` never throws for exhaustion - it returns the failure envelope (`contractor-capacity.ts:396-430`), and `hire_contractor` converts that to a `CONTRACTOR_UNAVAILABLE` result with a refusal notice and `nextAvailableWeek` (`hire-contractor.ts:548-568`, `711-731`). The `RangeError('CONTRACTOR_UNAVAILABLE')` exists only in `contractorRate` when remaining capacity is 0 (`commercial-helpers.ts:20-22`); the tool avoids that call (`contractorWeekQuote` publishes 0 at 0%, `contractor-capacity.ts:338-341`; `tilingRatePerAcre` floors quoted capacity at 1, `hire-contractor.ts:146-161`). No tool-layer throw.
- **CT-N2 (Low) - Corrected.** Original: "the completed contractor order id is `${allocateWorkOrderId(...)}-C` in the settlement block while `WO-CONTRACTOR-HARVEST` is used at line 949; both may exist (harvest vs generic service), but the ids should be reconciled/documented."
  Re-verified (source-verified): the two ids belong to different objects, so there is nothing to reconcile. `WO-CONTRACTOR-HARVEST` is an ephemeral order built only as input to `applyCropWorkOrderCompletion` and never persisted (`hire-contractor.ts:948-970`); the persisted order is `${allocateWorkOrderId(...)}-C` (`hire-contractor.ts:1101-1105`, appended at `1145`). The note is downgraded to a documentation nicety: a comment at each site naming the other would remove the ambiguity. Kept Low.

## New findings (enhancement pass)

### NEW-01 (Medium) - Booked contractor harvest settles without combine or grain-handling context

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/coop-system.ts#contractorBookingFieldEffect` (831-845); `src/farmbench/engine/labor-system.ts#contractorBookingEffectInput` (409-429, 516-521); `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` (510-514, 527-534, 576-602, 800-816, 1332); `src/farmbench/engine/crop-completion.ts#estimateHarvestMoisture` (639-643).
- **Why:** The immediate `hire_contractor` path passes `grainHandling` and builds a `harvest_crop` effect with `contractorCombine: true`, a header and the combine settings (`hire-contractor.ts:856-977`). The Night-settled booked path builds only `{ kind: 'harvest_crop', cropId }` and calls `applyCropWorkOrderCompletion(state, order, input.crops, clock, undefined, seed)` (`coop-system.ts:831-845`). With no handling profile, `estimateHarvestMoisture` returns `null` (`crop-completion.ts:639-643`), so moisture-coupled harvest loss and shatter are zeroed (`crop-completion-harvest.ts:576-602`). With no `contractorCombine` flag and no owned machine `CONTRACTOR`, `isCombine` is false, so rotor loss, cracked grain and dockage are zero (`crop-completion-harvest.ts:800-845`). The lot is stored with `moisturePct: null` (`crop-completion-harvest.ts:1332`), so the wet clock and drying dock never engage. The booked path is therefore systematically cleaner than an immediate hire or an owned combine for the same field and day.
- **Fix:** Thread `grainHandling` through `ContractorBookingEffectInput`/`contractorBookingEffectInput` and set `contractorCombine: true` (plus the booked header/settings, at minimum the published scoped header) on the Night harvest order before `applyCropWorkOrderCompletion`; reuse the effect-data construction from `hire-contractor.ts:937-947`.
- **Positive regression:** Book `combine_harvest` on a mature corn field, advance to the booked window and let Night settle: the resulting lot's moisture, harvest loss, shatter, rotor loss and dockage equal the immediate-hire path for the same field and day.
- **Negative regression:** Owned-combine harvest and cover-crop termination are unchanged; an immature stand still defers without charge.

### NEW-02 (Medium) - Published contractor availability ignores the physical pool cap for trusted standing

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/contractor-capacity.ts#nextWeekWithCapacityFor` (238-263), `#bookContractor` (385-395), `#reputationAdjustedContractorCapacityPct` (499-514); `src/farmbench/tools/registry/machinery.ts#contractorMarketView` (470-501).
- **Why:** `bookContractor` caps available crew-days at the physically free pool (`physicalFreePct`, `contractor-capacity.ts:385-395`), but the market readout's `availableCrewDays`/`nextAvailableWeek` and the `nextAvailableWeek` hint in a rejection use `contractorAdjustedRemainingPct` alone (`machinery.ts:479-501`; `contractor-capacity.ts:238-263`, `415-429`). For `contractorScore > 50` the reputation factor is greater than 1 (`0.8 + score/250`), so adjusted remaining exceeds physical remaining. Source arithmetic: pool 24, NPC booked 19 leaves 5 physical crew-days; at score 100 the adjusted figure is 25% and the readout offers 6 crew-days, but a 6-crew-day request fails because `bookContractor` caps at 5. This contradicts the published contract that `nextAvailableWeek` is "a week a retry can actually book" (`lat.md/machinery-labor.md:81`).
- **Fix:** Apply the same `min(adjusted, physical)` cap inside `nextWeekWithCapacityFor` (or pass it the physical remaining percentage), and derive `availableCrewDays`/`nextAvailableWeek` in `contractorMarketView` from the capped value.
- **Positive regression:** At score 0, 50 or 100, `get_contractor_market`'s `availableCrewDays` and `nextAvailableWeek` always agree with what `hire_contractor` can book for the same crew-day request.
- **Negative regression:** At score 50 the published numbers are unchanged; the NPC booked-share and rate curve are unchanged.

Shared note: NEW-02 lives in the shared capacity model and applies equally to `drill`, `plant` and `hauling`; it is recorded once here rather than duplicated in each entity report.

Method: [verification.md](verification.md).

## Enhancement pass summary

| ID | Disposition | Summary |
|---|---|---|
| CT-N1 | Corrected | Question resolved: no tool-layer throw; `RangeError` only in `contractorRate` at 0% remaining, guarded by the tool. |
| CT-N2 | Corrected | Two ids serve distinct objects (ephemeral synthetic order vs persisted allocated order); documentation nicety only. |
| Claim: 9-week scan | Corrected | Actual horizon is 8 weeks (`currentWeek + 7`): `contractor-capacity.ts:415-417`, `hire-contractor.ts:493`, `nextAvailableWeekForService` `171`. |
| Claim: `publishedCustomJobOffers` discovery | Corrected | That helper belongs to off-farm custom-work offers (`custom-job-market.ts:222`), not contractor-market discovery; the market tools are `get_contractor_market`/`get_machinery_status`. |
| NEW-01 | New | Booked harvest settlement omits combine and grain-handling context (Medium). |
| NEW-02 | New | Availability hints exceed bookable capacity at trusted standing (Medium, shared model). |
| Verdict | Changed | Fully functional technically -> Partially functional technically; economic result still not established. |
