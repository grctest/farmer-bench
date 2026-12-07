# Custom combine harvest (`combine_harvest`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/contractors-01-custom-combine-harvest.md`
Evidence base: **source-only**; no runtime probe (not authorised). Ruleset `realism_v1`, 365-day horizon, no seed simulated.

## Overall verdict

**Fully functional technically; economic result not established.**

The service is one of nine in `CONTRACTOR_SERVICE_IDS` (`src/farmbench/engine/contractor-capacity.ts`), with the prompt's exact published numbers:
- base rate `BASE_RATE_CENTS.combine_harvest = 3500`, peak week `PEAK_WEEK.combine_harvest = 30`, `SEASON_SPREAD_WEEKS = 3`, base pool `BASE_POOL_CREW_DAYS.combine_harvest = 24`, `CONTRACTOR_CANCELLATION_PCT = 0.25`.
- `contractorPoolCrewDays` (seeded weekly pool with variation), `contractorBookedShare`, `contractorRemainingCapacityPct`, `contractorQuotedRateCents` (rate curve, 2.5x ceiling), `nextWeekWithCapacity`/`nextWeekWithCapacityFor` (9-week scan), `contractorWeekQuote`, `bookContractor`, `contractorAdjustedRemainingPct` (reputation 0.8 + score/250 applied to capacity), `cancellationPenaltyCents`.
- The hire is not a ledger line: `src/farmbench/tools/registry/machinery/hire-contractor.ts` refuses a non-mature stand with `CROP_NOT_MATURE` and an `advance_one_day` enabling tool (line ~832), header-accounts the contractor combine (a named header must cover the crop, else a published scoped header is chosen), builds the synthetic `WO-CONTRACTOR-HARVEST` (line 949) and calls `applyCropWorkOrderCompletion` (line 970), then posts one `contractor_expense`/`cash` (or `structures` for tile) entry (line ~1085).
- Crew-days substitute for owned kit: the contractor order uses `machineId: 'CONTRACTOR'` and does not wear or fuel an owned machine.
- Reputation is imported from `src/farmbench/engine/reputation.ts` and applied on honour/cancel paths.

## Stage matrix

| # | Stage | Verdict | Evidence |
|---|---|---|---|
| 1 | Service discovery | Fully functional | `CONTRACTOR_SERVICE_IDS`, `CONTRACTOR_SERVICE_LABELS`, `publishedCustomJobOffers`/hire tool |
| 2 | Real effect vs record | Fully functional | mature gate -> `applyCropWorkOrderCompletion`; locked cost; grain/stand outcome |
| 3 | Seasonal capacity windows | Fully functional | peak week 30, 3-week spread, 24 crew-day pool, `CONTRACTOR_UNAVAILABLE` with next week |
| 4 | Booking/lead time | Fully functional | 9-week scan, integer acres, `crewDays = max(1, ceil(acres/10))`, capacity capped by physical free crew-days |
| 5 | Pricing/reputation | Fully functional | 3500 x (1 + 1.5 share^2), 2.5x ceiling; standing adjusts capacity, never price |
| 6 | Quality/enabling gates | Fully functional | header compatibility, moisture/grade checks inside completion, enabling tool on refusal |
| 7 | Cancellation/failure | Fully functional | 25% penalty, -3 standing, no grain/cash/crew-day mint |
| 8 | Field/crew interaction | Fully functional | booking consumes a real field in M/A/E; harvest changes that field only; contractor crew does not double-count owned labour |
| 9 | Settlement/NAV | Fully functional | single ledger posting at locked `rate x acres`; crop and expense reach NAV |
| 10 | Standing consequences | Fully functional | +2 honour / -3 cancel from persisted score, surfaced in observation |
| 11 | Profit/invariants | Not established | 3500-8750c/acre vs saved harvest loss needs a seeded run |

## Findings

No material finding. Low notes:
- CT-N1: the prompt describes `RangeError CONTRACTOR_UNAVAILABLE`; the pure `bookContractor` returns `{ok:false, code:'CONTRACTOR_UNAVAILABLE', nextAvailableWeek, remainingCapacityPct}`. Whether the tool layer throws is unverified.
- CT-N2: the completed contractor order id is `${allocateWorkOrderId(...)}-C` in the settlement block while `WO-CONTRACTOR-HARVEST` is used at line 949; both may exist (harvest vs generic service), but the ids should be reconciled/documented.

Method: [verification.md](verification.md).
