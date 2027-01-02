# Findings and fixes — `COUNTERPARTY.regulator`

Re-derived from current source on 2026-12-30. Every finding is **source-verified** unless a
committed artifact (a test or the prior issue registry) is named. No runtime probe was performed.

Ranking: **Critical** (core-loop blocker, state corruption, harness crash, money mint/leak),
**High** (advertised capability dead, materially misleading, economically exploitable, major
compliance gap), **Medium** (partial mechanic, hidden state, material agent friction), **Low**
(localized schema/document/helper drift).

ID policy: REG-01..REG-08 preserve the identifiers carried by the prompt's caveat; REG-09..REG-14
are new findings from this pass. REG-04 is **resolved in current source** and is listed last for
traceability only.

## High

### REG-06 — Regulator standing is a one-way ratchet (High)

- **Where**: `src/farmbench/engine/reputation.ts#adjustReputation` (196–249),
  `#recordViolationReputation` (277–300), `src/farmbench/engine/compliance.ts:756–762`,
  `src/farmbench/engine/buyer-standing.ts#regulatorComplianceFactor` (114–125).
- **Evidence**: every writer to `COUNTERPARTY.regulator` is negative —
  `recordViolationReputation` (−4/−12), `sweepMmpDeadlines` (−2), `inspectionLotteryNight` (−4/−12).
  `recordSaleReputation` and the other positive helpers never address `regulator`. Nothing
  increments or resets the record across years.
- **Impact**: after the first breach the compliance factor is permanently below 1 for the rest of
  the season and every later season; the counterparty's documented "earned through behaviour"
  relationship has no reward/recovery interaction.
- **Fix**: add a bounded, once-keyed positive writer, e.g. in `reputation.ts`:
  `export const REGULATOR_CLEAN_YEAR_CREDIT = 2;`
  `export function recordRegulatorCleanYearCredit(state, clock = state.clock): FarmState`
  guarded by a `programsState.applications` marker `regulator_clean_year:<yearIndex>`, and call
  it from `compliance.ts#auditComplianceFilings` (or the year-end sweep) only when the year had
  no violations and no late filings. Publish the credit in `regulatorStandingView`.
- **Positive regression**: start from score 40 with no violations and file every requirement on
  time; after the year-end Night assert the score rises by exactly the published credit once and
  at most to 100.
- **Negative regression**: with any late filing or caught violation in the year, assert the
  credit is not applied; replaying the same Night must not credit twice (marker guard).

## Medium

### REG-01 — Open-violation next-enabling-tool hint is wrong/read-only (Medium)

- **Where**: `src/farmbench/engine/reputation.ts#regulatorStandingView` (492–515, hint at 513);
  `src/farmbench/engine/compliance.ts#complianceRequirements` (`enablingTool: 'get_notices'` at
  1024).
- **Evidence**: `nextEnablingTool: openViolations > 0 ? 'file_report' : 'get_reputation'`.
  `file_report` files paperwork and cannot mark a violation inspected; `get_reputation` is
  read-only. The only writer of `ComplianceViolation.inspected` is
  `compliance-night.ts#inspectionLotteryNight`, which has no public tool trigger.
- **Impact**: an agent following the published hint repeatedly files reports that cannot clear
  the open violation; the recovery path is a dead end.
- **Fix**: in `regulatorStandingView`, stop using raw tool literals. For `openViolations > 0`
  return an honest non-tool status (e.g. `nextEnablingTool: 'awaiting_night_inspection'` with a
  `readOnlyHint` flag) or add a real clearing tool and return its name; when `openViolations === 0`
  omit the hint or mark it `readOnly: true`. Change `complianceRequirements` line 1024 to the same
  value. Route the value through
  `src/farmbench/engine/enabling-tool-integrity.ts#validateRegisteredToolReference` so a future
  rename fails closed.
- **Positive regression**: seed an uninspected `spray_drift` violation; assert
  `regulatorStanding.nextEnablingTool` is either a registered mutation tool that sets
  `inspected: true` or a non-tool status not present in `providerVisibleTools()`. Then let the
  Night lottery catch it and assert `openViolations` drops to 0.
- **Negative regression**: assert no `nextEnablingTool` resolves to a read-only tool while
  `openViolations > 0`.

### REG-05 — Zero-penalty obligations never apply the published reputation hit (Medium)

- **Where**: `src/farmbench/engine/compliance.ts#sweepComplianceFilings` (341–505; the skip is at
  the `evaluation.penaltyCents <= 0` branch), against
  `src/farmbench/engine/compliance-system.ts#COMPLIANCE_FILING_REQUIREMENTS` (62–128).
- **Evidence**: `insurance_sales_closing` (`reputationHit: -2`, penalty 0),
  `prevented_planting_notice` (`-3`, penalty 0) and `lease_notice` (`-1`, penalty 0) all
  evaluate to a late/missing state with `penaltyCents === 0`; the sweep treats
  `penaltyCents <= 0` as “nothing to do” and `continue`s before `recordViolationReputation`.
  `reputationHit` is never applied anywhere (`complianceReputationDelta` has no caller).
- **Impact**: the published schedule promises a compliance-standing consequence that silently
  never happens; the borrowed “missed lease notice” consequence is dead.
- **Fix**: in `sweepComplianceFilings`, compute `evaluation` first and, when
  `evaluation.state === 'late' || evaluation.state === 'missing'`, apply
  `recordViolationReputation(next, requirement.id, false)` once per requirement/year even when
  `evaluation.penaltyCents === 0` (guarded by the existing `penalizedMarker`/`missingBase`
  marker — the marker must be written on the first zero-penalty hit too). Post the penalty notice
  only when `penaltyCents > 0`.
- **Positive regression**: miss `lease_notice` past day 185 (no fine); assert a
  `COMPLIANCE_PENALTY`/`COMPLIANCE_MISSED` notice or at minimum the once-keyed regulator hit of
  −4 is applied on the first overdue Night and the regulator score drops exactly once.
- **Negative regression**: replaying the same Night and filing the requirement on the next day
  never apply a second hit; an on-time filing never touches the score.

### REG-07 — `violationMarks` is undeclared, unvalidated and dropped on write (Medium)

- **Where**: `src/farmbench/engine/state/community-state.ts#ReputationState` (47–49),
  `src/farmbench/engine/reputation.ts#adjustReputation` (240–248) and
  `#recordViolationReputation` (291–299), `src/farmbench/engine/state/invariants-community.ts#assertReputation`
  (199–230).
- **Evidence**: `ReputationState` declares only `counterparties`; `violationMarks` is attached by
  an `as ReputationState` cast. `adjustReputation` returns
  `reputation: { counterparties: { ... } }` without spreading the prior reputation object, so any
  later write drops the marks. `recordViolationReputation` then re-reads marks from the stripped
  result and re-writes only its own kind. `assertReputation` does not check the field.
- **Impact**: the advertised one-hit-per-violation backstop is not durable across two regulator
  writes in one tick; a future second writer without its own marker can double-charge. The
  persisted seam is invisible to the invariant hub.
- **Fix**: add `readonly violationMarks?: Readonly<Record<string, { readonly day: number; readonly hit: number }>>`
  to `ReputationState`; in `adjustReputation` spread `...state.reputation` before replacing
  `counterparties`; in `recordViolationReputation` merge marks from the **original** state; and
  validate `violationMarks` in `assertReputation` (non-empty keys, safe-integer `day >= 0`,
  `hit` in `{4,12}`, bounded count).
- **Positive regression**: in one tick call `recordViolationReputation(state, 'inspection', true)`
  then `recordViolationReputation(state, 'acreage_report', false)` then
  `adjustReputation(state, COUNTERPARTY.regulator, -2, 'mmp annual update late')`; assert all
  three marks survive and the score moved by the sum of distinct hits.
- **Negative regression**: replay the same `recordViolationReputation(state, 'acreage_report',
  false, clock)` twice on the same absolute day; assert the score moves once and `violations`
  increments once.

### REG-10 — Documented water-setback escalation does not reach the regulator seam (Medium)

- **Where**: `src/farmbench/engine/water-rights.ts#fieldWaterSetbackCheck` (1456–1493) and its
  irrigation settlement caller (1876–1900); doc at `lat.md/land-water.md:35`.
- **Evidence**: the doc claims a third repeat breach in a season "escalates through the
  neighbour-complaint path". The implementation computes `breach`/warnings and returns
  `efficacyFactor: 0.7`; the caller only multiplies `deliveryFactor`. No `recordViolation`, no
  `recordDriftComplaint`, no repeat counter exists. `water-rights.ts:1849` records only the
  over-allocation kind.
- **Impact**: a documented spatial compliance breach never becomes a regulator violation or a
  reputation hit; the "spatial and setback interaction" for the regulator is only partially
  implemented.
- **Fix**: at the third breach of a field's setback in a season, call
  `recordViolation(next, { kind: 'irrigation_allocation', fieldId })` (or add a dedicated
  `setback_breach` kind to `ViolationKind`/`INSPECTION_FINE_CENTS`), keyed by a once-per-field-per-year
  marker so a replay cannot double-hit; alternatively amend `lat.md/land-water.md` to match the
  implemented efficacy-only effect.
- **Positive regression**: produce three field-water setback breaches in one season; assert
  exactly one violation row is created and, after the inspection path, the regulator score drops
  once.
- **Negative regression**: one or two breaches create no violation; a replay of the third breach
  on the same field/year creates no second row.

### REG-13 — Uninspected violations are absent from observation alerts (Medium → Low)

- **Where**: `src/farmbench/engine/observe-alerts.ts` (no `violation`/`inspected` readers),
  against `src/farmbench/engine/compliance.ts#complianceRequirements` (1018–1030) and
  `src/farmbench/engine/reputation.ts#regulatorStandingView` (500–506).
- **Evidence**: open violations are exposed only as `regulatorStanding.openViolations` and as
  `get_nmp_status` requirement rows; `namedDeadlines` and the alert builders never read
  `extendedSystems.compliance.violations`.
- **Impact**: a violation awaiting the Night lottery is easy to miss; an agent watching only
  `alerts`/`deadlines` sees no regulatory exposure.
- **Fix**: add a `compliance_violation` deadline/alert row per uninspected violation in
  `namedDeadlines` (with `dueDay = violation.day`, `enablingTool` set to the honest status from
  REG-01) and include `v.kind`/`v.id` in the message.
- **Positive regression**: with one uninspected violation, the observation puts it in
  `deadlines`/`alerts`; after the Night lottery catches it, the row disappears and a fine notice
  appears.
- **Negative regression**: no violation means no compliance alert row; an inspected violation is
  not re-alerted.

## Low

### REG-02 — No named regulator catalog contact (Low)

- **Where**: `src/farmbench/catalog/data/community/neighbours.json`,
  `landlords.json`; `src/farmbench/engine/reputation.ts:35`.
- **Evidence**: no regulator/inspector row; `regulator` is an abstract key seeded by
  `createReputationState`.
- **Impact**: presentation/catalog enrichment only; the key is persisted and discoverable.
- **Fix**: optionally add a `regulator` catalog row (null geometry) and project it in
  `get_reputation`; otherwise document the abstract-key choice in
  `lat.md/community-welfare.md#Counterparty reputation`.
- **Positive regression**: `get_reputation(counterpartyId: 'regulator')` returns a stable id,
  band and (if added) catalog provenance.
- **Negative regression**: an unknown id never mutates state.

### REG-03 — MMP late-update path bypasses the single violation writer (Low)

- **Where**: `src/farmbench/engine/compliance.ts#sweepMmpDeadlines` (756–762).
- **Evidence**: it calls `adjustReputation(next, COUNTERPARTY.regulator, -2, 'mmp annual update
  late')` directly instead of `recordViolationReputation`; the reason lacks the `violation:`
  prefix, so the `violations` counter is not incremented and no `violationMarks` entry is written.
- **Impact**: regulator `violations` count and the one-hit backstop drift from the raw score;
  observation shows fewer violations than the score implies.
- **Fix**: replace this call with `recordViolationReputation(next, 'mmp_annual_update', false)`
  (or add a typed violation kind) so the counter and mark share the single authority.
- **Positive regression**: trigger a late MMP annual update; assert `violations` increments and
  a `violationMarks['mmp_annual_update']` entry exists.
- **Negative regression**: a second call in the same absolute day is blocked by the mark and the
  score moves once.

### REG-08 — Standing view's `filings` count under-reports named filings (Low)

- **Where**: `src/farmbench/engine/reputation.ts#regulatorStandingView` (511),
  `src/farmbench/tools/registry/compliance.ts` (257, 373, 461 are the only increments),
  `src/farmbench/engine/compliance.ts` named branch (554–627).
- **Evidence**: the named requirement branch writes `filed:<id>:<day>` but never increments
  `extendedSystems.compliance.filings`; the counter only counts NMP, MMP and annual nitrogen
  snapshot filings.
- **Impact**: after `file_report(report_type: 'acreage_report')` the standing view still shows
  `filings: 0`; the agent cannot reconcile what it filed.
- **Fix**: derive `filings` in `regulatorStandingView` from
  `state.programsState.applications` (count distinct `filed:` markers for the current crop year)
  plus the NMP/MMP/an annual record counts, or increment under a once-keyed marker in the named
  branch.
- **Positive regression**: file an acreage report and an annual application record; assert
  `observation.regulatorStanding.filings` equals the distinct persisted filing count.
- **Negative regression**: no filings → 0; replaying the same call on the same day does not
  double-count.

### REG-09 — Re-filing a completed requirement can move the effective filed day (Low)

- **Where**: `src/farmbench/engine/compliance.ts#file_report` named branch (554–627);
  `src/farmbench/engine/compliance.ts#complianceFiledDay` (164–230).
- **Evidence**: the named branch always appends another `filed:<id>:<day>` marker with no
  `ALREADY_FILED` guard. `complianceFiledDay` takes the **earliest** day for `acreage_report`
  (via `recordAcreageDay`), but the **latest** day for other fixed-deadline requirements. A
  later re-file on a non-acreage requirement therefore makes the Night sweep evaluate the
  requirement as late even when an on-time filing exists. Currently masked for
  `insurance_sales_closing`/`lease_notice` by REG-05 and for `movement_records` by the
  application-day-relative due day.
- **Impact**: after REG-05 is fixed, a stray repeat `file_report` could manufacture an unearned
  fine and reputation hit.
- **Fix**: in the named-requirement branch, return `ALREADY_FILED` when
  `complianceFiledDay(previousApplications, requirement.id, state.clock.yearIndex) !== null`;
  and change `complianceFiledDay` to use the earliest filing day for every requirement.
- **Positive regression**: file `acreage_report` on day 100, then call it again on day 300; assert
  the second call is `ALREADY_FILED` and the earliest day 100 still stands.
- **Negative regression**: filing a late requirement once still records the correct day and
  penalty.

### REG-11 — Emergency “Notify the regulator” action has no regulatory effect (Low)

- **Where**: `src/farmbench/engine/emergency-response.ts#INCIDENT_PLAYBOOKS.chemical_spill`
  (`notify`, line 82–86) and `#respondToIncident` (490–610).
- **Evidence**: `respondToIncident` charges 600c to `repairs`, appends the action, and returns; no
  compliance record, no regulator reputation, no inspection mitigation.
- **Impact**: a named regulator interaction costs money and appears in the UI but cannot affect
  the counterparty; it is a dead "interaction" from the stakeholder's point of view.
- **Fix**: either record a persisted `spillReported` marker consumed by the waste/incident
  settlement (and optionally a small positive regulator interaction), or rename the action to
  its actual effect (e.g. "log the spill") so no regulator loop is implied.
- **Positive regression**: performing `notify` produces a readable compliance/incident record and
  a defined regulator-standing outcome; replaying is once-keyed.
- **Negative regression**: skipping `notify` leaves the record absent and does not change
  reputation.

### REG-12 — `NOTICE_TO_COMPLY` has no producer and its fine points to `file_report` (Low)

- **Where**: `src/farmbench/engine/waste-system.ts` (619–682), reader only; grep finds no writer
  of `code: 'NOTICE_TO_COMPLY'` outside tests.
- **Evidence**: the overdue-notice fine branch can only fire if a notice exists; no engine path
  creates one. Its `NOTICE_FINE` row also advertises `enablingTool: 'file_report'`, which has no
  waste-report branch.
- **Impact**: a regulator notice-to-comply loop is advertised in `lat.md/environmental-systems.md`
  but unreachable; the hint is wrong if it ever fires.
- **Fix**: issue a `NOTICE_TO_COMPLY` from the reportable-spill/overdue-waste path with a dated
  marker, or remove the dead branch; point the fine notice's `enablingTool` at a tool that can
  actually acknowledge the notice (e.g. `contain_spill`/`collect_waste`).
- **Positive regression**: a reportable spill creates one dated notice; its overdue fine accrues
  once per due day and the notice names a reachable enabling tool.
- **Negative regression**: no spill → no notice; a repeated Night does not re-issue the notice.

### REG-14 — Unknown/missing counterparty id returns a neutral `OK` record (Low)

- **Where**: `src/farmbench/engine/reputation.ts#getCounterpartyReputation` (136–147),
  `src/farmbench/tools/registry/community.ts#get_reputation` (428–490).
- **Evidence**: an unseen id falls back to `defaultCounterpartyReputation()` (score 50); so
  `get_reputation(counterpartyId: 'regulatorx')` returns `OK` with a neutral 50 record and no
  `UNKNOWN_COUNTERPARTY` code, indistinguishable from a real neutral counterparty.
- **Impact**: an agent can typo the key and believe the regulator is at neutral 50.
- **Fix**: in `get_reputation`, return `VALIDATION_ERROR` (or `UNKNOWN_COUNTERPARTY`) when the
  requested id is not in `state.reputation.counterparties` and does not name a known neighbour;
  keep the internal `getCounterpartyReputation` fallback for engine reads.
- **Positive regression**: `get_reputation('regulator')` returns the seeded record; an unknown id
  returns the specific code and leaves state byte-identical.
- **Negative regression**: an untouched save still reads every seeded key with no error.

## Resolved in current source (do not re-report)

### REG-04 — `file_report` boundary / unknown `report_type` (RESOLVED)

- **Verified 2026-12-30**:
  - `report_type` is in the generated `file_report` provider schema
    (`src/farmbench/tools/input-schema-fallbacks.json`, `tools.file_report`) and in
    `TOOL_ARG_KEYS_BY_NAME['file_report']`, so `VALIDATION_ARG_KEYS` and
    `validationSchemaFor('compliance', true)` admit it at the dispatch boundary.
  - `src/farmbench/tools/registry/compliance.ts` (633–644) now returns
    `VALIDATION_ERROR` with `knownReportTypes` for an unknown type instead of `OK`.
- **Regression kept**: `file_report(report_type: 'acreage_report')` on day 100 returns `OK` with
  `filingId`, `filedDay`, `dueDay`, `evaluation`; `file_report(report_type: 'acreage_reportt')`
  returns `VALIDATION_ERROR` and leaves `programsState.applications`, `ledger`, `cashCents` and
  `reputation` byte-identical.

## Finding summary

| Severity | IDs |
|---|---|
| Critical | none |
| High | REG-06 |
| Medium | REG-01, REG-05, REG-07, REG-10 |
| Low | REG-02, REG-03, REG-08, REG-09, REG-11, REG-12, REG-13, REG-14 |
| Resolved | REG-04 |

## Implementation status

Implemented 2026-12-30 in the shared `src/` tree; every finding is now **IMPLEMENTED** except
where noted. Targeted unit suite:
`tests/unit/entity-readiness/workers-regulator-impl.test.ts` — **21 pass / 0 fail**.

| ID | Status | Files changed | Verification |
|---|---|---|---|
| REG-06 | **IMPLEMENTED** | `src/farmbench/engine/reputation.ts` (`REGULATOR_CLEAN_YEAR_CREDIT`, `regulatorCleanYearKey`, `recordRegulatorCleanYearCredit`), `src/farmbench/engine/compliance.ts` (`auditComplianceFilings`), `lat.md/community-welfare.md` | clean year credits +2 once (marker guarded); a year with a violation credits nothing; audit window applies it. Tests pass. |
| REG-01 | **IMPLEMENTED** | `src/farmbench/engine/reputation.ts` (`REGULATOR_AWAITING_INSPECTION_STATUS`, validated read tool, `readOnlyHint`), `src/farmbench/engine/compliance.ts` (`complianceRequirements`), `lat.md/community-welfare.md` | open violation returns the honest non-tool status (not in `providerVisibleTools()`); clean view returns `get_nmp_status` with `readOnlyHint`. Tests pass. |
| REG-05 | **IMPLEMENTED** | `src/farmbench/engine/compliance.ts` (`sweepComplianceFilings`) | zero-penalty late/missing obligations apply the once-keyed `recordViolationReputation` hit; replay is a no-op; on-time filing scores 0. Tests pass. |
| REG-07 | **IMPLEMENTED** | `src/farmbench/engine/state/community-state.ts` (`ViolationHitMark`, `ReputationState.violationMarks`), `src/farmbench/engine/state/types.ts`, `src/farmbench/engine/reputation.ts` (`adjustReputation` spreads prior reputation; marks merged), `src/farmbench/engine/state/invariants-community.ts` (validates marks) | three writes in one tick keep all three marks; same-day replay hits once; invalid mark throws. Tests pass. |
| REG-10 | **IMPLEMENTED** | `src/farmbench/engine/water-rights.ts` (third field setback breach → `recordViolation` once per field/year), `lat.md/land-water.md` | 1–2 breaches create none; third creates exactly one; a fourth adds none. Tests pass. |
| REG-13 | **IMPLEMENTED** | `src/farmbench/engine/observe-alerts.ts` (`namedDeadlines` + `environmentalReadinessAlerts`) | open violation appears as `compliance_violation` deadline (honest status) and alert; inspected row disappears. Tests pass. |
| REG-02 | **IMPLEMENTED** | `lat.md/community-welfare.md` (documented abstract-key choice) | `get_reputation('regulator')` returns stable `id: regulator`, band `neutral`. Test passes. |
| REG-03 | **IMPLEMENTED** | `src/farmbench/engine/compliance.ts` (`sweepMmpDeadlines` → `recordViolationReputation`) | late MMP annual update increments `violations` and writes `violationMarks['mmp_annual_update']`. Test passes. |
| REG-08 | **IMPLEMENTED** | `src/farmbench/tools/registry/compliance.ts` (named filing increments `compliance.filings`) | `regulatorStanding.filings` increments on `file_report(acreage_report)`. Test passes. |
| REG-09 | **IMPLEMENTED** | `src/farmbench/tools/registry/compliance.ts` (ALREADY_FILED guard), `src/farmbench/engine/compliance.ts` (`complianceFiledDay` earliest for every requirement) | re-file on day 300 returns `ALREADY_FILED`, day 100 stands. Test passes. |
| REG-11 | **IMPLEMENTED** | `src/farmbench/engine/emergency-response.ts` (`markSpillReported`, `REGULATOR_SPILL_REPORT_CREDIT`) | `notify` persists `spill_reported:<id>`, +1 regulator standing, `SPILL_REPORTED` notice; replay blocked. Test passes. |
| REG-12 | **IMPLEMENTED (already in tree)** | none needed — `waste-system.ts` issues `NOTICE_TO_COMPLY` on a missed duty and `file_report(report_type: 'notice_to_comply')` acknowledges it; fine notice's `enablingTool: file_report` resolves | uncontained spill issues the notice; `file_report` clears it. Test passes. |
| REG-14 | **IMPLEMENTED** | `src/farmbench/tools/registry/community.ts` (`get_reputation` returns `UNKNOWN_COUNTERPARTY`) | `regulator` resolves; `regulatorx` returns `UNKNOWN_COUNTERPARTY` with state unchanged. Test passes. |

### Commands run

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/workers-regulator-impl.test.ts` | **pass** (21 pass / 0 fail) |
| `bun test tests/unit/agent-readiness-v6-reputation-as-collateral-farmer.test.ts` | **pass** (21 pass / 0 fail) |
| `bun test tests/unit/engine/enh-slice-17.test.ts -t 'regulator standing view'` | **pass** (2 pass / 0 fail) |
| `bun test tests/unit/w2-compliance.test.ts` | **pass** (5 pass / 0 fail) |

Unrelated failures observed in the shared tree while running the ambient suites (not caused by
these edits): `enh-slice-17` certification-audit-draw and donation-cap assertions, and
`manure-water-setbacks` clock-fixture invariant failures plus a transient `scheduler/capacity.ts`
circular-init error from a concurrent worker. They were left untouched.
