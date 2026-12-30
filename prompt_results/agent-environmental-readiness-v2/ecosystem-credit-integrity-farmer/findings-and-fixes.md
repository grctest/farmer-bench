# Findings and fixes

Re-derived on 2026-12-28 from the current tree and seed-1 dispatcher probes for
`prompts/environmental-prompts/55-ecosystem-credit-integrity-farmer.md`.

Evidence classes: `source-verified` (code + docs) and `runtime-probed`
(`probes/probe-ecosystem-loop.seed1.out`, `probes/probe-profit.seed1.out`).
No live model provider was invoked.

## F1 — Critical — Practice evidence is unreachable through the public tool surface

**Impact.** `enroll_ecosystem_market_season` and `verify_ecosystem_credits`
always refuse real completed stewardship, so no ecosystem credit can be
verified, settled or booked to NAV by an agent.

**Root cause.** Three seams disagree:

- `src/farmbench/engine/operations-log.ts#recordCompletedWorkOrder` auto-logs a
  completed recordable order with `filedByAgent: false` and the
  `workOrderId`.
- `src/farmbench/engine/operations-log.ts#fileOperationsLog` refuses a
  recordable action without a `workOrderId` (`NO_WORK_EVIDENCE`) and refuses
  one when any log entry already carries that `workOrderId` (`ALREADY_FILED`).
- `src/farmbench/engine/ecosystem-markets.ts#ecosystemFieldPracticeEligible`
  feeds `evaluatePracticeEvidence` only entries with `filedByAgent === true`
  (`src/farmbench/engine/verification.ts#evaluatePracticeEvidence` filters on
  `entry.filedByAgent`), while the sibling gate
  `ecosystemEvidenceValid#corroboratedPracticeAction` accepts the
  machine-filed bound entry.

**Runtime evidence.** `probes/probe-ecosystem-loop.seed1.out`: completed
`WO-001` plant order → log `{filedByAgent:false, workOrderId:"WO-001"}`;
`file_log_entry` bound → `ALREADY_FILED`, unbound → `NO_WORK_EVIDENCE`;
`enroll_ecosystem_market_season` → `FIELD_PRACTICE_INELIGIBLE`;
`verify_ecosystem_credits` → `REJECTED`, reasons
`no_filed_practice:cover_crop`, `missing_practice_action:plant`.
Failing tests confirm the same seam: `tests/ecosystem-evidence.test.ts`,
`tests/unit/engine/enh-slice-15b.test.ts` (2),
`tests/unit/engine/ecosystem-markets-supply-shocks.test.ts` (5),
`tests/unit/engine/ecosystem-settlement-once.test.ts` (3).

**Fix (recommended, minimal).** In
`src/farmbench/engine/ecosystem-markets.ts#ecosystemFieldPracticeEligible`,
treat a work-order-corroborated entry as filed evidence (the work order is the
source of truth), matching `ecosystemEvidenceValid`:

```ts
// build the same corroborated set used by ecosystemEvidenceValid, or map
// filedByAgent: true when the entry names a completed work order on the field.
filedByAgent: true,
```

**Fix (alternative, keeps the agent-filing requirement).** In
`src/farmbench/engine/operations-log.ts#fileOperationsLog`, when the existing
bound entry for the `workOrderId` is machine-filed (`filedByAgent === false`),
replace/upgrade it with the operator entry instead of returning
`ALREADY_FILED`:

```ts
const existing = log.find((e) => e.workOrderId === workOrderId);
if (existing !== undefined && existing.filedByAgent) return { ok: false, code: 'ALREADY_FILED' };
// else replace `existing` with the new operator entry
```

Add a dispatcher-level regression test (complete a plant order via
`plant_field`, file or verify, expect `OK`).

## F2 — High — Field-year settlement once key is per record, not per field-year

**Impact.** Two records claiming the same field-year can both settle and both
count in NAV (`ecosystemCreditsNavCents`), breaking the documented
"at-most-once per field-year" guarantee.

**Root cause.** `src/farmbench/engine/ecosystem-markets.ts#ecosystemSettlementOnceKey`
returns `` `ecosystem:${record.id}:${fieldId}:${yearIndex}` ``. The record id
makes the key unique per record.

**Runtime evidence.** Two verified 40-acre records (`ECO-A`, `ECO-B`) on
`F-001` year 0 both settle through `settle_ecosystem_credits`:
cash +50,400; `ecosystemCreditsNavCents` stays 25,200 after settling A.
Failing test: `tests/unit/engine/ecosystem-markets-supply-shocks.test.ts`
"one field-year settles at most once across two records" and the three tests in
`tests/unit/engine/ecosystem-settlement-once.test.ts`.

**Fix.** Key on the claim, not the record:

```ts
export function ecosystemSettlementOnceKey(record, yearIndex = record.lastVerificationYearIndex ?? record.startedYearIndex): string {
  return record.fieldId === undefined || yearIndex === undefined
    ? `ecosystem:${record.id}:na`
    : `ecosystem:${record.fieldId}:${yearIndex}`;
}
```

Update the doc comment and the affected tests/expectations (settle of a second
record for the same field-year must return `ALREADY_SETTLED`; NAV must exclude
it).

## F3 — High — Land enterprise enrollment refuses the opening leased field

**Impact.** `enroll_land_enterprise` returns `PRECONDITION_FAILED` for both
`hunting_lease` and `conservation_easement` on F-001 at seed 1, even though
the farm holds a live lease; five existing tests fail.

**Root cause.** `src/farmbench/engine/land-enterprises.ts#hasActiveLandTenure`
requires `lease.parcelId === field.parcelId`, but the catalog lease in the
starting state carries the parcel identity only in `leaseId`
(`leaseId: "home_place_40"`, `parcelId` absent; `LeaseAgreement.parcelId` is
optional in `src/farmbench/engine/lease-engine.ts`).

**Runtime evidence.** `probes/probe-ecosystem-loop.seed1.out` →
`landEnterpriseEnrollment.code = PRECONDITION_FAILED`,
`landEnterpriseEasement.code = PRECONDITION_FAILED`;
`tests/unit/engine/enh-slice-15b.test.ts` land-enterprise tests fail with
`PRECONDITION_FAILED`.

**Fix.** In `hasActiveLandTenure`:

```ts
(lease) =>
  !lease.terminated &&
  (lease.parcelId === field.parcelId || lease.leaseId === field.parcelId) &&
  (lease.renewalYearIndex === undefined || lease.renewalYearIndex >= clock.yearIndex),
```

(and/or stamp `parcelId` on catalog leases when the scenario builds them in
`src/farmbench/engine/lease-engine.ts`).

## F4 — Medium — One-season term ends past the 365-day horizon

**Impact.** A season enrollment on day D expires at year 1 day D
(absolute day 365 + D), so the Night expiry / auto-settlement path is
unreachable in-season except for a day-1 enrollment at the year-roll tick.
`ECOSYSTEM_SHORT_TERM_CONTRACT_YEARS = 1` therefore does not deliver
in-season expiry.

**Root cause.** `src/farmbench/engine/ecosystem-markets.ts#addYears` adds one
year to `yearIndex` without clamping `day`.

**Runtime evidence.** `probes/probe-profit.seed1.out` → `seasonBoundary`
(`enrolledDay 1` → `endsYearIndex 1, endsDay 1`, expiry at year 1 day 1);
`probes/probe-ecosystem-loop.seed1.out` → `expiryAutoSettlement`
(day-120 enrollment ends year 1 day 120, no expiry at year 1 day 1).

**Fix.** For the short-term contract, end inside the same crop year, e.g. in
`ecosystemEnrollmentRecord`:

```ts
const ends = contractYears === ECOSYSTEM_SHORT_TERM_CONTRACT_YEARS
  ? { yearIndex: input.yearIndex, day: 365 }
  : addYears(input.yearIndex, input.day, contractYears);
```

and update the affected tests (`p0-energy-ecosystem-integrity`, settlement-once)
to the new end date.

## F5 — Medium — The `sales.ecosystem` observation slice is always pruned

**Impact.** `get_observation` never shows ecosystem records, evidence counts or
settlement quotes; the agent must know to call `get_ecosystem_markets`.

**Root cause.** `src/farmbench/engine/observe-views-slices.ts#boundSalesSlices`
prunes to `SALES_SLICE_CHAR_BUDGET = 900` in `SALES_SLICE_PRUNE_ORDER`, where
`ecosystem` sits at index 12, and the default farm's unbounded slice JSON is
12,435 chars.

**Runtime evidence.** Probe: with one enrolled 10-acre record, unbounded keys
include `ecosystem` (349 chars) but the bounded observation contains only
`saleableLots`, `gradeDiscountLadder`, `assetSales`, `elevator`; `ecosystem`
absent. (Script: `buildSalesObservationSlices(state, true/false)`.)

**Fix.** Either move `'ecosystem'` into `SALES_SLICE_FLOOR` (so it is trimmed
rather than deleted), or publish a compact top-level
`observation.ecosystem` summary (`records`, `verified`, `quoteCents`,
`pendingClawbackCents`) from `buildObservation` independent of the sales
budget.

## F6 — Medium — Observation catalogue hides the one-season option

**Impact.** The only published ecosystem enrolment pointer is the 5-year
`enroll_ecosystem_market`, so an agent cannot discover the 1-year season
contract in observation.

**Root cause.** `src/farmbench/engine/observe-views.ts#ecosystemProgramCatalogue`
publishes `contractYears: program.contract_years` and
`enablingTool: 'enroll_ecosystem_market'`.

**Fix.** Add `seasonContractYears: ECOSYSTEM_SHORT_TERM_CONTRACT_YEARS` and
`seasonEnablingTool: 'enroll_ecosystem_market_season'` to each catalogue row.

## F7 — Medium — Catalog-term enrollment charges a fee on an unverifiable claim

**Impact.** `enroll_ecosystem_market` accepts `acres > field.acres` and an
unpracticed field as `pendingEvidence`, books the registry fee, then
verification rejects the record.

**Root cause.** `src/farmbench/tools/registry/advanced-systems.ts#enrollEcosystemTool`
filters only `['no_field', 'unknown_field']` from the eligibility reasons.

**Fix.** Treat `acres_exceed_field` and `no_filed_practice` as blocking (same
as the season tool), or return them in a hard `FIELD_PRACTICE_INELIGIBLE` before
`postLedgerEntry`.

## F8 — Low — Enabling tool is status-blind

**Impact.** The observation ecosystem slice tells the agent to call
`settle_ecosystem_credits` on `enrolled` records that cannot settle.

**Root cause.** `src/farmbench/engine/observe-views.ts` sets
`enablingTool: 'settle_ecosystem_credits'` unconditionally.

**Fix.** Choose by status: `record.status === 'enrolled' ? 'verify_ecosystem_credits' : 'settle_ecosystem_credits'`.

## F9 — Low — `ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR.nitrogen` has no program

**Impact.** Dead constant; type and catalog disagree.

**Fix.** Add a `nitrogen` program to
`src/farmbench/catalog/data/ecosystem-markets/programs.json` or delete the row
from `src/farmbench/engine/ecosystem-markets.ts#ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR`.

## F10 — Low — No enabling-tool hint on practice refusals

**Impact.** `FIELD_PRACTICE_INELIGIBLE` and `REJECTED` responses give reasons
but no next tool.

**Fix.** Add `enablingTool: 'plant_field'` (or `'file_log_entry'`) to the
`FIELD_PRACTICE_INELIGIBLE` payload in `programs.ts` /
`advanced-systems.ts`, and to the `REJECTED` verify response.

## Info items (not defects)

- I1 Credit maths is correct: 40 acres × 0.35 × 1 = 14 credits × 1,800c =
  25,200c; registry fee 350c/ac × 40 = 14,000c.
- I2 Verified-unsettled credits are a real NAV bucket at 1.0 holding / 0.5
  forced liquidation; settling swaps receivable for cash with no NAV change.
- I3 Permanence clawback pays 2× the quote from cash and docks buyer standing
  50→45.
- I4 `expireEcosystemRecordsForState` has a live nightly caller
  (`sweepComplianceFilings` from `settlementSweepsNight`), not dead code.
- I5 Per-acre credit revenue differs widely by programme (carbon $6.30/ac,
  water quality $108/ac, biodiversity $22/ac); not a correctness bug while F1
  blocks verification.

## Implementation status

Implemented on 2026-12-30. Every finding below was fixed at the root cause in
`src/`, with the affected tests updated only where the corrected contract
changed the setup or the expected term date.

| ID | Severity | Status | Files / symbols | Targeted evidence |
|---|---|---|---|---|
| F1 | Critical | Implemented and verified | `src/farmbench/engine/ecosystem-markets.ts` (`practiceEvidenceAction`, `ecosystemEvidenceValid`, `ecosystemFieldPracticeEligible`), `src/farmbench/engine/operations-log.ts` (`fileOperationsLog`, `allDueRecords`), `src/farmbench/catalog/ecosystem-markets.ts` (`ECOSYSTEM_PRACTICE_REQUIRED_ACTIONS`) | `bun test tests/ecosystem-evidence.test.ts` — 9 pass (incl. new dispatcher test: completed plant work order enrolls + verifies `OK`); `bun test tests/unit/engine/operations-log.test.ts` — 7 pass (1 pre-existing `dueDay` fixture failure unrelated) |
| F2 | High | Implemented and verified | `src/farmbench/engine/ecosystem-markets.ts` (`ecosystemSettlementOnceKey`) | `bun test tests/unit/engine/ecosystem-settlement-once.test.ts` — 3 pass; `bun test tests/unit/engine/ecosystem-markets-supply-shocks.test.ts` — 9 pass |
| F3 | High | Implemented and verified | `src/farmbench/engine/land-enterprises.ts` (`hasActiveLandTenure`) | `bun test tests/unit/engine/enh-slice-15b.test.ts` — 15 pass (land-enterprise cases) |
| F4 | Medium | Implemented and verified | `src/farmbench/engine/ecosystem-markets.ts` (`ecosystemEnrollmentRecord` season end) | `bun test tests/unit/engine/p0-energy-ecosystem-integrity.test.ts` — 12 pass; loop probe shows `endsYearIndex: 0, endsDay: 365` and expiry at year 1 day 1 |
| F5 | Medium | Implemented and verified | `src/farmbench/engine/observe-views-slices.ts` (`SALES_SLICE_FLOOR`), `src/farmbench/engine/observe-views.ts` (evidence count) | `bun test tests/ecosystem-evidence.test.ts` — observation slice test asserts `sales.ecosystem` present with one record |
| F6 | Medium | Implemented and verified | `src/farmbench/engine/observe-views.ts` (`ecosystemProgramCatalogue`) | Same observation test asserts `seasonContractYears: 1`, `seasonEnablingTool: 'enroll_ecosystem_market_season'` |
| F7 | Medium | Implemented and verified | `src/farmbench/tools/registry/advanced-systems.ts` (`enrollEcosystemTool`) | `bun test tests/ecosystem-evidence.test.ts` — catalog-term refusal charges no fee; `bun test tests/unit/engine/ecosystem-markets-supply-shocks.test.ts` — 9 pass |
| F8 | Low | Implemented and verified | `src/farmbench/engine/observe-views.ts` (per-record `enablingTool`) | Observation test asserts `enablingTool: 'verify_ecosystem_credits'` for `enrolled` |
| F9 | Low | Implemented and verified | `src/farmbench/catalog/data/ecosystem-markets/programs.json` (`eco-nitrogen-efficiency`), `src/farmbench/catalog/ecosystem-markets.ts` | `bun test tests/ecosystem-evidence.test.ts` — distinct action-set test passes with 4 programmes |
| F10 | Low | Implemented and verified | `src/farmbench/tools/registry/programs.ts`, `src/farmbench/tools/registry/advanced-systems.ts` (`FIELD_PRACTICE_INELIGIBLE` / `REJECTED` payloads) | `bun test tests/ecosystem-evidence.test.ts` — refusal carries `enablingTool: 'plant_field'` |

### Notes on test updates

- `tests/unit/engine/ecosystem-markets-supply-shocks.test.ts`,
  `tests/unit/engine/ecosystem-settlement-once.test.ts`,
  `tests/unit/agent-readiness-v2-crossfile.test.ts` now file the plant record
  before catalog-term enrollment, matching F7's new hard gate.
- `tests/unit/engine/p0-energy-ecosystem-integrity.test.ts` now asserts the
  corrected season end (`endsYearIndex: 0`, `endsDay: 365`).
- `tests/ecosystem-evidence.test.ts` adds three dispatcher-level regression
  tests for F1/F5/F6/F8/F10.
- `operations-log.test.ts` retains one pre-existing failure ("observation
  surfaces records-due alerts") caused by the fixture work order lacking
  `dueDay`; it is unrelated to the ecosystem-credit findings.
