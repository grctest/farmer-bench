# Verification

Re-derived on 2026-12-29 against the current `src/` and `lat.md/` tree for `prompts/plan-prompt/finance-10-emergency-microloan.md`. Source-only pass: no `bun test`, no full check chain, no live provider and no fixed-seed dispatcher probe were executed.

## Evidence classes

- **source-verified** — read in current source/design docs on this pass.
- **committed-artifact** — committed tests, reference JSON or earlier reports (not re-executed; used only as supporting evidence).
- **historical** — the prompt's post-remediation notes and dated finding IDs.
- **runtime-probed** — none; no runtime probe was run.

## Recorded scenario (for any future probe)

| Setting | Value |
|---|---|
| Seed | `1` |
| Ruleset | `realism_v1` |
| Opening scenario | default `buildStartingState(catalog)`, `difficulty: standard`, clock `{ yearIndex: 0, day: 1, phase: 'morning' }` |
| Horizon | 365 days / 1,460 ticks (`DAYS_PER_CROP_YEAR = 365`, `PHASES_PER_DAY = 4`) |
| Provider | none (scripted/fixed-seed only if authorized) |

## Design docs read

- `lat.md/finance.md` (especially `#Credit and debt`)
- `lat.md/finance-night.md` (interest accrual and Night ordering)
- `lat.md/enterprise-economics.md` (especially `#Upkeep, insurance, and lending`)
- `lat.md/scoring.md` (NAV and bankruptcy gate)
- `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`
- `README.md`, `CHANGELOG.md`

## Source symbol anchors

| Anchor | File present | Exported | Identifier occurrences in `src/farmbench/**/*.ts` |
|---|---|---|---|
| `src/farmbench/engine/finance.ts#requestEmergencyMicro` | yes | yes | 3 |
| `src/farmbench/engine/finance.ts#accrueEmergencyMicroInterest` | yes | yes | 3 |
| `src/farmbench/engine/credit.ts#emergencyMicroLoanDrawCents` | yes | yes | 7 |
| `src/farmbench/engine/credit.ts#EMERGENCY_MICRO_PERIOD_PCT` | yes | yes | 11 |
| `src/farmbench/engine/credit.ts#EMERGENCY_MICRO_LOAN_PREFIX` | yes | yes | 12 |
| `src/farmbench/engine/credit.ts#emergencyMicroDistressReason` | yes | yes | 4 |
| `src/farmbench/engine/credit.ts#EMERGENCY_MICRO_LOAN_CAP_CENTS` | yes | yes | 8 |
| `src/farmbench/engine/credit.ts#EMERGENCY_MICRO_PERIOD_DAYS` | yes | yes | 10 |
| `src/farmbench/engine/credit.ts#emergencyMicroLoanInterestCents` | yes | yes | 6 |
| `src/farmbench/engine/credit.ts#emergencyMicroLoanNextChargeDay` | yes | yes | 2 |
| `src/farmbench/engine/credit.ts#emergencyMicroCreditObservation` | yes | yes | 3 |

Key live call sites checked:

- `src/farmbench/tools/registry/finance.ts:590` — the single `request_emergency_micro` registration; invoked by `TOOL_REGISTRY` via `financeToolEntries`.
- `src/farmbench/tools/registry/finance.ts:697` — `repay_term_loan`.
- `src/farmbench/tools/registry/finance.ts:1862` — `get_insolvency_status`.
- `src/farmbench/engine/finance/lending-night.ts:111-112` — `accrueEmergencyMicroInterest`, then `serviceDueTermLoans`.
- `src/farmbench/engine/finance-system.ts:133-136,180` — finance system runs just on the night phase and calls `interestAccrualNight`.
- `src/farmbench/engine/observe.ts:5952` — `emergencyMicroCreditObservation(state)` in the finance observation slice.
- `src/farmbench/engine/finance/compliance-night.ts:177-199` — `EMERGENCY_LOAN_DUE` reminders.
- `src/farmbench/engine/observe-alerts.ts:895-909` — `term_loan_due` alert with `repay_term_loan`.

## Files cited

- `src/farmbench/engine/credit.ts` — present
- `src/farmbench/engine/finance.ts` — present
- `src/farmbench/tools/registry/finance.ts` — present
- `src/farmbench/tools/registry/finance-credit.ts` — present
- `src/farmbench/tools/registry.ts` — present
- `src/farmbench/engine/finance/lending-night.ts` — present
- `src/farmbench/engine/finance-system.ts` — present
- `src/farmbench/engine/finance/compliance-night.ts` — present
- `src/farmbench/engine/finance/obligations-night.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/observe-alerts.ts` — present
- `src/farmbench/engine/scoring.ts` — present
- `src/farmbench/engine/state/invariants.ts` — present
- `src/farmbench/engine/state/finance-state.ts` — present
- `src/farmbench/runner/dispatcher.ts` — present
- `src/farmbench/runner/invoke-guards.ts` — present
- `src/farmbench/engine/reputation.ts` — present
- `src/farmbench/core/calendar.ts` — present
- `src/farmbench/engine/clock.ts` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/finance.md#Credit and debt` | yes |
| `lat.md/finance-night.md` | yes |
| `lat.md/enterprise-economics.md#Upkeep, insurance, and lending` | yes |
| `lat.md/scoring.md` | yes |
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |

## Checks performed

- `rg` resolved every anchor name and every current call site listed above.
- Read the full draw handler, `requestEmergencyMicro`, `accrueEmergencyMicroInterest`, `serviceDueTermLoans`, `repayTermLoan`, `issueTermLoan`, `emergencyMicroCreditObservation`, `emergencyMicroDistressReason`, the Night composer order, observation builder, scoring debt bucket, invariants, dispatcher terminal gate and `refinance_loan`.
- Re-derived the day arithmetic for a day-1 100,000c draw: first charge day 11, balance 108,000c, due day 11.
- Re-derived the refinance path: replacement id retains `EMERG-MICRO-`, `dueYearIndex + 1`, no `microInterestChargedThroughDay`, `annualInterestBps = 100`.
- `git status`/`git diff` watched to ensure only the eight report files were written.

## Limitations

- `runtime-probed` evidence is absent. A source-derived impossibility is recorded where applicable (e.g., the refinance schedule and the pre-boundary repayment), but dispatcher success has not been asserted.
- Tests were not executed as instructed; existing test files are cited only as committed artifacts.
- No files under `src/`, `tests/`, catalogs, config or `lat.md/` were modified. `prior/` and `probes/` (if present) were not touched.

## Summary

- Anchors checked: 11, missing: 0, unexported: 0.
- Findings written: 8 (1 High, 4 Medium, 3 Low), all source-verified.
- Historical findings re-checked as resolved: 3 (EM-01, EM-02, EM-04).
- Runtime probes: 0.

