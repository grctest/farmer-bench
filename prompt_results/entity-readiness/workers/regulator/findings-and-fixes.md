# Regulator findings and fixes

Ranked Critical / High / Medium / Low. Every finding is source-verified against the current tree; no runtime was executed. Line numbers are from this checkout.

Summary: Critical 0 / High 1 / Medium 2 / Low 5.

## REG-04

- **Severity: High**
- **Title: `file_report` cannot receive `report_type` at the provider or dispatch boundary**
- **Evidence class: source-verified**
- **Location:** `src/farmbench/tools/registry/compliance.ts` `complianceToolEntries` (`file_report`, lines 479-630, handler reads `report_type`/`reportType` at line 490); `src/farmbench/tools/registry.ts` (`TOOL_REGISTRY`, line 804 `withRequiredArgs(wrapped.name, fallbackInputSchema(wrapped))`, `validationSchemaFor` closed with `additionalProperties: false`); `src/farmbench/tools/input-schema-fallbacks.ts` (`fallbackArgKeysFor` line 1417, `COMMON_TOOL_ARG_KEYS` line 1216 - no `file_report` entry and no `report_type` key).
- **Why it matters:** the filing handler dispatches only on `report_type`, but the provider schema is generated from the fallback key inventory, which does not contain it, and the dispatch validation schema is a closed object over the same union. A schema-driven agent therefore cannot file an MMP initial/annual update, construction review, application-record snapshot, movement record, insurance sales closing, prevented-planting notice, lease notice or property-tax installment through `file_report`. Worse, a call carrying only `action` passes validation, matches no branch, and returns `OK` with no mutation (`compliance.ts:630-654`), so the agent believes it filed. Filing deadlines are advertised in observation with `enablingTool: 'file_report'` (`src/farmbench/engine/observe-alerts.ts:779-798`), which compounds the misleading hint. Obligations with dedicated tools (`file_acreage_report`, `file_labour_compliance`, `file_log_entry`) are unaffected.
- **Exact fix:** add `file_report: ['report_type', 'reportType']` to `TOOL_ARG_KEYS_BY_NAME` in `src/farmbench/tools/input-schema-fallbacks.ts` (this feeds both `fallbackArgKeysFor` and `VALIDATION_ARG_KEYS`), or give `file_report` a hand-written `inputSchema` in `compliance.ts` with `report_type` required and the supported ids enumerated. Also reject an unknown/empty `report_type` in the handler with `VALIDATION_ERROR` instead of falling through to `OK`.
- **Positive regression:** `exportToolSchemas()` contains a `file_report` entry whose `inputSchema.properties` includes `report_type`; dispatching `{report_type: 'construction_review', year_index: 0}` records the passed review (`construction_review:0:passed`).
- **Negative regression:** `{report_type: 'not_a_real_report'}` returns `VALIDATION_ERROR` and leaves state unchanged (today it returns `OK`).

## REG-05

- **Severity: Medium**
- **Title: zero-penalty obligations never apply their published reputation hit**
- **Evidence class: source-verified**
- **Location:** `src/farmbench/engine/compliance.ts` `sweepComplianceFilings` lines 369-378 (short-circuits on `evaluation.penaltyCents <= 0`) with `src/farmbench/engine/compliance-system.ts` `COMPLIANCE_FILING_REQUIREMENTS` lines 53-125 (`reputationHit`) and `evaluationWithPenalty` lines 250-258 (`reputationDelta: requirement.reputationHit`).
- **Why it matters:** `lease_notice` (day 185), `insurance_sales_closing` (day 15) and `prevented_planting_notice` publish `reputationHit` of -1/-2/-3 yet have `dailyPenaltyCents: 0`, so the sweep marks them handled and applies no regulator hit at all. The missed lease notice therefore has no regulator consequence beyond the documented auto-renewal, and the `reputationDelta` returned to the agent by `file_report` disagrees with what the Night actually applies (the sweep applies the -4/-12 violation hit, not the published -1..-3).
- **Exact fix:** in `sweepComplianceFilings`, skip only when `evaluation.penaltyCents <= 0 && requirement.reputationHit === 0`; otherwise call `recordViolationReputation(next, requirement.id, false)`. Align `evaluationWithPenalty`'s published `reputationDelta` with the hit actually applied (or state explicitly that it is advisory).
- **Positive regression:** a missed `lease_notice` evaluated after day 185 lowers the regulator score by the applied hit exactly once (marker prevents a repeat).
- **Negative regression:** a filed/on-time requirement applies no regulator change; a requirement with `reputationHit: 0` and no penalty still applies none.

## REG-06

- **Severity: Medium**
- **Title: regulator standing is a one-way ratchet with no reading or recovery interaction**
- **Evidence class: source-verified**
- **Location:** `src/farmbench/engine/reputation.ts` (only negative regulator writers: `recordViolationReputation` 289-312, direct `adjustReputation` at `compliance.ts:698-703`; no positive counterpart), `src/farmbench/engine/finance/compliance-night.ts` `inspectionLotteryNight` (never reads standing), `src/farmbench/tools/registry/market-channels.ts` `appeal_contract_default` (lines 268+, requires a persisted-blacklisted buyer) and `buyer-standing.ts#buyerStandingBlock` (regulator can never be blacklisted).
- **Why it matters:** every regulator event is a debit; no tool or engine path raises the score. Later regulator interactions (inspection, filing sweep) ignore the score entirely, so the only reader with an effect is buyer pricing. Once docked, the score persists across seasons and can never recover, permanently discounting all sales by up to 1.25%. The prompt's "recoverable" gate is not met for this stakeholder.
- **Exact fix:** add a positive authority, e.g. `recordRegulatorComplianceCredit(state, reason)` in `reputation.ts`, called by a clean annual filing audit or a clean inspection, and make inspection severity/odds read `getReputationScore(state, COUNTERPARTY.regulator)` so standing is a two-way relationship rather than write-only.
- **Positive regression:** a clean filing audit with no open violations raises the regulator score by one bounded step and the next observation shows the higher band.
- **Negative regression:** a year with an open violation or a late filing earns no credit; a credit cannot push the score above 100.

## REG-01

- **Severity: Low**
- **Title: `regulatorStandingView.nextEnablingTool` is coarse and can name a read-only or wrong tool**
- **Evidence class: source-verified**
- **Location:** `src/farmbench/engine/reputation.ts` `regulatorStandingView` lines 507-530 (line 528).
- **Why it matters:** `openViolations > 0 ? 'file_report' : 'get_reputation'`. An uninspected violation is awaiting the Night inspection, not a filing - `compliance.ts#complianceRequirements` names `get_notices` for the same record - and `get_reputation` is a read tool, not an enabling action. With REG-04, `file_report` is also not usable at the boundary.
- **Exact fix:** derive the hint from `complianceRequirements(state)` (first actionable row's `enablingTool`) and return `undefined` (or a status tool) when nothing is actionable, instead of a read tool.
- **Positive regression:** with one uninspected violation the view names `get_notices`; with an unfiled requirement it names `file_report`.
- **Negative regression:** with no violations and no open filings the view does not claim `file_report` is required.

## REG-03

- **Severity: Low**
- **Title: MMP late-update path bypasses the single violation writer and its per-day marks**
- **Evidence class: source-verified**
- **Location:** `src/farmbench/engine/compliance.ts` `sweepMmpDeadlines` lines 698-703 (`adjustReputation(next, COUNTERPARTY.regulator, -2, 'mmp annual update late')`).
- **Why it matters:** the reason does not start with `violation:`, so no `violationMarks` entry is written and the `violations` counter is not incremented; the hit is invisible to the dedupe seam and to the regulator standing view's violation history. The MMP penalty itself is once per due year (`mmp_penalized:<year>`), so this is a consistency/observability defect, not a proven double charge.
- **Exact fix:** replace the direct call with `recordViolationReputation(next, 'mmp_annual_update', false)` so the mark, counter and reason vocabulary are shared.
- **Positive regression:** a late MMP update applies exactly one marked regulator hit and increments `violations` once.
- **Negative regression:** a distinct violation kind on the same day is still charged separately.

## REG-07

- **Severity: Low**
- **Title: `violationMarks` is persisted hidden state that is neither declared nor validated**
- **Evidence class: source-verified**
- **Location:** `src/farmbench/engine/reputation.ts` lines 56-63, 303-311 (cast `marked as ReputationState`); `src/farmbench/engine/state/community-state.ts` `ReputationState` lines 47-49 (no `violationMarks`); `src/farmbench/engine/state/invariants-community.ts#assertReputation` lines 195-228 (ignores it).
- **Why it matters:** the field participates in canonical hashing and in the suppression decision at `adjustReputation` lines 221-236, yet no type declares it and no invariant bounds it. A corrupted or hand-edited mark can silently suppress a legitimate regulator hit for that kind/day, and the shape can drift without any test failing.
- **Exact fix:** declare `readonly violationMarks?: Readonly<Record<string, {readonly day:number; readonly hit:number}>>` on `ReputationState`, and validate keys, non-negative safe-integer absolute `day` and positive integer `hit` in `assertReputation`. Have `clearReputationViolations`/`restoreDefaultReputation` drop the corresponding marks.
- **Positive regression:** a state with `violationMarks: { inspection: { day: -1, hit: 4 } }` fails `assertStateInvariants` with a reputation-specific `TypeError`.
- **Negative regression:** a valid mark from `recordViolationReputation` passes the invariant and still suppresses only the same kind on the same day.

## REG-08

- **Severity: Low**
- **Title: `regulatorStandingView.filings` counts only annual nitrogen-application-record filings**
- **Evidence class: source-verified**
- **Location:** `src/farmbench/engine/reputation.ts` line 526 (`filings: compliance?.filings ?? 0`), written only at `src/farmbench/tools/registry/compliance.ts:461`; named-requirement filings are stored as `programsState.applications` markers (`compliance.ts:596-602`).
- **Why it matters:** the field reads as a general filing count but stays 0 after filing acreage reports, lease notices, movement records, etc., which misleads an agent judging its compliance record.
- **Exact fix:** either count `filed:<requirement>:<day>` application markers alongside `compliance.filings`, or rename the field to `annualNitrogenRecordFilings` and publish a separate `complianceFilings` count.
- **Positive regression:** after `file_report` records `acreage_report`, the view's filing count increases.
- **Negative regression:** with no filing, the count stays 0.

## REG-09

- **Severity: Low**
- **Title: provider schema requires a `counterpartyId` for `get_reputation` although the handler supports listing all**
- **Evidence class: source-verified**
- **Location:** `src/farmbench/tools/registry.ts` line 550 (`get_reputation: [['counterpartyId', 'counterparty_id', 'id']]` in `REQUIRED_TOOL_ARGS`); handler `src/farmbench/tools/registry/community.ts:423-480` (empty id returns `counterparties`, `community`, `buyerStaff`).
- **Why it matters:** `withRequiredArgs` adds a required alternative to the provider schema, so the documented no-argument graph listing cannot be expressed by a schema-driven agent; only single-id reads work.
- **Exact fix:** remove `get_reputation` from `REQUIRED_TOOL_ARGS` (the handler already treats the id as optional), keeping the aliases in `TOOL_ARG_ALIASES`.
- **Positive regression:** the provider schema accepts `{}` and the handler returns the counterparty list including `regulator`.
- **Negative regression:** an unknown id still returns the neutral default record rather than throwing.

## Resolved in current source (not re-reported as open)

- **REG-02** (violation counter incremented on any negative delta): current `adjustReputation` lines 239-243 increments `violations` only when `counterpartyId === COUNTERPARTY.regulator && delta < 0 && reason.startsWith('violation:')`. Pinned by `tests/unit/engine/enh-slice-17.test.ts:457-510`.
- `regulatorStandingView.openViolations` now excludes inspected violations (`reputation.ts:517-521`), closing the older finding's premise; the residual hint issue is REG-01.
