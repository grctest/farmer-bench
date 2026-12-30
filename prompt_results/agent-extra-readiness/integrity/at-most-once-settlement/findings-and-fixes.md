# Findings and fixes

Severity-ranked findings for `prompts/extra-prompts/integrity/05-at-most-once-settlement-farmer.md`, re-derived from the current tree and the fixed-seed probe on 2026-12-29.

The good news first: the settlement guard itself is correct. Both the explicit tool and the two Night passes settle one verified record once, write `note: 'credits settled'` and typed settlement fields, post a balanced `cash`/`other_income` entry behind `ecosystemSettlementOnceKey`, and refuse a second payment. The failures are in reachability and evidence binding around that guard.

---

## F1 — Blocker — Practice evidence cannot be filed against a completed work order, so public ecosystem verification is unreachable

**Observed (fixed-seed probe):**

- Completed work order `WO-001` (`fertilize`, field `F-001`, 1 acre) produced an operations-log entry with `filedByAgent: false`.
- `file_log_entry` with `workOrderId: 'WO-001'` returned `ALREADY_FILED`.
- `enroll_ecosystem_market_season` returned `FIELD_PRACTICE_INELIGIBLE` with `no_filed_practice:nutrient_management` and `missing_practice_action:fertilize`.
- `enroll_ecosystem_market` returned `OK` with `pendingEvidence`, then `verify_ecosystem_credits` returned `REJECTED` with the same two reasons and `creditsIssued: 0`.

**Live-caller chain (source-verified):**

1. `src/farmbench/engine/scheduler/index.ts` calls `recordCompletedWorkOrder` when a recordable order completes; `recordCompletedWorkOrder` in `src/farmbench/engine/operations-log.ts` → `autoLogEntryForWorkOrder` sets `filedByAgent: false` and stores the `workOrderId`.
2. `src/farmbench/engine/operations-log.ts#fileOperationsLog` returns `ALREADY_FILED` whenever any existing entry has the same `workOrderId`.
3. `src/farmbench/engine/verification.ts#evaluatePracticeEvidence` only counts entries where `entry.filedByAgent === true`.
4. `src/farmbench/engine/ecosystem-markets.ts#ecosystemFieldPracticeEligible` passes the auto entry's `filedByAgent` into `evaluatePracticeEvidence`.
5. `src/farmbench/engine/ecosystem-markets.ts#verifyEcosystemCreditsFromState` calls `ecosystemFieldPracticeEligible` and rejects on failure.
6. Live tools: `verify_ecosystem_credits` (`src/farmbench/tools/registry/advanced-systems.ts#verifyEcosystemTool`) and `enroll_ecosystem_market_season` (`src/farmbench/tools/registry/programs.ts`).

**Impact:** an agent pays the registry fee and can never get a verified record. The entire explicit and Night settlement seam is unreachable through public tools. Existing regression tests are also broken by this seam (`tests/unit/engine/ecosystem-settlement-once.test.ts` 0/3 pass; `tests/unit/engine/ecosystem-markets-supply-shocks.test.ts` 4 pass / 5 fail).

**Fix (choose one; the first is smallest):**

- In `src/farmbench/engine/operations-log.ts#fileOperationsLog`, when a log entry with the same `workOrderId` exists and that existing entry has `filedByAgent: false`, allow the manual filing to upgrade/replace it (or append an agent entry for the same order) instead of returning `ALREADY_FILED`. The completed work order remains the corroborating evidence.
- Alternatively, in `src/farmbench/engine/verification.ts#evaluatePracticeEvidence`, treat a recordable completed work order's auto-filed log entry as filed evidence (the work order already proves the practice), so a second manual filing is not required.
- Add the regression test to `tests/unit/engine/ecosystem-settlement-once.test.ts` that goes through a real completed work order and asserts `OK` from `verify_ecosystem_credits`, then one settlement.

---

## F2 — High — Night auto-settlement cannot fire inside a 365-day season

**Observed (source-verified, fixed-seed probe):**

- `ecosystemEnrollmentRecord` (`src/farmbench/engine/ecosystem-markets.ts`) sets `endsYearIndex = input.yearIndex + contractYears`, with `contractYears >= 1`.
- `ECOSYSTEM_SHORT_TERM_CONTRACT_YEARS = 1` (`ecosystem-markets.ts`) is used by `ecosystemEnrollmentRecordForSeason` and `enroll_ecosystem_market_season`.
- `ecosystemRecordExpired` returns false for every record during crop year 0.
- The two Night hooks (`src/farmbench/engine/financial-lifecycle.ts#advanceFinancialLifecycles` and `src/farmbench/engine/ecosystem-markets.ts#expireEcosystemRecordsForState`) only settle expired verified records.
- Probe's publicly enrolled record ended at `endsYearIndex: 3, endsDay: 2`; the guard only ran after the probe forced the end date to the current clock.

**Impact:** without a manual settlement the credits sit in NAV for the whole season; the documented auto-settlement path is unreachable in the published horizon. The claim in `lat.md/marketing-channels.md#Ecosystem markets` that the one-year short-term option makes “settlement reachable in a season” does not hold for a 365-day run.

**Fix:**

- In `src/farmbench/engine/ecosystem-markets.ts#ecosystemEnrollmentRecordForSeason`, set the contract end to the last day of the current crop year (`endsYearIndex: input.yearIndex, endsDay: 365`), or add an explicit maturity/settlement day to the record and read it in `ecosystemRecordExpired`. Update `lat.md/marketing-channels.md#Ecosystem markets` and the `enroll_ecosystem_market_season` description.

---

## F3 — Medium — Season enrollment demands a filed practice up front, unlike catalog enrollment

**Observed (source-verified + probe):**

- `enroll_ecosystem_market_season` calls `ecosystemFieldPracticeEligible(state, { fieldId, acres, practice })` before creating the record, so enrollment fails on `no_filed_practice` / `missing_practice_action` (probe: `FIELD_PRACTICE_INELIGIBLE`).
- Catalog `enroll_ecosystem_market` (`advanced-systems.ts#enrollEcosystemTool`) only rejects field-level reasons (`no_field`, `unknown_field`) and returns `pendingEvidence`, allowing enroll-then-verify.

**Impact:** the documented workflow (enroll, then perform and verify practice) is inverted on the season path; the failure data names the missing actions but no `enablingTool`, so an agent does not know whether to enroll first or file the practice first.

**Fix:** mirror the catalog path in `src/farmbench/tools/registry/programs.ts`: allow season enrollment after field-level checks and return `pendingEvidence` plus `enablingTool: 'file_log_entry'` (and point to `start_work_order`/`plant_field`). Keep the evidence gate at `verify_ecosystem_credits`.

---

## F4 — Medium — Enrolled acres can be corroborated by a much smaller completed practice order

**Observed (fixed-seed probe + source):**

- `WO-001` covered 1 acre of `fertilize`; the publicly enrolled record was 40 acres. The probe's engine verification fixture paid `1,296` credits (40 ac × 3 y × 12 × 0.9) against that record, because no code compares the order's acreage with the enrolled acres.
- The public verify call never got that far because of F1; after F1 is fixed, this coverage gap would be the next gate.
- `src/farmbench/engine/ecosystem-markets.ts#ecosystemFieldPracticeEligible` checks only `input.acres > field.acres`; neither `corroboratedPracticeAction` nor `ecosystemEvidenceValid` compares the work order's `acres` (or zone coverage) with the enrolled `record.acres`.

**Impact:** a one-acre token practice can certify a 40-acre credit claim. This is an integrity gap in the eligibility evidence independent of the double-credit guard.

**Fix:** pass the enrolled `record.acres` through to `ecosystemFieldPracticeEligible` and require the sum of corroborating completed work-order coverage on the field to be at least the enrolled acreage (or require the matched zone set to cover the claim). Add a check in `verifyEcosystemCreditsFromState` before issuing credits.

---

## F5 — Medium — `ecosystemSettlementOnceKey` includes `record.id`, so the documented field-year at-most-once is not encoded in the key

**Observed (source-verified):**

- `src/farmbench/engine/ecosystem-markets.ts#ecosystemSettlementOnceKey` returns `ecosystem:${record.id}:${fieldId}:${year}` while the adjacent comment says it makes “a field-year's credit payment at-most-once, even when two records claim the same field-year”.
- Two records on the same field-year would have distinct keys and could both post.
- Public enrollment guards (`ecosystemEnrollmentGuards` → `ecosystemStackingConflict` / `ecosystemEnrollmentDuplicate`) normally block duplicate active records per field-year, so the public API currently prevents this; it is a defense-in-depth gap.

**Fix:** key the ledger once entry by field-year (`ecosystem:${fieldId}:${year}`) with a separate record-id check if multi-program stacking is ever allowed, or add an explicit field-year lookup before posting in both the explicit tool and `expireEcosystemRecordsForState`. Correct the comment if record-id-scoped settlement is intentional.

---

## F6 — Low — Scoring fallback ignores typed settlement markers

**Observed (source-verified):**

- `src/farmbench/engine/scoring.ts#defaultEcosystemCreditsCents` skips settled records only when `(record.note ?? '') === 'credits settled'`, not via `ecosystemCreditsSettled`.
- The canonical path (`ecosystemCreditsNavCents` called first in the same function) does use the shared helper, so this only matters when no catalog programs are supplied.

**Fix:** replace the note-only predicate with `ecosystemCreditsSettled(record)`.

---

## F7 — Low / test hygiene — Ecosystem regression tests are failing on the same seam

**Observed:**

- `tests/unit/engine/ecosystem-settlement-once.test.ts`: 0 pass / 3 fail (`TypeError: failed to file evidence`).
- `tests/unit/engine/ecosystem-markets-supply-shocks.test.ts`: 4 pass / 5 fail (same fixture error).
- The tests call `fileOperationsLog` without a completed `workOrderId`, which `fileOperationsLog` now refuses (`NO_WORK_EVIDENCE`).

**Fix:** after F1, rebuild the fixtures around a real completed recordable work order and add a public-dispatcher regression test that covers enroll → verify → explicit settle → Night → duplicate settle. The three settlement-once tests should also include the clone-forced-expiry path so the Night guard is re-asserted without patching finance state.

---

## Claimed-vs-observed summary

| Claimed guarantee | Observed | Verdict |
|---|---|---|
| Explicit settlement pays once and writes `credits settled` | probe: OK, one posting, marker | pass |
| Night auto-settlement settles the same record once | guard passes on forced expiry; never fires in year 0 | partial / unreachable |
| `ecosystemSettlementMarker` blocks the second path | probe: explicit→Night no-op; auto→explicit `NOT_VERIFIED` | pass |
| `ecosystemCreditPaymentCents` applied once per eligibility | price helper; guard lives in once-key/marker; one application | pass |
| Public verify path reaches a verified record | probe: `REJECTED` at evidence seam | fail (F1) |
| 365-day season can settle credits | no expiry in-year | fail (F2) |

**Overall verdict:** **Fail (agentic end-to-end)** — settlement idempotency is correct, but the agent cannot complete the documented loop within the 365-day benchmark.
