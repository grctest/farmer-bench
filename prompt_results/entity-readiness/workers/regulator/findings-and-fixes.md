# Findings and fixes — `COUNTERPARTY.regulator`

Severity ranking: **Critical** (core-loop blocker, state corruption, harness crash, money mint),
**High** (advertised capability dead, materially misleading, economically exploitable, major
compliance gap), **Medium** (partial mechanic, hidden state, material agent friction), **Low**
(localized schema/document/helper drift). No Critical finding was found in this audit.

All evidence below is **source-verified** against the current tree unless marked otherwise.

---

## REG-01 — Open-violation next-enabling-tool hint is wrong/read-only (High)

- **Evidence:** `src/farmbench/engine/reputation.ts#regulatorStandingView` (492–515) returns
  `nextEnablingTool: openViolations > 0 ? 'file_report' : 'get_reputation'` (513). `file_report`
  files compliance paperwork (`src/farmbench/tools/registry/compliance.ts:479–693`) and does not
  inspect a violation; `get_reputation` is a read-only tool (`registry.ts#isReadTool` at 330–335;
  handler returns unchanged state at `community.ts:449–483`). `compliance.ts#complianceRequirements`
  (960–970) likewise emits `enablingTool: 'get_notices'` (read-only) for `inspection:<kind>` rows.
  The only writer of `ComplianceViolation.inspected` is the seeded Night lottery
  (`src/farmbench/engine/finance/compliance-night.ts#inspectionLotteryNight:36–55, 93`), which has
  no public tool trigger. Filing misses never create a `ComplianceViolation` row at all, so an
  open violation is not a filing that `file_report` can clear.
- **Impact:** an agent following the disclosed hint repeatedly files reports with no effect and
  cannot deliberately clear an open violation — materially misleading recovery guidance. The
  hint is a raw literal and is not passed through `noticeEnablingTool` /
  `validateRegisteredToolReference` (compare `observe-views.ts:5186, 4569`).
- **Exact fix:**
  1. In `src/farmbench/engine/reputation.ts#regulatorStandingView`, replace the literal at line 513
     with a published, semantically correct disclosure: for `openViolations > 0` return
     `'wait_for_night_inspection'` (a non-tool status string) or, if a trigger is added, the new
     registered tool name; otherwise omit `nextEnablingTool` (or return `'get_reputation'` only as
     a *read* hint with an explicit `readOnly: true` field so it is not mistaken for recovery).
  2. In `src/farmbench/engine/compliance.ts#complianceRequirements`, change the inspection-row
     `enablingTool` at line 966 from `'get_notices'` to the same honest disclosure, and add an
     `awaiting` status note that resolution is Night-automatic.
  3. Route the field through `src/farmbench/engine/enabling-tool-integrity.ts#validateRegisteredToolReference`
     (or `observe-views.ts#noticeEnablingTool`) before publishing, so a future rename fails closed.
- **Positive regression:** seed a state with one uninspected `spray_stop_breach` violation; assert
  `observation.regulatorStanding.openViolations === 1` and that `nextEnablingTool` is either a
  *registered mutation tool that actually sets `inspected: true`* or a non-tool status string that
  is not in `providerVisibleTools()`. Then run the Night lottery and assert `openViolations` drops
  to 0 and the hint clears.
- **Negative regression:** assert no observation field with a `nextEnablingTool` key resolves to a
  read-only tool while `openViolations > 0`; assert `get_notices`/`get_reputation` never appear as
  an enabling tool for an inspection row after the fix.

---

## REG-02 — Regulator standing is a one-way ratchet (High)

- **Evidence:** grep of `COUNTERPARTY.regulator` in `src/` finds only two write sites:
  `src/farmbench/engine/reputation.ts#recordViolationReputation` (277–300, negative hit) and
  `src/farmbench/engine/compliance.ts#sweepMmpDeadlines` (700–705, `adjustReputation(..., -2, ...)`).
  `inspectionLotteryNight` adds further negative hits via `recordViolationReputation`
  (`compliance-night.ts:107`). No positive delta is ever written for the regulator key; `state.reputation`
  is never reset on a new year. `DEFAULT_REPUTATION_SCORE = 50` (`reputation.ts:65`) is only the
  opening value.
- **Impact:** after any violation, `regulatorComplianceFactor` stays below 1 for the rest of the run
  (and across years), so every sale is permanently discounted. The advertised "reputation is
  earned through behavior" relationship has no recovery interaction for this counterparty.
- **Exact fix:** in `src/farmbench/engine/reputation.ts`, add a published, once-keyed positive writer,
  e.g. `export const REGULATOR_CLEAN_FILING_CREDIT = 2;` and
  `export function recordRegulatorComplianceCredit(state, reason, clock = state.clock): FarmState`
  that calls `adjustReputation(state, COUNTERPARTY.regulator, +REGULATOR_CLEAN_FILING_CREDIT, reason, clock)`
  guarded by a `programsState.applications` marker `regulator_credit:<yearIndex>` so it fires at most
  once per year. Call it from `src/farmbench/engine/compliance.ts#sweepComplianceFilings` only when
  no requirement was penalized that year, and from `auditComplianceFilings` on a matching audit.
  Publish the credit in `regulatorStandingView` (e.g. `lastReason` already reflects it) and document
  it in `lat.md/community-welfare.md` (docs change is a follow-up, not part of this audit).
- **Positive regression:** two-year state with all filings on time; after each Night sweep assert
  regulator score rises by exactly the published credit once per year and never above 100; assert
  `regulatorComplianceFactor` returns to 1.0 when score returns to 50.
- **Negative regression:** a year with any late/missed filing or MMP hit; assert no credit is applied
  and the score strictly decreases; assert replaying the same Night a second time does not apply a
  second credit (marker guard).

---

## REG-04 — `file_report` unknown `report_type` returns `OK` with no mutation (High)

- **Evidence:** `src/farmbench/tools/registry/compliance.ts#file_report.invoke`. After the named
  requirement branch returns for every known id (554–627), the block at 629–690 re-runs the
  identical `COMPLIANCE_FILING_REQUIREMENTS.find(...)` at line 630, so `penaltyRequirement` is
  always `undefined`, `penalty` is always 0, and lines 645–653 return `code: 'OK'`,
  `penaltyCents: 0`, unchanged `state`. The advertised "File a report and **return any penalty**"
  branch (`postLedgerEntry` at 666–690) is unreachable. Boundary admission of `report_type` is
  **resolved**: `registry.ts#fallbackInputSchema`/`#mutationToolArgKeys` keep the key (the
  description names it), `VALIDATION_ARG_KEYS` (638–653) includes it, `TOOL_ARG_ALIASES` does not
  collapse it, and committed `docs/reference/tools/compliance.json:285` lists it. The remaining
  defect is the silent success, not parameter admission.
- **Impact:** an agent can call `file_report` with a misspelled or invented type, see `OK`, and
  reasonably believe a filing was made when no state changed.
- **Exact fix:** in `src/farmbench/tools/registry/compliance.ts#file_report.invoke`, replace the
  final `if (penalty === 0) return { state, code: 'OK', ... }` (645–653) with a typed rejection:
  `return { state, code: 'VALIDATION_ERROR', data: { reportType, reason: 'UNKNOWN_REPORT_TYPE',
  allowedReportTypes: [...COMPLIANCE_FILING_REQUIREMENTS.map(r => r.id), 'nmp',
  'application_records', 'mmp', 'mmp_annual_update', 'mmp_initial', 'construction_review'],
  ignoredArgs } }`. Delete the unreachable ledger branch (629–690) or make it reachable by
  looking up a *different* published penalty schedule (e.g. a caller-independent late-fee table),
  never by re-running the same predicate. Register `UNKNOWN_REPORT_TYPE` in
  `src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODES`/`#DOMAIN_REJECTION_CODES` if emitted as a
  distinct code.
- **Positive regression:** `file_report(report_type='acreage_report')` on day 100 returns `OK` with
  `filingId`, `filedDay`, `dueDay`, `evaluation`, and appends `filed:acreage_report:100`.
- **Negative regression:** `file_report(report_type='acreage_reportt')` returns
  `VALIDATION_ERROR` with `allowedReportTypes`, leaves `programsState.applications`, `ledger`,
  `cashCents` and `reputation` byte-identical, and is classified as `rejected` (non-harness).

---

## REG-03 — `adjustReputation` drops `violationMarks` (Medium)

- **Evidence:** `src/farmbench/engine/reputation.ts#adjustReputation` returns
  `reputation: { counterparties: { ...(state.reputation?.counterparties ?? {}), [id]: next } }`
  (240–248), replacing the whole `reputation` object and discarding any non-`counterparties`
  field, notably the `violationMarks` recorded by `#recordViolationReputation` (291–299). That
  helper rebuilds marks only from `charged.reputation` (which no longer has them), so it keeps only
  the current kind. Night order confirms the loss: `finance-system.ts:175` writes an `inspection`
  mark, then `settlementSweepsNight` at 183 runs `sweepComplianceFilings` (`compliance.ts:440`),
  `auditComplianceFilings` (560) and `sweepMmpDeadlines` (700) — each strips and rewrites marks,
  the last leaving none.
- **Impact:** the advertised one-hit-per-violation backstop (`reputation.ts:47–49, 209–224`) does
  not persist across multiple regulator writes in a tick; only the year-scoped `apps` markers in
  `compliance.ts` prevent double-posting today. A future second writer without its own marker can
  double-charge the regulator score.
- **Exact fix:** in `reputation.ts#adjustReputation`, spread the existing reputation object:
  `reputation: { ...(state.reputation ?? {}), counterparties: { ...(state.reputation?.counterparties ?? {}), [counterpartyId]: next } }`.
  In `#recordViolationReputation`, merge marks from the *original* state instead of the stripped
  result: `violationMarks: { ...((state.reputation as ReputationWithViolationMarks | undefined)?.violationMarks ?? {}), [violationKind]: { day, hit } }`.
  Add `violationMarks` to the `ReputationState` type in
  `src/farmbench/engine/state/community-state.ts` and validate it in
  `src/farmbench/engine/state/invariants-community.ts#assertReputation` (bounded map, safe-integer
  day/hit) so the seam is explicit rather than a cast.
- **Positive regression:** in one tick, call `recordViolationReputation(state, 'inspection', true)`
  then `recordViolationReputation(state2, 'acreage_report', false)` then
  `adjustReputation(state3, COUNTERPARTY.regulator, -2, 'mmp annual update late')`; assert
  `state.reputation.violationMarks` still contains all three keys and the score moved by the sum of
  the distinct hits.
- **Negative regression:** replay the same `recordViolationReputation(state, 'acreage_report', false, clock)`
  twice on the same absolute day; assert the score changes once and `violations` increments once
  (dedup backstop restored).

---

## REG-05 — Standing view `filings` count under-reports named filings (Medium)

- **Evidence:** `reputation.ts#regulatorStandingView` reports `filings: compliance?.filings ?? 0`
  (511). `state.extendedSystems.compliance.filings` is incremented only in
  `src/farmbench/tools/registry/compliance.ts` for NMP (257), application records (373) and MMP
  (461). The named-requirement branch (`file_report` 554–627) appends `filed:<id>:<day>` but never
  increments `filings`.
- **Impact:** after a successful `file_report(report_type='acreage_report')`, the regulator
  standing view can still show `filings: 0`, so an agent cannot reconcile filings it made against
  the disclosure.
- **Exact fix:** either (a) in `compliance.ts#file_report.invoke` named-requirement branch (around
  line 611), set `extendedSystems.compliance.filings: (existing?.filings ?? 0) + 1` under a
  once-per-requirement-per-day marker in `programsState.applications`, or (b) change
  `regulatorStandingView` to compute the count from `state.programsState.applications.filter(k => k.startsWith('filed:'))`
  (year-scoped via `complianceFiledDay`) instead of the partial counter. Prefer (b) because it
  derives from the persisted truth the sweeper already uses.
- **Positive regression:** file `acreage_report` on day 100 and `application_records` on day 120;
  assert `observation.regulatorStanding.filings === 2` and equals the number of distinct year/date
  filing markers.
- **Negative regression:** with no filings, `filings === 0`; replaying the same filing on the same
  day does not double the count.

---

## REG-07 — Water-setback/drift escalation does not reach the regulator violation seam (Medium)

- **Evidence:** `lat.md/land-water.md:35` documents `src/farmbench/engine/water-rights.ts#fieldWaterSetbackCheck`
  third repeat breach escalating "through the neighbour-complaint path"; spray drift complaints go
  through `community.ts#recordDriftComplaint` (neighbour standing). Grep shows no
  `recordViolationReputation` caller in `water-rights.ts` or `community.ts`; the only spatial-ish
  regulator path is `compliance.ts#recordSprayStopBreachViolations` (878–899) → Night inspection →
  `recordViolationReputation`.
- **Impact:** the documented spatial consequence of repeated setback/drift breaches changes
  neighbour standing but not regulator standing, so "spatial and setback interaction with the
  regulator" is only partially implemented. Scope is kept to regulator-facing effects; the
  neighbour mechanics themselves are out of scope.
- **Exact fix:** in `src/farmbench/engine/water-rights.ts`, when a third repeat setback breach is
  detected in a season, call `recordViolationReputation(state, 'irrigation_allocation', false, clock)`
  in addition to the neighbour-complaint escalation, keyed by a once-per-field-per-year marker so a
  replay cannot double-hit. For drift, optionally route the severe (`SPRAY_DRIFT_RISK_TOLERANCE`
  exceeding) branch through `recordViolationReputation(state, 'spray_drift', true, clock)` with the
  same once-key. Ensure `INSPECTION_FINE_CENTS` and `ViolationKind` already contain the kind (they do).
- **Positive regression:** produce three field-water setback breaches in one season; assert
  regulator score drops by 4 exactly once and a `spray_drift`/`irrigation_allocation` violation row
  exists for the Night lottery.
- **Negative regression:** re-running the breach check on the same field/year does not produce a
  second regulator hit; one or two breaches do not touch regulator score.

---

## REG-06 — No named regulator catalog contact (Low)

- **Evidence:** `src/farmbench/catalog/data/community/neighbours.json` and `landlords.json` contain
  no regulator/inspector row; `COUNTERPARTY.regulator` (`reputation.ts:35`) is an abstract key only.
  Prior REG-A1 recorded the same.
- **Impact:** low; the key is persisted and discoverable through `get_reputation`, so this is a
  presentation/catalog enrichment gap, not a loop defect.
- **Exact fix:** optionally add a `regulator` kind row to `neighbours.json` with
  `distance_km`/`bearing` nulls and a `counterparty_id` of `regulator`, and teach
  `community.ts#counterpartyKindForNeighbour`/`get_reputation` to project it. If deliberately kept
  abstract, document that choice in `lat.md/community-welfare.md#Counterparty reputation`.
- **Positive regression:** `get_reputation(counterparty_id='regulator')` returns a stable id, band
  and (if added) catalog provenance.
- **Negative regression:** an unknown id still returns a neutral default record without mutating
  state (`getCounterpartyReputation` fallback).

---

## REG-08 — `ComplianceViolation.kind` type union omits four live kinds (Low)

- **Evidence:** `src/farmbench/engine/state/compliance-state.ts#ComplianceViolation.kind` (61–82)
  lists 21 kinds but omits `spray_stop_breach`, `loader_overload`, `loader_tip`, `utility_strike`,
  all present in `src/farmbench/engine/compliance.ts#ViolationKind` (784–809) and
  `#INSPECTION_FINE_CENTS` (812–838). `recordViolation` casts at `compliance.ts:1079`
  (`violation.kind as ComplianceViolation['kind']`). Runtime fine lookup still works, so this is
  type/authority drift only.
- **Impact:** observation/tool typings and future consumers can treat those live violation kinds
  as impossible; no current monetary effect.
- **Exact fix:** import `ViolationKind` from `../compliance.ts` into `state/compliance-state.ts` or
  move the union into a dependency-free module (e.g. `state/compliance-kinds.ts`) shared by both,
  and remove the cast at `compliance.ts:1079`.
- **Positive regression:** typecheck a `ComplianceViolation` with `kind: 'spray_stop_breach'` and
  assert `INSPECTION_FINE_CENTS[kind] === 6000` and the Night lottery marks it inspected.
- **Negative regression:** an out-of-union kind remains rejected at `recordViolation`'s typed call
  sites (no cast), so a typo cannot enter state.

---

## Finding summary

| Severity | IDs |
|---|---|
| Critical | none |
| High | REG-01, REG-02, REG-04 |
| Medium | REG-03, REG-05, REG-07 |
| Low | REG-06, REG-08 |
