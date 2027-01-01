# Findings and fixes

Re-derived on 2026-12-28 from the current tree for `prompts/plan-prompt/certification-06-pollinator-friendly.md`.
Evidence classes: `source-verified` for all findings below (no runtime probe was executed).

Fixed probe parameters used for the evidence: seed `pollinator-friendly-audit`, ruleset `realism_v1`, opening scenario `standard`, horizon 365 days. These were recorded but not executed.

## Summary

| Id | Severity | Stage | Finding |
|---|---|---|---|
| PF-01 | **Critical** | 03 | Field evidence can never corroborate a tool-created crop work order |
| PF-02 | High | 03/07/08 | `reinstateCertification` drops persisted `records` |
| PF-03 | Medium | 02 | Habitat practice gate is satisfiable by a self-attested `file_log_entry` |
| PF-04 | Low | 06 | Observation `enablingTool` is wrong for suspended/applying claims |
| PF-05 | Low | 06 | `CERTIFICATION_PREMIUM_WITHHELD` alert points to the wrong tool |
| PF-06 | Low | 01 | Premium is flat 6%, not habitat-scaled |
| PF-07 | Low | 02 | `apply_certification` description advertises non-id program names |
| PF-08 | Low | — | Two committed tests assert behaviours the source no longer has |
| PF-09 | Low | 06 | Reinstatement deadline ignores `suspendedUntilYearIndex` |

## PF-01 — Critical: field evidence can never corroborate a tool-created crop work order

**Evidence:** `source-verified` (`src/farmbench/engine/certifications.ts:557`, `src/farmbench/tools/registry-work-orders.ts`, `src/farmbench/engine/scheduler/work-orders.ts`).

**Reality:** `certificationEvidenceCorroborated` accepts field evidence only when a `complete` work order on that field has `order.dueDay === evidence.day && order.dueYearIndex === evidence.yearIndex`. `createOperationWorkOrder` — the shared creator for `plant_field`, `spray_field`, `harvest_field`, etc. — never passes `dueDay` or `dueYearIndex` to `createWorkOrder`, which defaults `dueDay: input.dueDay ?? null`. The scheduler only sets `dueYearIndex` when `dueDay !== null` and the order is overdue. `buildStartingState` starts with no work orders. Therefore no tool-created crop work order can ever match a valid evidence day/year.

**Impact:** for a crops-only farm, `log_certification_record` returns `VALIDATION_ERROR` for every field record, so `certificationRecordsComplete` is always false: the 6% `pollinator_friendly` premium is always withheld and the 15% annual audit can suspend the claim. (The herd branch can corroborate an unrelated husbandry procedure, which is a wrong-domain workaround, not a crop path.)

**Fix:** in `certificationEvidenceCorroborated`, date the evidence against the work order's actual completion tick instead of its unused due window:

```ts
import { clockAtTick } from './clock.ts';
// ...
return state.workOrders.some((order) => {
  if (order.fieldId !== fieldId || order.status !== 'complete') return false;
  const tick = order.lastProgressTick ?? order.createdTick;
  const at = clockAtTick(tick);
  return at.yearIndex === evidence.yearIndex && at.day === evidence.day;
});
```

Alternatively stamp `dueDay: state.clock.day, dueYearIndex: state.clock.yearIndex` on `createWorkOrder` from `createOperationWorkOrder` (weaker: multi-day operations would record the start day). Update the stale test (PF-08).

**Regression (positive):** complete a `spray_field` work order on a covered-crop field; call `log_certification_record` with `{fieldId, kind:'spray', day: <completion day>, yearIndex: 0}`; expect `OK`, `recordsComplete: true`, and a subsequent eligible sale pays 6%.
**Regression (negative):** call `log_certification_record` with a day that does not match any completed work order; expect `VALIDATION_ERROR` with state and `recordCount` unchanged.

## PF-02 — High: `reinstateCertification` drops persisted records

**Evidence:** `source-verified` (`src/farmbench/engine/certifications.ts:1068–1100`).

**Reality:** `reinstateCertification` reconstructs a fresh application object copying id, certificationId, status, startedAt, certifiedAt, expiresAt, acres, feeCents, recordCount, lastAuditYearIndex and `lastAuditPassed`, but **not** `records`. It also (intentionally) drops `suspendedUntilDay`/`suspendedUntilYearIndex`. After `reinstate_certification`, the persisted `records` array is empty while `recordCount` still shows the old count.

**Impact:** `certificationRecordsComplete` filters `application.records`, so every prior year's evidence is lost; the claim is incomplete for all years since `startedAt` and the premium stays withheld until every year is re-filed. `assertCertifications` does not check `recordCount === records.length`, so the state silently passes invariants.

**Fix:** preserve the record array when rebuilding the application, e.g. copy `records: application.records` (or spread `...application` before clearing only the suspension fields), and add a `recordCount === (records?.length ?? 0)` consistency check to `assertCertifications`.

**Regression (positive):** enrol → file a corroborated record → force suspension → `reinstate_certification` → assert `records` preserved, `recordsComplete` true, and a sale pays the premium.
**Regression (negative):** suspend with no records → reinstate → assert no synthetic records are created and `recordsComplete` remains false.

## PF-03 — Medium: habitat practice gate is self-attested

**Evidence:** `source-verified` (`src/farmbench/engine/certifications.ts:423–462`).

**Reality:** `certificationHabitatWorkRecorded` accepts an `operationsLog` entry whenever `filedByAgent` is true and `action` contains `habitat` on a covered-crop field. `file_log_entry` lets the agent write an arbitrary action string with no work order or verification.

**Fix:** remove the free-text `operationsLog` branch or require the action to be backed by a completed work order / an `ecosystemMarkets` record with a verified habitat practice. (Keep the `ecosystemMarkets` branch.)

**Regression (positive):** an `ecosystemMarkets` habitat record on a covered field allows enrolment.
**Regression (negative):** `file_log_entry("habitat")` alone still returns `FIELD_PRACTICE_INELIGIBLE`.

## PF-04 — Low: observation points at the wrong tool for suspended/applying claims

**Evidence:** `source-verified` (`src/farmbench/engine/observe-views.ts:2458`).

**Reality:** `enablingTool: recordsComplete ? 'get_certifications' : 'log_certification_record'`. `recordsComplete` is false for `suspended` and `applying` claims, so those states point at the record tool. `get_certifications` gates the same choice on derived status (`certified`), so the two surfaces disagree.

**Fix:** derive the tool from `certificationStatusFromState`: `suspended` → `reinstate_certification`; `certified` and incomplete → `log_certification_record`; otherwise `get_certifications`.

**Regression (positive):** suspended claim's observation credentials return `reinstate_certification`.
**Regression (negative):** certified claim with missing records still returns `log_certification_record`.

## PF-05 — Low: withheld-premium alert routes to enrolment

**Evidence:** `source-verified` (`src/farmbench/engine/observe-alerts.ts:5720`).

**Reality:** `CERTIFICATION_PREMIUM_WITHHELD: 'apply_certification'`. Applying again returns `ALREADY_ENROLLED`; the correct tool is `log_certification_record`.

**Fix:** change the mapping to `'log_certification_record'`.

**Regression (positive):** an alert derived from the withheld notice has `enablingTool === 'log_certification_record'`.
**Regression (negative):** a non-certification notice mapping is unchanged.

## PF-06 — Low: premium is flat, not habitat-scaled

**Evidence:** `source-verified` (catalog row: `premium_pct: 6`, `fee_cents_per_acre: 1000`, no habitat premium tier).

**Reality:** the "habitat-based" element is the enrolment practice gate; the sale premium is a flat 6% for every eligible unit. Nothing in the engine differentiates habitat size or quality.

**Fix:** either correct the design/description language ("habitat-practice-gated 6% premium") or add a habitat-scaled multiplier in the catalog and in `certificationPremiumPct` (out of scope unless product intent requires it).

**Regression (positive):** if scaling is added, a larger verified habitat pays a higher percentage.
**Regression (negative):** a claim without a verified habitat cannot select the scaled tier.

## PF-07 — Low: description advertises non-id names

**Evidence:** `source-verified` (`src/farmbench/tools/registry/certification.ts`, `apply_certification.description`).

**Reality:** it names `organic, organic_transitional, welfare, grass-fed, local/CSA, pollinator-friendly`; the catalog ids are `welfare_certified`, `grass_fed`, `local_csa`. Exact ids are the only accepted values.

**Fix:** advertise the exact ids from the catalog, or include an enum generated from the catalog.

**Regression (positive):** the schema description contains each catalog id.
**Regression (negative):** unknown ids still return `UNKNOWN_CERTIFICATION`.

## PF-08 — Low: stale tests

**Evidence:** `committed-artifact` (`tests/unit/admin-fixes-certification.test.ts:152-176`, `tests/unit/engine/labour-verification-apiary.test.ts:838-870`).

**Reality:** the first asserts `certificationEvidenceCorroborated` is true for a `fieldHistory` entry (current source only accepts a completed work order); the second files a record with only `applicationId` and expects the premium to resume (current source returns `VALIDATION_ERROR`). The tests contradict the current source.

**Fix:** update both tests to use a completed work order on the evidence day (after PF-01) and to assert the `VALIDATION_ERROR` path for evidence-free record calls.

**Regression (positive):** both updated tests pass on current source.
**Regression (negative):** an evidence-free record call is asserted to leave the claim incomplete.

## PF-09 — Low: reinstatement deadline ignores the stored suspension year

**Evidence:** `source-verified` (`src/farmbench/engine/observe-alerts.ts:974-989`).

**Reality:** the named deadline derives its year as `reinstatementDay < day ? yearIndex + 1 : yearIndex` and ignores `application.suspendedUntilYearIndex`. A 365-day suspension raised on day 10 is published with due date day 10 of the current year (due today) instead of day 10 of the next year.

**Fix:** use `application.suspendedUntilYearIndex ?? (suspendedUntilDay < day ? yearIndex + 1 : yearIndex)`.

**Regression (positive):** a suspension on day 10 publishes a deadline in yearIndex+1, day 10.
**Regression (negative):** a suspension that lapses in the same year keeps the current-year day.

## Implementation status (2026-12-31)

All nine findings are implemented and verified against current source.

| ID | Severity | Status | Files / symbols changed | Test / probe evidence | Intentional behavior change |
|---|---|---|---|---|---|
| PF-01 | Critical | Implemented and verified | `src/farmbench/engine/certifications.ts#certificationEvidenceCorroborated` (uses completed work order due date when present, otherwise `lastProgressTick ?? startedTick ?? createdTick` via `clockAtTick`, accepting work completed on or before the declared record day) | `tests/unit/entity-readiness/certifications-pollinator.test.ts` — "a tool-created-style work order with no dueDay corroborates its completion day" (OK, `recordsComplete: true`, 6% sale premium); "a record with no completed work order on the field is rejected" (`VALIDATION_ERROR`, state unchanged) | Field records can now reference completed work on or before the record day rather than requiring an exact `dueDay` match; a tool-created crop work order is corroborating evidence. |
| PF-02 | High | Implemented and verified | `src/farmbench/engine/certifications.ts#reinstateCertification` (preserves `records`, recomputes `lastAuditPassed`); `src/farmbench/engine/state/invariants-extra.ts#assertCertifications` (rejects `recordCount !== records.length` when `records` is present) | `certifications-pollinator.test.ts` — "records survive a suspension and reinstatement" (`records.length === 1`, `recordCount === 1`, complete); "invariants reject a recordCount that disagrees with records" (throws) | Reinstatement no longer erases filed evidence. |
| PF-03 | Medium | Implemented and verified | `src/farmbench/engine/certifications.ts#certificationHabitatWorkRecorded` (removed the free-text `operationsLog` branch; keeps the `ecosystemMarkets` habitat record branch) | `certifications-pollinator.test.ts` — `file_log_entry("habitat strip planting")` alone still yields `FIELD_PRACTICE_INELIGIBLE`; a verified `ecosystemMarkets` habitat record enrols successfully | Only persisted ecosystem-market habitat records satisfy the habitat practice gate. |
| PF-04 | Low | Implemented and verified | `src/farmbench/engine/observe-views.ts` (`credentials` slice `enablingTool`: `suspended → reinstate_certification`, `expired → apply_certification`, `certified && !recordsComplete → log_certification_record`, else `get_certifications`) | `certifications-pollinator.test.ts` — suspended claim reports `reinstate_certification` on `get_certifications` and observation; certified-incomplete claim reports `log_certification_record` | Observation and `get_certifications` agree on the next tool in every state. |
| PF-05 | Low | Implemented and verified | `src/farmbench/engine/observe-alerts.ts` (`CERTIFICATION_PREMIUM_WITHHELD: 'log_certification_record'`) | `certifications-pollinator.test.ts` — `noticeEnablingTool('CERTIFICATION_PREMIUM_WITHHELD') === 'log_certification_record'` | Withheld-premium alert now points at the record tool instead of re-applying. |
| PF-06 | Low | Implemented and verified | `src/farmbench/catalog/data/certifications/certifications.json` (pollinator_friendly description states practice-gated flat 6% premium, not a habitat-area-scaled tier) | `certifications-pollinator.test.ts` — catalog description states flat 6% and no habitat-area scaling | Documentation/language fix only; premium arithmetic unchanged (flat 6%, capped by the per-acre value ledger). |
| PF-07 | Low | Implemented and verified | `src/farmbench/tools/registry/certification.ts` (`apply_certification` description now lists exact catalog ids: `organic`, `organic_transitional`, `welfare_certified`, `grass_fed`, `local_csa`, `pollinator_friendly`) | `certifications-pollinator.test.ts` — description contains every catalog id; unknown id still returns `UNKNOWN_CERTIFICATION` | Tool description now advertises accepted ids. |
| PF-08 | Low | Implemented and verified | `tests/unit/admin-fixes-certification.test.ts` (completed work order evidence case), `tests/unit/engine/labour-verification-apiary.test.ts` (evidence-free records filing leaves the counter unchanged) | `bun test tests/unit/admin-fixes-certification.test.ts` — 9 pass; the two certification tests in `labour-verification-apiary.test.ts` pass | Tests now encode the current completed-work-order and evidence-required contract. |
| PF-09 | Low | Implemented and verified | `src/farmbench/engine/observe-alerts.ts` (reinstatement deadline uses `application.suspendedUntilYearIndex`/`suspendedUntilDay`) | `certifications-pollinator.test.ts` — a day-10 365-day suspension publishes year 1 day 10; a same-year suspension keeps year 0 day 20 | Reinstatement deadline no longer ignores the stored suspension year. |

### Verification commands run (2026-12-31)

- `bun test tests/unit/entity-readiness/certifications-pollinator.test.ts` — 14 pass, 0 fail.
- `bun test tests/unit/admin-fixes-certification.test.ts` — 9 pass, 0 fail.
- `bun test tests/unit/engine/labour-verification-apiary.test.ts` — 19 pass, 8 fail (the 8 failures are unrelated pre-existing verify-observation/one-off-chore/tick-reserve failures; the certification tests pass).
- `bun test tests/unit/entity-readiness/certifications-organic.test.ts tests/unit/entity-readiness/certifications-grass-fed.test.ts tests/unit/entity-readiness/local-csa-certification.test.ts` — 53 pass, 0 fail.
- `bun test tests/unit/final-finance-certification-programs.test.ts tests/unit/sales-readiness-certification-premium.test.ts` — 12 pass, 0 fail.
- `bunx biome check` on the touched source/test/catalog files — no errors (pre-existing style warnings only).
- `lat check` — the new `certifications-pollinator` section resolves; `lat check` still reports 265 pre-existing repo-wide errors unrelated to this report.

### Artifact note

`docs/reference/tools/certification.json` still carries the pre-fix `apply_certification` description text. It was not regenerated because `bun run api:manifest` is out of bounds for this task; regenerate it in the next manifest refresh. The catalog description change has no reference artifact occurrence.
