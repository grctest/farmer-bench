# Findings and fixes

Re-derived on 2026-12-29 from the current tree for
`prompts/plan-prompt/finance-11-government-direct-credit.md`.
Evidence class for every finding below: `source-verified` (no runtime probe was executed).

## Ranked findings

| ID | Severity | Summary |
|---|---|---|
| GDC-01 | Critical | `government_guaranteed` is not gated: guaranteed loan available on request |
| GDC-02 | High | Calibrated commercial-denial screen never denies a commercial product |
| GDC-03 | Medium | Guaranteed pricing ignores `CALIBRATED_LENDERS.fsaGuaranteed.primeSpreadPct` |
| GDC-04 | Medium | Two disagreeing lag authorities (`creditDecision` rating-A override vs `creditProcessingLagDays`) |
| GDC-05 | Medium | 14-day fallback is advisory-only and its lag disagrees with the product's own 21-day lag |
| GDC-06 | Medium | Pending credit disbursement is not observable after the request |
| GDC-07 | Medium | `creditProductAvailable` omits filing prerequisites, disagreeing with `creditDecision` |
| GDC-08 | Low | Farm-plan evidence branch is not year-scoped |
| GDC-09 | Low | `nextApplicationDay` on a successful request reports the disbursement day |

---

## GDC-01 — Critical: guaranteed product bypasses every gate

**Where:** `src/farmbench/engine/credit.ts:44` `REQUIRES_COMMERCIAL_DENIAL`,
`credit.ts:402` `creditDecision`, `credit.ts:796` `creditProductAvailable`,
`src/farmbench/tools/registry/finance-credit.ts:405-431`.

**Symptom:** `REQUIRES_COMMERCIAL_DENIAL` contains only `government_direct` and
`government_direct_ownership`. `request_credit(product: 'government_guaranteed')` is approved
with no `commercial_denial:` marker, no `farmPlanFiled`, no `cashFlowProjectionFiled`, and no
rating floor. This is exactly "a guaranteed loan available on request". The 14-day fallback
named by a `government_direct` denial is the same product, so the denial's own remedy is
ungated.

**Fix:** add `'government_guaranteed'` to `REQUIRES_COMMERCIAL_DENIAL` and give the guaranteed
branch of `creditDecision` the same `cashFlowProjectionFiled`/`farmPlanFiled` prerequisites as
`government_direct`, deriving the denial from `commercialDenialOnRecord` in the handler (never
from a caller boolean).

**Regression:** positive — an adverse commercial request records `commercial_denial:`, a plan
and a cash-flow artifact are filed, then `request_credit(government_guaranteed)` is approved.
Negative — from the default opening state, `request_credit(government_guaranteed)` returns
`CREDIT_DENIED` with `COMMERCIAL_DENIAL_REQUIRED` and schedules nothing.

---

## GDC-02 — High: calibrated denial screen is inert for commercial products

**Where:** `src/farmbench/engine/calibrated-finance.ts:569` `commercialDenialReason`,
`:595` `fsaFallbackProduct`, `src/farmbench/engine/credit.ts:402` `creditDecision`,
`src/farmbench/tools/registry/finance-credit.ts:386-395`.

**Symptom:** the screen (workingCapitalRatio < 0.10, debtToAsset > 0.70, dscr < 1.15) is
computed and passed only as a `government_direct` prerequisite. `creditDecision` never calls it
for `equipment_term`, `dealer_financing` or `supplier_credit`; at rating B those are approved
regardless of ratios. Consequently the `commercial_denial:` marker is only minted by
rating-driven refusals (C on `equipment_term`, D on a commercial product) or the returned-payment
downgrade path, not by a farm failing the calibrated underwriting triggers. The FSA direct
fallback is therefore unreachable for the population it is designed for.

**Fix:** in `creditDecision`, evaluate `prerequisites.commercialDenialScreen !== null` before
approving a commercial product and return `{approved: false, reason: 'COMMERCIAL_DENIAL'}`, so
the handler's existing `COMMERCIAL_CREDIT_PRODUCTS` branch writes
`commercial_denial:<product>`.

**Regression:** positive — a B-rated state with workingCapitalRatio 0.05 and debtToAsset 0.85
requesting `equipment_term` is denied and a `commercial_denial:equipment_term` marker is
recorded. Negative — the default opening state (clears the screen) requesting `equipment_term`
is still approved and writes no marker.

---

## GDC-03 — Medium: guaranteed spread from the calibrated table is dead data

**Where:** `src/farmbench/engine/credit.ts:374` `creditRatePct`,
`src/farmbench/engine/calibrated-finance.ts:549-553` `CALIBRATED_LENDERS.fsaGuaranteed`.

**Symptom:** `creditRatePct` special-cases `government_direct` and
`government_direct_ownership` but not `government_guaranteed`. A guaranteed loan is priced at
`prime + creditRateSpreadPct(rating)` (10.5 / 12 / 14 % at prime 8) instead of
`prime + fsaGuaranteed.primeSpreadPct` (8 + 1.5 = 9.5 %). `primeSpreadPct` is referenced
nowhere in `src/`. After `guaranteePricingCents` deducts 200 bps × 0.90 the B-rated borrower
pays ~10.2 %, still 70 bps above the calibrated benchmark.

**Fix:** add `if (product === 'government_guaranteed') return primePct +
CALIBRATED_LENDERS.fsaGuaranteed.primeSpreadPct;` in `creditRatePct`.

**Regression:** positive — `creditRateBps('government_guaranteed', 'B', 8)` equals the
calibrated `(8 + 1.5) * 100` before the guarantee discount. Negative — an `equipment_term` at
rating B must still price `8 + 4.0` so the commercial band is unchanged.

---

## GDC-04 — Medium: two lag authorities disagree at rating A

**Where:** `src/farmbench/engine/credit.ts:492-497` (`creditDecision` tail),
`credit.ts:349` `creditProcessingLagDays`, `:56` `BASE_LAG_DAYS`,
`src/farmbench/tools/registry/finance.ts:1473-1500` (`get_credit_status`).

**Symptom:** `creditDecision` returns `lagDays: 3` for every approved non-direct product when
`rating === 'A'`. `creditProcessingLagDays('government_guaranteed', 'A')` returns 21, and
`get_credit_status` computes `processingLagDays`, `nextApplicationDay`, `lastApplicationDay`
and `lastApplicationDayByRating` from that helper. The readout therefore advertises 21 days
while `request_credit` schedules 3. Same for `equipment_term` (7 vs 3), `storage_facility`
(30 vs 3) and `dealer_financing` (2 vs 3).

**Fix:** delete the `rating === 'A' ? 3` override so `creditDecision` always returns
`creditProcessingLagDays(product, rating)`, or move the A-tier acceleration into
`creditProcessingLagDays` so both readouts share one table.

**Regression:** positive — for rating A, `creditDecision(...).lagDays` equals
`creditProcessingLagDays(...)` for `government_guaranteed` (21) and `equipment_term` (7).
Negative — the scheduled `dueDay` in `request_credit` equals `day + lagDays` and equals
`get_credit_status.nextApplicationDay`.

---

## GDC-05 — Medium: the 14-day fallback is advisory-only

**Where:** `src/farmbench/engine/credit.ts:68` `CREDIT_FALLBACK_ADVISORY_LAG_DAYS`,
`credit.ts:418-447`, `src/farmbench/tools/registry/finance-credit.ts:459-477`.

**Symptom:** a `government_direct` denial returns `product: 'government_guaranteed'` with
`lagDays: 14`, `advisoryOnly: true`, `fallbackDisbursementScheduled: false`. No scheduled item,
no ledger posting, no loan record. The 14-day figure does not match the product's own 21-day
`BASE_LAG_DAYS.government_guaranteed`. An agent reading "government_guaranteed, 14 days" may
believe a loan will settle; the only real path is a second, currently ungated `request_credit`.

**Fix:** either schedule the fallback (a `credit_disbursement` for `government_guaranteed` at
the product lag) or drop the `lagDays` field from the advisory denial and explicitly name the
enabling tool (`request_credit` with `product: government_guaranteed`).

**Regression:** positive — the denial's returned lag equals
`creditProcessingLagDays('government_guaranteed', rating)`. Negative — the denial response must
not schedule a disbursement while the fallback is advisory, and `fallbackDisbursementScheduled`
must remain `false`.

---

## GDC-06 — Medium: pending disbursement is not observable

**Where:** `src/farmbench/tools/registry/finance.ts:1370-1372` (`get_credit_status`),
`src/farmbench/engine/finance/obligations-night.ts` `upcomingObligationItems`,
`src/farmbench/engine/observe.ts`.

**Symptom:** `get_credit_status` sums pending `credit_disbursement` amounts into `amountCents`
but publishes no scheduled item list, no due day and no loan id. `upcomingObligationItems`
does not include `CREDIT_DISBURSEMENT_KIND`, so `nextDue` never shows it. `Observation` carries
no credit-disbursement field. A resumed agent cannot observe that a disbursement is pending or
when it settles; only the immediate `request_credit` response contains
`scheduledId`/`disbursementDay`/`loanId`.

**Fix:** publish `pendingDisbursements: [{ id, product, amountCents, dueYearIndex, dueDay,
loanId }]` from `state.scheduled` in `get_credit_status`, and add a `credit_disbursement` row
to `upcomingObligationItems` keyed by the scheduled id.

**Regression:** positive — after an approved request, `get_credit_status` lists the pending
disbursement with the same `dueDay` and `loanId`. Negative — after the settlement Night the
pending entry disappears and `termLoans` contains the loan.

---

## GDC-07 — Medium: availability predicate disagrees with the decision

**Where:** `src/farmbench/engine/credit.ts:796` `creditProductAvailable` vs `:402`
`creditDecision`, `src/farmbench/tools/registry/finance-credit.ts:406-431`.

**Symptom:** `creditProductAvailable` checks the denial, the screen, rating B, storage and
supplier hold but not `cashFlowProjectionFiled` / `farmPlanFiled`. For a `government_direct`
applicant that has a denial and a failing screen but no filings, availability is `available:
true` with `reason: null`, while `creditDecision` returns `approved: false` with
`FILING_REQUIRED`. Because `request_credit` publishes `availabilityReason` from the former and
gates on the latter, the readout can show "available" beside a denial. In the request path,
`availability.available` is never the gate.

**Fix:** add the filing check to `creditProductAvailable` (return `FILING_REQUIRED`) and make
`hit` / `creditDecision` share the same prerequisite predicate rather than re-deriving it.

**Regression:** positive — a denial-on-record state with no projection/farm plan reports
`available: false, reason: 'FILING_REQUIRED'`. Negative — after `file_lender_package` and
`record_farm_plan` the same state reports `available: true`.

---

## GDC-08 — Low: farm-plan evidence is not year-scoped

**Where:** `src/farmbench/tools/registry/finance-credit.ts:345-348`,
`src/farmbench/tools/registry/finance.ts:1364-1367`.

**Symptom:** `farmPlanFiled` is `state.extendedSystems?.farmPlan?.plans?.length > 0` with no
`yearIndex` filter, unlike the `crop_plan` branch which filters to the current year. In a
multi-year run a prior-year plan satisfies the gate.

**Fix:** filter `plans` with `plans.some(plan => plan.yearIndex === state.clock.yearIndex)`.

**Regression:** positive — a year-0 plan does not satisfy `farmPlanFiled` in year 1. Negative —
a plan filed in year 1 does.

---

## GDC-09 — Low: `nextApplicationDay` reports the disbursement day

**Where:** `src/farmbench/tools/registry/finance-credit.ts:711-712`.

**Symptom:** on an approved request the response sets `nextApplicationDay: disbursement.day`
and `nextApplicationYearIndex: disbursement.yearIndex`. Those are the settlement day, not the
next day a fresh application may succeed (which is the following crop year).

**Fix:** set `nextApplicationDay` to the crop-year start (or omit it and keep
`lastApplicationDay`), leaving `disbursementDay` as the settlement day.

**Regression:** positive — `nextApplicationYearIndex` equals `state.clock.yearIndex + 1`.
Negative — the response's `disbursementDay` remains `day + lagDays`.

---

## Cross-check against the prior notes

- `OL-04` horizon guard (`LEAD_TIME_EXCEEDS_HORIZON` before the guarantee fee posts): still
  present at `finance-credit.ts:484-505`, before the down-payment and fee postings — not
  re-reported.
- `GOV-01` duplicate request guard: `hasPendingCreditDisbursement` (274) and the per-year marker
  (294) are both present — not re-reported; note the per-year refusal is the
  `credit_request:` marker, not the pending helper.
- `GOV-02` "supplier hold writes an authoritative commercial denial": **not present in current
  source** — `finance-credit.ts:434-437` explicitly excludes `SUPPLIER_HOLD` from writing
  `commercial_denial:`. `record_returned_payment` also writes only `supplier_hold` and the
  rating. The hold path therefore relies on the rating downgrade to reach a denial.
- `GOV-03` 14-day fallback advisory-only: still true and reported as GDC-05.
- `GOV-04` lag can exceed 365: handled by the horizon guard (see OL-04) — not re-reported.
- `GOV-05` `creditProductAvailable` off the live path: still true and reported as GDC-07.

---

## Implementation status (2027-01-02)

All nine findings are **Implemented and verified**. The original audit section above is retained
as dated evidence; this section records the implemented behavior, changed symbols and proof.

| ID | Severity | Status | Files and symbols changed | Test / probe evidence |
|---|---|---|---|---|
| GDC-01 | Critical | Implemented and verified | `src/farmbench/engine/credit.ts`: `REQUIRES_COMMERCIAL_DENIAL` adds `government_guaranteed`; new shared `commercialDenialGate` used by `creditDecision` and `creditProductAvailable`; `government_guaranteed` removed from `SCREENED_COMMERCIAL_PRODUCTS` (the failed screen is now a prerequisite, not a denial). Contract updates: `tests/unit/tools/government-guarantee-principal.test.ts`, `tests/unit/v6-finance-lease-insurance.test.ts`. | `tests/credit-authority.test.ts` GDC-01 positive (denial + failing screen + plan + projection → OK) and negative (default state → `CREDIT_DENIED`/`COMMERCIAL_DENIAL_REQUIRED`, nothing scheduled). |
| GDC-02 | High | Implemented and verified | `src/farmbench/engine/credit.ts`: `SCREENED_COMMERCIAL_PRODUCTS` branch in `creditDecision` and `creditProductAvailable` refuses commercial products when `commercialDenialScreen != null`; the handler's existing `COMMERCIAL_CREDIT_PRODUCTS` branch records `commercial_denial:<product>`. (The branch was already present in the current tree at implementation time; the regression now pins it.) | `tests/credit-authority.test.ts` GDC-02 positive (leveraged B-rated farm denied `equipment_term` and `commercial_denial:equipment_term` recorded) and negative (default state approved with no marker). |
| GDC-03 | Medium | Implemented and verified | `src/farmbench/engine/credit.ts`: `creditRatePct` adds the `government_guaranteed` branch returning `primePct + CALIBRATED_LENDERS.fsaGuaranteed.primeSpreadPct`. | `tests/credit-authority.test.ts` GDC-03: guaranteed `creditRateBps` = `(prime + 1.5) * 100`; `equipment_term` remains `(prime + 4.0) * 100`. |
| GDC-04 | Medium | Implemented and verified | `src/farmbench/engine/credit.ts`: removed the `rating === 'A' ? 3` override from `creditDecision`'s final return so every product uses `creditProcessingLagDays(product, rating)`. | `tests/credit-authority.test.ts` GDC-04: rating A decision lag equals `creditProcessingLagDays` for `government_guaranteed` (21) and `equipment_term` (7). |
| GDC-05 | Medium | Implemented and verified | `src/farmbench/engine/credit.ts`: removed `CREDIT_FALLBACK_ADVISORY_LAG_DAYS`; a `government_direct` denial now reports `lagDays = creditProcessingLagDays('government_guaranteed', rating)` (21); handler keeps `advisoryOnly: true` and `fallbackDisbursementScheduled: false` and schedules nothing. Docs updated in `lat.md/finance.md`. | `tests/credit-authority.test.ts` GDC-05 and updated fallback test. |
| GDC-06 | Medium | Implemented and verified | `src/farmbench/tools/registry/finance.ts`: `get_credit_status` adds `loanId` to each `pendingDisbursements` entry; `src/farmbench/engine/finance/obligations-night.ts`: `upcomingObligationItems` emits a `credit_disbursement` row keyed by the scheduled id. | `tests/credit-authority.test.ts` GDC-06: status pending entry has the request's `dueDay`/`loanId`, the obligation wall lists `credit_disbursement`, and after `settleDueCreditDisbursements` the pending list is empty and the term loan exists. |
| GDC-07 | Medium | Implemented and verified | `src/farmbench/engine/credit.ts`: `creditProductAvailable` now calls the shared `commercialDenialGate` (adds `FILING_REQUIRED`) and `creditDecision` uses the same gate. Contract update: `tests/unit/engine/credit-insurance-specialty-contracts.test.ts`. | `tests/credit-authority.test.ts` GDC-07: denial on record without filings → `FILING_REQUIRED`; with projection + plan → `available: true`. |
| GDC-08 | Low | Implemented and verified | `src/farmbench/tools/registry/finance-credit.ts` (`request_credit`) and `src/farmbench/tools/registry/finance.ts` (`get_credit_status`): `farmPlanFiled` now requires a `farmPlan.plans` entry whose `yearIndex === clock.yearIndex`. | `tests/credit-authority.test.ts` GDC-08: a year-0 plan reports `farmPlanFiled: false` in year 1; a year-1 plan reports `true`. |
| GDC-09 | Low | Implemented and verified | `src/farmbench/tools/registry/finance-credit.ts`: approved `request_credit` returns `nextApplicationDay: 1` and `nextApplicationYearIndex: clock.yearIndex + 1`; `disbursementDay` stays day + lag. | `tests/credit-authority.test.ts` GDC-09. |

### Intentional behavior changes

- `government_guaranteed` now requires a recorded commercial denial, a non-null calibrated
  screen, a current-year farm plan and a verified cash-flow projection before approval.
- Guaranteed pricing moved from the unsecured rating spread to the calibrated guaranteed spread
  (`prime + 1.5` before the guarantee rate discount).
- Decision lags for rating `A` now use the published product lag instead of 3 days.
- A `government_direct` denial advertises the guaranteed product's 21-day lag instead of 14.
- `creditProductAvailable` reports `FILING_REQUIRED` for a denied-on-record government product
  without filings, matching `creditDecision`.
- A successful `request_credit` reports the next crop-year application window instead of the
  disbursement day.

### Golden / reference artifact note

No golden/reference artifacts were regenerated (per instructions). Any golden or reference-year
artifact that schedules a `credit_disbursement` (which now appears on the obligation wall),
requests `government_guaranteed` from an ungated state, relies on a rating-A 3-day lag, or reads
the old 14-day fallback lag will differ on regeneration; these changes are the intended fixes and
the comparability impact is limited to credit-request scenarios.

