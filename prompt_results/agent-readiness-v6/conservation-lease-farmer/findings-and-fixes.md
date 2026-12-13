# Findings and fixes - conservation-lease farmer

All findings **source-verified**; no runtime probe. Re-audit guard items first.

## Re-audit guard

| ID | Prior severity | Current status |
| --- | --- | --- |
| F1 | High | **Confirmed in code, severity re-derived to Low.** `landEnterpriseNavBucket(...).valueCents` is `breakdown.landEnterpriseReceivable` and is excluded from `assembleNav.total` (`scoring.ts:856,979,1029`; producer note "memo line, excluded from the total"). The annual payment is already credited to cash at enrollment (`postLedgerEntry`, once-key `land-payment:<id>`), so including the bucket would double count. Defect remaining: `lat.md/scoring.md` claims it is "folded into NAV at par". Fix: correct the doc, or (if a receivable is intended) stop paying cash at enrollment and settle at `paymentDueDay`. |
| F2 | High | **Open in effect** - see CL-2. The `enterpriseUse` flag is only stamped on full commitment; partial acres are not gated at planting. |
| F3/F4 | Medium | **Not reproduced as defects.** Ids use a persisted high-water counter; the clawback books the full amount with the AP remainder included in NAV obligations. |

## New findings

### CL-1 - Critical - enroll -> terminate -> re-enroll mints cash every cycle

`enrollLandEnterprise` pays `round(acres*rate*remainingDays/365)` immediately and has no same-year guard after a terminated enrollment (`land-enterprises.ts`, duplicate guard at lines ~190-198 checks only *active* entries). `terminateLandEnterprise` claws back only `EARLY_EXIT_CLAWBACK_SHARE` (0.2). So on day 1 with an easement of P cents: enroll (+P cash), terminate (-0.2P), enroll again (+P), ... Each cycle nets +0.8P, bounded only by the round budget (up to 12 calls/round, M/A/E phases). This is a money mint through registered public tools.

- Exact fix: `land-enterprises.ts#enrollLandEnterprise` - refuse a field-year that already received a payment (persist a `land_paid:<fieldId>:<year>` marker or keep terminated enrollments for the year and guard `entry.enrolledYearIndex === clock.yearIndex` regardless of expiry), and/or make the early-exit clawback recover the whole payment within the year.
- Positive regression: enroll, terminate, then re-enroll in the same year returns `PRECONDITION_FAILED`; cash after one cycle is `+P - 0.2P`.
- Negative regression: re-enrollment in the next year succeeds after the sweep and pays the new year's prorated amount.

### CL-2 - High - enrolled acres remain croppable

`enrollLandEnterprise` refuses only when a `restrictsCropping` field already has `enterpriseUse`; it never checks for a live crop stand and stamps `enterpriseUse` only when all acres are enrolled. `createPlantingWorkOrder` (`registry-work-order-planting.ts:624`) refuses only on `enterpriseUse`. `rejectOversizedCroppingOrder`/`zonesWithinCroppingAcres` (`zone-fanout.ts`) have no live callers. `agronomy.ts` merely scales GDD by the croppable fraction and skips development for the fully committed case; harvest is not gated at all. Therefore an agent can enroll part of a field (or enroll a field that is already planted) and still crop/harvest the enrolled acres while collecting rent.

- Exact fix: in `enrollLandEnterprise`, refuse when the field has a non-terminal `CropStand` (name `harvest_field`/`terminate` as enabling tools), and wire `rejectOversizedCroppingOrder` into `createPlantingWorkOrder`/harvest acre checks (or stamp a per-acres restriction the zone fanout already honours).
- Positive regression: enroll on a planted field -> `PRECONDITION_FAILED`; after harvest it succeeds. A 10-acre field with 5 acres enrolled refuses a 10-acre plant order with `ACRES_EXCEED_CROPPABLE`.
- Negative regression: a fallow field enrolls normally, and a fully enrolled field still refuses planting with `enablingTool: terminate_land_enterprise`.

### CL-3 - Low - expired easement keeps the field blocked until the next Night sweep

`sweepExpiredLandEnterprises` runs only inside `advanceLandEnterpriseNight` (Night) and enrollment. Right after the year rollover, a morning planting attempt on an expired easement sees a stale `enterpriseUse` and is refused.

- Fix: sweep in `createRun`/opening or at the first phase of a new year (e.g., from the clock system), or let `createPlantingWorkOrder` treat `enterpriseUse` with no active enrollment as stale.
- Positive regression: plant on day 1 of the year after an easement expires -> succeeds.
- Negative regression: an active easement still refuses.

### CL-4 - Low - duty-acknowledgement notice uses a dynamic code

`honourLandEnterpriseDuty` emits code `` `${dutyCode} Honoured` `` (e.g. `Easement Stewardship Honoured`), not a registered stable code (`tool-codes.ts`). Notice consumers and dedupe cannot key on it.

- Fix: use a registered code such as `LAND_ENTERPRISE_DUTY_HONOURED` with the duty code in the message.
- Positive regression: the notice code is a member of `TOOL_RESULT_CODES`.
- Negative regression: two duties still produce distinct ids via `uniqueNoticeId`.

### CL-5 - Low - no opportunity-cost readout

No engine helper joins the annual band with foregone crop contribution; `landEnterpriseOpportunityRelevance` only scores lever relevance. The agent must assemble the comparison itself.

- Fix: add a read-only `opportunityCost` line to `landEnterpriseStatusView` using `grossRevenueCentsPerAcre` for the field's last crop and the published band, clearly labelled advisory.
- Positive regression: status returns `paymentCents`, `cropMarginEstimateCents` and a delta for each enrollment.
- Negative regression: the field never enrols on caller-supplied margin numbers.

## Severity summary

| Severity | Count | Ids |
| --- | --- | --- |
| Critical | 1 | CL-1 |
| High | 1 | CL-2 |
| Medium | 0 | - |
| Low | 4 | F1 (doc drift), CL-3, CL-4, CL-5 |
