# Stage 3 — Follow-ups

**Goal:** `advanceLabourComplianceNight` applies a bounded, once-per-year follow-up on late records, persists `penalizedYears`, is called at Night, and never duplicates a daily charge.

**Stage status: Partially functional** — the follow-up itself is bounded and once-per-year in-year, but the *unfiled obligation* branch charges once and freezes far below the published cap (F-01, High), a late record can be re-charged in a later year (F-02), and a second authority in `payrollPenaltyNight` is dead in the default order (F-05).

> **Post-remediation (2026-12-31): Fully functional.** Unfiled obligations accrue nightly to the published cap from the static requirement list even with no pre-existing seam (F-01), the follow-up is scoped to the record's own crop year (F-02), and the finance duplicate loop is removed so `advanceLabourComplianceNight` is the single charge owner (F-05). The original audit text is preserved above.

## Public surface (indirect)

`advanceLabourComplianceNight` is not an agent tool. It is called from the Night labour pass.

| Item | Value |
|---|---|
| Caller | `runNightDomainPasses` (`src/farmbench/engine/labor-system.ts:551`) at line 588 |
| Reachable from | `createLaborSystem` (601) — hired path line 1211, owner-only path line 665 (`state.labour === undefined`) |
| Phase gate | the labor system runs every tick, but `runNightDomainPasses` is only reached when `clock.phase === 'night'` |
| Inputs | `state.clock.day`, `state.clock.yearIndex`, `extendedSystems.labourCompliance` (returns unchanged if absent) |
| Persisted state | `filings[].penalizedYears`, `obligations[]`, `programsState.applications` markers, `notices`, ledger |
| Invariant | collection caps checked (`invariants-extra.ts:460-464`); no `penalizedYears` validity check |
| Other Night charge authority | `payrollPenaltyNight` (`finance/payroll-night.ts:19`), invoked at `finance-system.ts:161` (finance system runs after labor system) |

## End-to-end trace

| Gate | Trace | Exact symbol | Class |
|---|---|---|---|
| Exposed | no new tool; consumer-only helper | `labour-compliance.ts:376` | source-verified |
| Reachable | every Night on both owner-only and hired farms | `labor-system.ts:665,1211,588` | source-verified |
| Executed | maps `filings` for `requirement.dueDay < filedDay` and current-year not already in `penalizedYears`; charges `max(0, followUp - record.penaltyCents)` | `labour-compliance.ts:423-447` | source-verified |
| `penalizedYears` | appended with `state.clock.yearIndex` after processing; prevents a second in-year charge | `labour-compliance.ts:440-446` | source-verified |
| Unfiled obligation | loop over `LABOUR_FILING_REQUIREMENTS`; skip if `day <= dueDay`; skip if a same-year record exists; skip on marker `labour_filing_unfiled:<year>:<id>`; skip if obligation row exists; else charge `compliancePenaltyCents(day - dueDay, daily, cap)` once, push marker + obligation + `LABOUR_FILING_OVERDUE` notice naming `file_labour_compliance` | `labour-compliance.ts:425-480` | source-verified |
| Night persistence | obligations and markers written back; `finance.cashCents = accountBalanceCents(ledger,'cash')` | `labour-compliance.ts:470-481` | source-verified |
| Observation | `get_labour_compliance_status` returns `unfiledMarkers`, `obligations`, `chargedUnfiledPenaltyCents`; `get_observation.labourComplianceView.unfiledForms[]` derives charged cents per marker; `complianceRequirements` publishes `labour:<filingId>` rows from `obligations` | `compliance.ts:1070-1080`, `observe-alerts.ts:5482-5545`, `compliance.ts:1002` | source-verified |
| Alert | `LABOUR_FILING_OVERDUE` (high severity) with `enablingTool: 'file_labour_compliance'` | `observe-alerts.ts:5745-5760` | source-verified |
| Ledger / NAV | charge posts `fines` debit / `cash` credit; NAV falls with the cash | `labour-compliance.ts:389-397` | source-verified |

## Defects confirmed at the current symbol owner

### F-01 (High) — unfiled obligation freezes after one day, and never starts without the seam

1. `advanceLabourComplianceNight` returns immediately when `state.extendedSystems?.labourCompliance === undefined` (lines 377-379). No other code creates this seam at opening (`grep labourCompliance` in `engine/scenario.ts`, `state/*`, `facade.ts` finds none). A farm that never calls `file_labour_compliance` or `buy_ppe` is therefore never charged at all.
2. Once the seam exists (e.g. after one PPE purchase), the first Night after `dueDay` posts `compliancePenaltyCents(day - dueDay)` — one day of penalty — and pushes the `labour_filing_unfiled` marker. Every later night `continue`s. The published cap is never approached, and filing late can cost up to 30x more than not filing:
   - `minimum_wage_report`: never file = 1,500c; file on day 100 = 45,000c (cap).
   - `guest_worker_plan`: never file = 2,000c; file on day 200 = 50,000c (cap).
   - `pesticide_applicator_filing`: never file = 2,000c; file late = up to 60,000c.
3. The sibling compliance filing sweeper already implements the correct accrual (`src/farmbench/engine/compliance.ts:341-520`: `targetPenaltyCents - alreadyCharged`, cumulative marker, "Never filing must not be cheaper than filing late"). The labour path diverged.
4. `tests/unit/v6-workforce-compliance.test.ts` ("never-filed obligation is charged once with an enabling notice") asserts the frozen behaviour, so the fix must update that test.

**Fix:** adopt the cumulative-accrual shape from `sweepComplianceFilings` inside `advanceLabourComplianceNight` and evaluate obligations from `LABOUR_FILING_REQUIREMENTS` regardless of the seam's presence (create/read a local obligations list). Post only the delta each night, rewrite `obligations[].chargedCents = target`, and stop using the marker as a hard stop (keep it as the notice dedupe key or reuse the cumulative marker shape).

### F-02 (Medium) — follow-up is not scoped to the record's own filing year

The guard at 426-430 is `record.penalizedYears.includes(state.clock.yearIndex)` without a `record.yearIndex === state.clock.yearIndex` test. A year-0 filing that is one day late (penalty 1,500c < follow-up 3,000c) is charged the 1,500c remainder on the year-0 Night and again on the year-1 Night (which appends 1 to `penalizedYears`). Two-day-late filings (penalty == follow-up) get no extra charge, so the defect is narrow.

**Fix:** add `record.yearIndex !== state.clock.yearIndex` to the early-return condition.

### F-05 (Low) — duplicate unfiled charge authority, dead in the default order

`payrollPenaltyNight` (finance) repeats the unfiled-obligation loop with `labourFollowUpPenaltyCents(requirement)` and the same `labour_filing_unfiled` marker. In the default system order (`systems.ts` pushes `createLaborSystem` at 272 before `createFinanceSystem` at 286/288) the labor pass has already written the marker, so the finance branch never runs. It is a latent second authority with a different amount.

**Fix:** remove the unfiled-obligation loop from `payrollPenaltyNight`; leave a single owner for labour filing charges.

## Evidence matrix

| Check | Result | Class |
|---|---|---|
| Night caller on both owner-only and hired paths | pass | source-verified |
| Follow-up bounded once-per-year in-year | pass | source-verified |
| `penalizedYears` persisted | pass (not invariant-checked; see F-02) | source-verified |
| No duplicate daily charge for a late record | pass in-year; **fail across year boundary** (F-02) | source-verified |
| Unfiled obligation reaches published cap | **fail** (F-01 High) | source-verified |
| Unfiled obligation charged on a never-touched farm | **fail** (seam absent → no charge; F-01) | source-verified |
| Notice names the resolving tool | pass (`file_labour_compliance`) | source-verified |
| Single charge authority | fail — duplicated in `payrollPenaltyNight` (F-05) | source-verified |
| Ledger balanced and cash reconciled | pass | source-verified |
| Runtime probe | not run | — |
