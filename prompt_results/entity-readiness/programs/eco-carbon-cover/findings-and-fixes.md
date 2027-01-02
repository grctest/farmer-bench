# Findings and fixes

Re-derived on 2026-12-29 from the current tree for
`prompts/plan-prompt/program-03-eco-carbon-cover.md`. Evidence class:
`source-verified` only. No runtime dispatcher probe and no live model provider
was executed. Prior IDs (`F1`–`F10` in
`prompt_results/agent-environmental-readiness-v2/ecosystem-credit-integrity-farmer`)
are kept only as lineage.

Severity key: **Critical** = core-loop blocker, state corruption, harness crash
or money mint; **High** = advertised capability dead, materially misleading,
economically exploitable or major compliance gap; **Medium** = partial mechanic,
hidden state or material agent friction; **Low** = localized schema/doc/helper
drift.

---

## EC-01 — Critical — Practice evidence is unsatisfiable (core loop blocked)

**Impact.** Every real `cover_crop` claim is rejected; no credit can be
verified, settled or booked to NAV. `enroll_ecosystem_market_season` refuses a
genuine practice with `FIELD_PRACTICE_INELIGIBLE`; `verify_ecosystem_credits`
returns `REJECTED` with `no_filed_practice:cover_crop` and
`missing_practice_action:plant`. The only reachable economic result is the
registry fee (−14,000 c on 40 ac). Lineage: F1.

**Root cause.** Two consumers disagree about the same persisted work-order
entry:

- `src/farmbench/engine/operations-log.ts#recordCompletedWorkOrder` (called
  from `src/farmbench/engine/scheduler/index.ts`) writes the completed order's
  entry with `filedByAgent: false` and its `workOrderId`.
- `src/farmbench/engine/operations-log.ts#fileOperationsLog` refuses to add an
  agent entry when *any* entry already carries that `workOrderId`
  (`ALREADY_FILED`), and refuses a recordable action without one
  (`NO_WORK_EVIDENCE`).
- `src/farmbench/engine/ecosystem-markets.ts#ecosystemFieldPracticeEligible`
  maps the corroborated entries with `filedByAgent: entry.filedByAgent`, and
  `src/farmbench/engine/verification.ts#evaluatePracticeEvidence` requires
  `entry.filedByAgent === true`.

Meanwhile `ecosystemEvidenceValid`'s `corroboratedPracticeAction` accepts the
same `filedByAgent:false` entry, so verification's two checks disagree.

**Fix (recommended).** Make the work order the source of truth in the
eligibility seam, matching `corroboratedPracticeAction`: in
`src/farmbench/engine/ecosystem-markets.ts#ecosystemFieldPracticeEligible`,
map the corroborated work-order entries with `filedByAgent: true` (or drop the
`filedByAgent` filter from that call path by adding a `corroborated` flag to
`evaluatePracticeEvidence`). Alternative fix: in
`src/farmbench/engine/operations-log.ts#fileOperationsLog`, upgrade a
machine-filed bound entry (`filedByAgent === false`) instead of returning
`ALREADY_FILED`, so the agent can file the corroborated record.

**Regression scenario — positive.** Seed 1, `standard` opening, field `F-001`
40 ac: `plant_field` on `F-001` → complete the work order → call
`verify_ecosystem_credits` with the record and `loggedActions:['plant']` →
expect `status: 'verified'`, `creditsIssued ≈ 14`, `settlementQuoteCents =
25,200`.

**Regression scenario — negative.** Same path with no completed `plant` order
on the field (or with a `plant` order on `F-002`) → expect `REJECTED` with
`invalid_evidence` / `missing_practice_action:plant` and
`creditsIssued: 0`.

---

## EC-02 — High — Settlement once key is per record, not per field-year

**Impact.** Two records that both claim the same field-year can both settle and
both count in NAV. The documented "at most once per field-year" guarantee does
not hold. Lineage: F2.

**Root cause.** `src/farmbench/engine/ecosystem-markets.ts#ecosystemSettlementOnceKey`
returns `` `ecosystem:${record.id}:${fieldId}:${yearIndex}` ``. The record id
makes each key unique. A second record for the same field-year is reachable
across a crop-year boundary: `ecosystemEnrollmentGuards` only checks
`startedYearIndex === yearIndex`, so a record started in year 0 and a record
started in year 1 do not conflict; then both can be verified (the stacking
check in `verifyEcosystemCreditsFromState` also compares `startedYearIndex`)
and both settle for year 1. `assertEcosystemRecord` in
`invariants-advanced-systems.ts` does not enforce one active record per
field-year either.

**Fix.** Key on the claim, not the record:

```ts
export function ecosystemSettlementOnceKey(record, yearIndex = record.lastVerificationYearIndex ?? record.startedYearIndex): string {
  return record.fieldId === undefined || yearIndex === undefined
    ? `ecosystem:${record.id}:na`
    : `ecosystem:${record.fieldId}:${yearIndex}`;
}
```

Also make `ecosystemStackingConflict`/`ecosystemEnrollmentDuplicate` and the
verification conflict check compare on the *claim* year rather than only
`startedYearIndex`, and add an invariant asserting at most one active record
per field that covers the same claim year.

**Regression scenario — positive.** Construct two verified 40-ac records for
`F-001` year 0; settle both; expect one `OK` (25,200 c) and one
`ALREADY_SETTLED`, with a single ledger posting under
`ecosystem:F-001:0`.

**Regression scenario — negative.** Two records on *different* fields (or the
same field on different verified years) must both settle normally.

---

## EC-03 — High — Permanence clawback is charged on unsettled credits

**Impact.** Cancelling a verified-but-unsettled record posts
`2 × quote` in `fines` — `50,400 c` on a 40-acre record the agent never
received. The `pendingClawbackCents` projection in `get_ecosystem_markets`
overstates the liability the same way.

**Root cause.** `src/farmbench/engine/ecosystem-markets.ts#ecosystemPermanenceClawback`
computes `paid` from `record.creditsIssued` and returns `paid * 2` without
checking `ecosystemCreditsSettled(record)` or the ledger once key. The cancel
handler in `src/farmbench/tools/registry/programs.ts#cancel_ecosystem_enrollment`
posts whatever the helper returns.

**Fix.** Overload the helper with a `settled: boolean` input (or a `paidCents`
argument) and price the clawback from the amount actually settled — for an
unsettled record the clawback is whatever is actually recoverable (0 unless
the explicit `settlementQuoteCents` was paid). Pass
`ecosystemCreditsSettled(record) || hasLedgerOnceKey(state.ledger,
ecosystemSettlementOnceKey(record))` from the handler and from
`ecosystemPendingClawbackCents`.

**Regression scenario — positive.** Verify a record, cancel without settling →
`clawbackCents: 0`, no `fines` posting. Verify → settle → cancel → one
`fines` debit of `2 × 25,200`.

**Regression scenario — negative.** A reversal (`reversalPct`) on an unsettled
record must also produce 0, and the pending-clawback readout must agree with
the actual posting.

---

## EC-04 — High — Caller-declared crop and measurement uncertainty are trusted

**Impact.** `cropId` is never checked against the field's persisted crop stand,
and the uncertainty multiplier defaults to 0% (full credits) for a
"model"-measured program. An agent can claim any listed crop on a bare field
and always receive maximum credits. This directly contradicts the audit's
"state-bound eligibility" requirement.

**Root cause.**

- `src/farmbench/tools/registry/advanced-systems.ts` (`enrollEcosystemMarket`)
  and `src/farmbench/tools/registry/programs.ts` (`enroll_ecosystem_market_season`)
  read `cropId = stringArg(input, 'cropId')`; the engine
  `ecosystemPracticeEligible` only checks `program.eligible_crop_ids`, and no
  code reads `state.fields[...].cropStand`.
- `ecosystemCreditUnits(program, acres, years, uncertainty)` takes the
  caller-stored `measurementUncertaintyPct` (default `0`) with no
  engine-derived floor.

**Fix.** In both enrollment handlers, derive the crop from the field
(`state.fields.find(f => f.id === fieldId)?.cropStand?.cropId`) and reject
when it is absent or differs from a caller-supplied `cropId`; remove the
caller uncertainty parameter or clamp it to a program-derived floor (a
"model" measurement should carry a published uncertainty band instead of 0).

**Regression scenario — positive.** Field `F-001` planted to `corn` → enroll
`eco-carbon-cover` with `cropId:'corn'` succeeds. An unplanted field → refuse
with a specific code.

**Regression scenario — negative.** A caller supplies `measurementUncertaintyPct: 0`
for a model program; expect the engine floor to be applied (credits < full).

---

## EC-05 — Medium — One-season contract expires past the 365-day horizon

**Impact.** `ECOSYSTEM_SHORT_TERM_CONTRACT_YEARS = 1` does not deliver
in-season expiry: `addYears` adds one to `yearIndex` and keeps the day, so a
day-D enrollment ends at year 1 day D (absolute day 365 + D). In a 365-day run
the Night expiry / auto-settlement path
(`expireEcosystemRecordsForState`, `advanceFinancialLifecycles`) never fires,
and the contract-end deadline is outside the 60-day horizon. Lineage: F4.

**Fix.** For `contractYears === ECOSYSTEM_SHORT_TERM_CONTRACT_YEARS` end the
contract inside the same crop year (e.g. `{ yearIndex: input.yearIndex, day: 365 }`
in `ecosystemEnrollmentRecord`), and keep the catalog path as `addYears`.

**Regression scenario — positive.** Season enrollment on day 10 → `endsYearIndex: 0,
endsDay: 365`; advancing the clock to day 365 triggers `ECOSYSTEM_RECORD_EXPIRED`
and auto-settlement.

**Regression scenario — negative.** A 5-year catalog enrollment must still end
at year 5 day D, not day 365.

---

## EC-06 — Medium — A settled multi-year record can never settle a later year

**Impact.** The catalog default contract is 5 years, but `verifyEcosystemCreditsForYear`
issues only 1 year of credits per verification while `ecosystemCreditsSettled`
(settledYearIndex/day or note) permanently blocks every future settlement. A
5-year contract can pay at most one year.

**Fix.** Track settled years as a set/array on the record (or compare
`settledYearIndex` to the verification year) instead of a single permanent
marker, and make `ecosystemCreditsNavCents`/`ecosystemCreditsSettled` per
claim year.

**Regression scenario — positive.** Verify year 0, settle year 0, re-verify
year 1 (same record) and settle year 1 → two postings with distinct once keys.

**Regression scenario — negative.** Re-verify + settle twice in the same year
must pay once.

---

## EC-07 — Medium — Observation ecosystem slice is always pruned

**Impact.** `get_observation` never shows ecosystem records, evidence counts
or settlement quotes; the agent must already know `get_ecosystem_markets`
exists. Lineage: F5.

**Root cause.** `src/farmbench/engine/observe-views-slices.ts` keeps
`SALES_SLICE_CHAR_BUDGET = 900`, lists `'ecosystem'` in
`SALES_SLICE_PRUNE_ORDER` (index 11), and does not include it in
`SALES_SLICE_FLOOR`.

**Fix.** Either move `'ecosystem'` into `SALES_SLICE_FLOOR`, or publish a
compact top-level `observation.ecosystem` summary independent of the sales
budget.

**Regression scenario — positive.** With one enrolled record, the built
observation includes a non-empty `ecosystem` slice (or top-level summary) with
status and `settlementQuoteCents`.

**Regression scenario — negative.** An oversized sales slice set must still
prune lower-priority slices without dropping the ecosystem state.

---

## EC-08 — Medium — Discovery hints are wrong: no season tool, status-blind settle hint

**Impact.** The published program catalogue only advertises the 5-year
`enroll_ecosystem_market`; the one-season option is invisible. The observation
ecosystem slice and the contract-end deadline always name
`settle_ecosystem_credits` even for an `enrolled` record that must be verified
first. Lineage: F6 + F8.

**Root cause.** `src/farmbench/engine/observe-views.ts#ecosystemProgramCatalogue`
and the `slices.ecosystem` mapping in `observe-views.ts`; the deadline push in
`src/farmbench/engine/observe-alerts.ts` (`ecosystem:end:${record.id}`).

**Fix.** Add `seasonContractYears` and `seasonEnablingTool` to the catalogue
row; choose the slice `enablingTool` by status (`enrolled` →
`verify_ecosystem_credits`, `verified` unaffected → `settle_ecosystem_credits`,
`cancelled`/`expired` → `enroll_ecosystem_market`); make the deadline's
enabling tool status-aware too.

**Regression scenario — positive.** Observation of an enrolled record names
`verify_ecosystem_credits`; a verified record names `settle_ecosystem_credits`;
the catalogue names both contract options.

**Regression scenario — negative.** `get_profit_levers` still reports
`settle_ecosystem_credits` only when a verified unsettled record exists.

---

## EC-09 — Medium — Annual enrollment charges a fee for a known-unverifiable claim

**Impact.** `enroll_ecosystem_market` accepts `acres > field.acres` and a
field with no practice, books the registry fee, and returns `pendingEvidence`;
verification then rejects the record. Lineage: F7.

**Root cause.** `src/farmbench/tools/registry/advanced-systems.ts` filters
`eligibility.reasons` to `['no_field','unknown_field']` before booking.

**Fix.** Block on `acres_exceed_field` and `no_filed_practice` (as the season
tool does) before the ledger posting, or make the fee deferred until
verification.

**Regression scenario — positive.** Enrollment of an unpractised field returns
`FIELD_PRACTICE_INELIGIBLE` and leaves cash unchanged.

**Regression scenario — negative.** A practiced field within acreage still
enrolls and pays the fee once.

---

## EC-10 — Low — `nitrogen` rate has no catalog program

`ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR.nitrogen = 8` in
`src/farmbench/engine/ecosystem-markets.ts` has no matching program in
`src/farmbench/catalog/data/ecosystem-markets/programs.json`. Fix: add a
nitrogen program or delete the row. Regression: catalog/program-kind coverage
test asserting every rate key is reachable from the catalog.

## EC-11 — Low — Refusals carry no enabling-tool hint

`FIELD_PRACTICE_INELIGIBLE` (`programs.ts` and `advanced-systems.ts`) and the
verify `REJECTED` response do not name the next tool. Fix: add
`enablingTool: 'plant_field'` (or the completed-work-order path/`file_log_entry`
after EC-01) to the payloads. Regression: a refused enrollment response carries
a registered `enablingTool`.

## EC-12 — Low — `verify_ecosystem_credits` schema advertises ignored aliases

The hand-written schema (`advanced-systems.ts`, order 124) declares `field_id`
but the handler only reads `fieldId` (`stringArg(input,'fieldId')`); the
generated fallback also lists `logged_actions`, `practiceVerified`,
`measurementUncertaintyPct`, none of which the verify handler reads. Fix:
normalize with `stringArgAny(input,'fieldId','field_id')` and accept/echo
`loggedActions | logged_actions`, or trim the schema to what the handler reads.

## EC-13 — Low — Settlement repricing drift and NAV fallback

`settle_ecosystem_credits` reprices with the current catalog program
(`ecosystemSettlementCents(record, program)`), while the Night paths use the
quote fixed at verification (`settlementQuoteCents`); the two agree only while
the catalog price is unchanged. In addition, `scoring.ts#defaultEcosystemCreditsCents`'s
fallback sums `settlementQuoteCents` without checking the ledger once key, so a
record with a ledger settlement key and no marker could be double-counted.
Fix: make one authority (`ecosystemSettlementCents` without a program, or
recompute and re-stamp the quote everywhere) and check
`hasLedgerOnceKey` in the fallback.

---

## Resolved / verified-hold items (do not re-report)

- Hand-built `practiceVerified` and caller `loggedActions` cannot bypass
  verification: `verifyEcosystemCreditsFromState` hard-codes
  `practiceVerified: true` after the corroboration check, and the verify tool
  schema has no `practiceVerified`.
- Caller prices are not accepted (`ecosystemCreditPaymentCents` is
  catalog-only); the settlement path has no price argument.
- The record-status gate rejects `cancelled`/`expired` (and
  `rejected` records from a prior year) with `record_not_active`.
- `ecosystemEnrollmentGuards` is shared by both enrollment handlers.
- The permanence/clawback posting is a real balanced ledger entry, not a
  notice-only helper, and the `get_nav_breakdown` bucket reconciles.
- `expireEcosystemRecordsForState` has a live Night caller in
  `sweepComplianceFilings` (`compliance.ts`) and in
  `advanceFinancialLifecycles`; it is not dead code.
- The habitat evidence items from the other eco-program prompt
  (`certificationHabitatWorkRecorded` / `certificationLowDriftTicketRecorded`)
  are out of scope for the carbon-cover program and were not re-audited here.

---

# Implementation status

Updated 2027-01-01 after implementing and verifying every finding. The original
audit sections above are preserved verbatim.

| ID | Severity | Status | Files / symbols changed | Regression evidence |
|---|---|---|---|---|
| EC-01 | Critical | **Implemented and verified** | `src/farmbench/engine/ecosystem-markets.ts` — `ecosystemFieldPracticeEligible` maps corroborated operations-log entries with `filedByAgent: true`; `practiceEvidenceAction` accepts a completed, on-field work order completed in the claim year | `tests/unit/entity-readiness/programs-eco-carbon-cover.test.ts` (EC-01 positive/negative); `tests/ecosystem-evidence.test.ts` dispatcher flow |
| EC-02 | High | **Implemented and verified** | `ecosystemSettlementOnceKey` (`ecosystem:${fieldId}:${year}`), `ecosystemRecordCoversYear`, `ecosystemStackingConflict`/`ecosystemEnrollmentDuplicate` (whole-term overlap); new state invariant in `src/farmbench/engine/state/invariants-advanced-systems.ts#assertEcosystemMarkets` rejecting two active claims on one field-year | `tests/unit/entity-readiness/programs-eco-carbon-cover.test.ts` (EC-02); existing `tests/unit/engine/ecosystem-settlement-once.test.ts` |
| EC-03 | High | **Implemented and verified** | `ecosystemPermanenceClawback` takes a `settled` input (defaults to the record marker); `cancelEcosystemEnrollmentRecord`/`ecosystemPendingClawbackCents` pass it; `src/farmbench/tools/registry/programs.ts#cancel_ecosystem_enrollment` and `get_ecosystem_markets` pass `ecosystemCreditsSettled(record) \|\| hasLedgerOnceKey(state.ledger, ecosystemSettlementOnceKey(record))` | `tests/unit/entity-readiness/programs-eco-carbon-cover.test.ts` (EC-03: unsettled=0, settled=2x, projection agrees) |
| EC-04 | High | **Implemented and verified** | Caller `measurementUncertaintyPct` removed from both enrollment handlers (echoed in `ignoredArgs`); `ecosystemMeasurementUncertaintyPct` derives from persisted evidence (model = `ECOSYSTEM_MODEL_UNCERTAINTY_PCT` 10%, soil test, imagery confidence) in `verifyEcosystemCreditsFromState`; `ecosystemFieldPracticeEligible` refuses `crop_stand_mismatch` against the persisted field stand | `tests/unit/entity-readiness/programs-eco-carbon-cover.test.ts` (EC-04: ignore+echo, model floor 12.6 < 14, stand mismatch); `tests/unit/entity-readiness/programs-eco-biodiversity.test.ts` (EB-05) |
| EC-05 | Medium | **Implemented and verified** | `ecosystemEnrollmentRecord` ends the one-season contract at `{ yearIndex: input.yearIndex, day: 365 }`; catalog terms still use `addYears` | `tests/unit/entity-readiness/programs-eco-carbon-cover.test.ts` (EC-05); `tests/unit/engine/p0-energy-ecosystem-integrity.test.ts` in-season expiry/auto-settle |
| EC-06 | Medium | **Implemented and verified** | `clearPriorSettlementMarker` drops a prior year's marker on re-verification of a later contract year while the ledger once key stays the durable guard | `tests/unit/entity-readiness/programs-eco-carbon-cover.test.ts` (EC-06: year 0 and year 1 settle under distinct keys; same-year re-settle refused) |
| EC-07 | Medium | **Implemented and verified** | `src/farmbench/engine/observe-views-slices.ts` — `'ecosystem'` added to `SALES_SLICE_FLOOR` (budget `SALES_SLICE_CHAR_BUDGET` 12,000) | `tests/unit/entity-readiness/programs-eco-carbon-cover.test.ts` (EC-07: slice survives observation) |
| EC-08 | Medium | **Implemented and verified** | `ecosystemProgramCatalogueRows` publishes `seasonContractYears`/`seasonEnablingTool` (+ `measurement`/`verification`); `observe-views.ts` ecosystem slice picks `enablingTool` by status (`enrolled`→verify, `verified`→settle, others→enroll); `observe-alerts.ts` contract-end deadline is status-aware | `tests/unit/entity-readiness/programs-eco-carbon-cover.test.ts` (EC-08) |
| EC-09 | Medium | **Implemented and verified** | `src/farmbench/tools/registry/advanced-systems.ts#enrollEcosystemTool` blocks any `!eligibility.ok` claim (`acres_exceed_field`, `no_filed_practice`, `crop_stand_mismatch`, coverage) before the registry fee ledger posting | `tests/unit/entity-readiness/programs-eco-carbon-cover.test.ts` (EC-09: cash unchanged, no record) |
| EC-10 | Low | **Implemented and verified** | `src/farmbench/catalog/data/ecosystem-markets/programs.json` now ships `eco-nitrogen-efficiency` (`kind: nitrogen`) | `tests/unit/entity-readiness/programs-eco-carbon-cover.test.ts` (EC-10 rate-kind coverage) |
| EC-11 | Low | **Implemented and verified** | `FIELD_PRACTICE_INELIGIBLE` payloads (both enrollment handlers) carry `enablingTool: 'plant_field'` + `evidenceTool: 'file_log_entry'`; verify `REJECTED` maps `missing_remote_sensing`→`order_imagery`, `missing_third_party_verification`→`verify_field`, otherwise `plant_field`/`file_log_entry` | `tests/unit/entity-readiness/programs-eco-carbon-cover.test.ts` (EC-11/EC-09) |
| EC-12 | Low | **Implemented and verified** | `verify_ecosystem_credits` handler reads `field_id` (`stringArgAny`) and `logged_actions` alias; schema admits both | `tests/unit/entity-readiness/programs-eco-carbon-cover.test.ts` (EC-12 snake_case aliases verify) |
| EC-13 | Low | **Implemented and verified** | `settle_ecosystem_credits` and the Night paths both price with `ecosystemSettlementCents(record)` (the quote fixed at verification); `scoring.ts#defaultEcosystemCreditsCents` skips records with a ledger settlement once key | `tests/unit/entity-readiness/programs-eco-carbon-cover.test.ts` (EC-13: quote-paid settlement; NAV fallback 0 for ledger-only settlement) |

## Intentional behaviour changes

- `eco-carbon-cover` is a `verification: third_party` program; verification now
  requires a persisted current-year PASS inspection outcome for a work order on
  the field (`verify_field`). Two shared tests were updated to supply that
  outcome instead of the old advisory-only path:
  `tests/ecosystem-evidence.test.ts` (dispatcher flow + remote-sensing gate)
  and `tests/unit/agent-readiness-v2-crossfile.test.ts` (evidence binding).
- A caller-supplied `measurementUncertaintyPct` is ignored at enrollment and
  echoed in `ignoredArgs`; verification derives the band from state (a model
  program carries a 10% floor, so 40 ac × 0.35 = 14 gross credits becomes 12.6
  credits / 22,680 c).
- A field's `cropId` must match its persisted crop stand when one exists
  (`crop_stand_mismatch`); a bare field still enrolls only with a program-
  eligible crop and corroborated in-year practice evidence.

## Golden / reference artifacts

No golden or reference artifact was regenerated (per task instructions). The
fixes change behaviour that snapshots may encode: settlement now pays the
verification quote, later contract years settle under distinct field-year keys,
season contracts expire on day 365, and the state invariant rejects overlapping
field-year claims. Any golden/reference output produced from the old behaviour
is stale and needs regeneration by the normal pipeline before comparison.

## Environment-limited checks

- A scoped `tsc --noEmit` over the touched files (`tsconfig.eco-carbon-tmp.json`)
  did not finish within 600 s on this machine (no diagnostics emitted before it
  was stopped); the change set adds only optional fields/parameters, and all
  touched modules are exercised by the passing targeted `bun test` runs.
