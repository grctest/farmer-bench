# Stage 2 — Enrolment and eligibility

**Stage verdict: Partially functional.** Enrolment is state-gated for crops/history and
prior enrolment, and every rejection is non-destructive, but the enrolled acre count is
bounded by the farm's *total* field acres rather than the eligible-crop acreage that the
practice gate checks (CER-23).

## What the stage must prove

1. `ORGANIC_TRANSITIONAL_DEFINITION` is the only organic id reachable inside one run.
2. Enrolment is gated by state: acres, crops, history, prior enrolment.
3. It charges the published fee and records dated status once.
4. A rejected application posts nothing.

## Evidence matrix

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `apply_certification` (order 75, `certification`, phase `M/A/E`) with `certification`/`certification_id`/`program`, `acres`, `confirm` | source-verified + committed-artifact | pass |
| Reachable | No availability predicate; called from the opening state; only `organic_transitional` has `transition_years: 0` in the organic category | source-verified | pass |
| Executed | Handler validates definition, prior application, acres, reachability, practice, cash, then posts and appends | source-verified | pass |
| Effective | Fee = `round(fee_cents_per_acre × acres)`; application stores `startedAt`, `certifiedAt`, `acres`, `feeCents` | source-verified | pass |
| Observable | `OK` returns `applicationId`, `certificationId`, `feeCents`, `transitionYears`, `daysRemaining`, `premiumPct`, `annualRecordRequirement`, `expectedRecords`; `get_certifications` then lists the application | source-verified | pass |
| Settled | One balanced `marketing` debit / `cash` credit; `finance.cashCents` re-derived from the ledger; `assertCertifications` validates the record | source-verified | pass |
| Rejected is non-destructive | Every rejection branch returns the input `state` unchanged | source-verified | pass |
| Gated on eligible acres | Only `acres <= sum(field.acres)`; the practice gate checks a *different* eligible-crop set | source-verified | **fail → CER-23** |

## Full trace

1. **Tool and exact schema.** `src/farmbench/tools/registry/certification.ts#certificationToolEntries`,
   entry `apply_certification` (order 75, domain `certification`, action
   `apply_certification`, phase `M/A/E`). Hand-written `inputSchema`:
   `certification`, `certificationId`, `certification_id`, `program`, `acres`
   (`number`, exclusiveMinimum 0), `confirm` (boolean), `answers` (object), `notes`
   (string), `additionalProperties: false`. The committed artifact
   `docs/reference/tools/certification.json` shows the collapsed provider form
   (`certification`, `certification_id`, `program`, `acres`, `confirm`, `answers`, `notes`).
   *Class: source-verified + committed-artifact.*
2. **Registration/availability.** One entry in `TOOL_REGISTRY`; `TOOL_BY_NAME` throws on a
   duplicate; no placeholder flag; no `available`/`prerequisite` gate; phase `M/A/E`.
   *Class: source-verified.*
3. **Handler.** `src/farmbench/tools/registry/certification.ts` `apply_certification.invoke`
   (lines 103-252):
   - resolves `certificationId` from the four aliases (`stringArgAny`);
   - `definitionsFrom(context)` = `certificationsWithTransitional(catalog.certifications)`;
     unknown id → `UNKNOWN_CERTIFICATION`, state unchanged;
   - prior enrolment: any application with the same `certificationId` whose derived
     `certificationStatus` is not `expired` → `ALREADY_ENROLLED`, state unchanged;
   - `totalAcres = sum(state.fields.acres)`; `acres` defaults to it; rejects non-finite,
     `<= 0` or `> totalAcres + 1e-9` with `VALIDATION_ERROR`;
   - `createCertificationApplication({id: CERT-<year>-<day>-<n>, definition, clock, acres})`;
   - unreachable transition without `confirm: true` → `CONFIRM_REQUIRED` (never fires for
     the zero-transition profile);
   - `certificationPracticeReady(definition, state)` → `FIELD_PRACTICE_INELIGIBLE` with a
     reason;
   - `state.finance.cashCents < application.feeCents` → `INSUFFICIENT_FUNDS` naming
     `borrow_operating_line`;
   - posts `postLedgerEntry` (marketing debit, cash credit), rebuilds
     `finance.cashCents = accountBalanceCents(ledger, 'cash')`, appends the application to
     `extendedSystems.certifications.applications`, returns `OK`.
   *Class: source-verified.*
4. **Engine gating.** `src/farmbench/engine/certifications.ts#certificationPracticeReady`
   (lines 441-524): for a non-welfare/non-grass-fed/non-pollinator category (organic), it
   computes `coveredCrops = definition.crop_ids.includes('*') ? keys(baseAcres) :
   definition.crop_ids`, then `hasCommodity` from (a) `programs.baseAcres[crop] > 0`, or
   (b) a field `cropStand` whose `marketCrop(cropId)` is in `coveredCrops`, or (c) a
   `fieldHistory` entry whose `marketCrop(cropId)` is in `coveredCrops`. If none →
   `{ready:false, reason:'certification requires acreage of an eligible crop'}`.
   *Class: source-verified.*
5. **Acres vs eligible acres.** The handler's upper bound is `sum(state.fields.acres)`.
   `certificationPracticeReady` proves only that *some* eligible crop exists; it does not
   report or bound eligible acres. An agent may therefore enrol all 40 opening acres while
   only 20 corn + 16 soybean + 4 winter-wheat base acres exist, or enrol acres of fields
   planted to crops outside the definition's list. See CER-23.
   *Class: source-verified.*
6. **Published fee.** `createCertificationApplication` (lines 851-888) computes
   `feeCents = round(1500 × acres)`, rejects non-finite/non-positive acres and unsafe cents
   with `RangeError`, and stores `acres`, `feeCents`, `recordCount: 0`, `records: []`.
   On the canonical opening (40 acres) the fee is 60,000¢; a 10-acre enrolment is 15,000¢.
   *Class: source-verified (source-derived arithmetic).*
7. **Dated status once.** `startedAt` is the invocation clock; `certifiedAt` is
   `startedAt + 0` for this profile, and the stored `status` is `certified`. There is no
   second writer of an application's `startedAt`. The prior-enrolment check prevents a
   second application for the same certification while the first is not expired.
   *Class: source-verified.*
8. **Scheduler/Night.** None for enrolment; it is a synchronous tool mutation. The Night
   audit is a later stage.
9. **Persisted state and invariants.** `CertificationApplicationState`
   (`src/farmbench/engine/state/compliance-state.ts` lines 18-36) carries id,
   certificationId, status, startedAt, certifiedAt?, expiresAt?, acres, feeCents,
   recordCount, records?, audit fields, suspension bounds.
   `src/farmbench/engine/state/invariants-extra.ts#assertCertifications` validates id
   uniqueness, status enum, positive acres, safe fee, non-negative record count, clock
   bounds and record shape; the dispatcher runs `assertStateInvariants` on the returned
   state (`src/farmbench/runner/dispatcher.ts` line 1620), and an invariant failure becomes
   `VALIDATION_ERROR` / `INVARIANT_VIOLATION`, not a committed state.
   *Class: source-verified.*
10. **Observation/alert.** `get_certifications` lists the application after enrolment with
    derived status, `daysRemaining`, `premiumPct`, `unreachableThisRun`, `recordCount`,
    `expectedRecords`, `recordsComplete`, audit history, `auditSchedule` and `enablingTool`.
    `src/farmbench/engine/observe-alerts.ts#namedDeadlines` adds a `transition_completion`
    row for `organic_transitional` at `certifiedAt` (see CER-21) and
    `src/farmbench/tools/registry/finance.ts#upcomingNamedDeadlines` adds a
    `certification_expiry` row at `certifiedAt + 365` (see CER-07).
    *Class: source-verified.*
11. **Ledger/NAV settlement.** One posting: marketing debit / cash credit of `feeCents`.
    No receivable. On the holding basis `src/farmbench/engine/scoring.ts#navCore` adds
    `+feeCents` for a certified application (`certificationNavCents`, lines 861-870), so the
    fee is cash-neutral in holding NAV and zero in the forced basis (haircut 0); a suspended
    application contributes `−feeCents`. See CER-27. *Class: source-verified.*

## Findings

- **CER-23 (Medium):** enrolled acres are bounded by total field acres, not by
  eligible-crop acreage. Exact fix and regressions in `findings-and-fixes.md`.

No other stage-2 defect: duplicate enrolment is refused, the fee is the published per-acre
amount, status is dated once, and every rejection (unknown id, duplicate, bad acres,
unreachable, ineligible practice, insufficient cash) returns the original state object.
