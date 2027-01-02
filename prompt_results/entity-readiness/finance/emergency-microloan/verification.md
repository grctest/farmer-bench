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


---

## Post-implementation verification (2026-01-01)

Evidence class for this section: **test-verified** (targeted bun tests and a scoped type check run against the fixed tree). No full test suite, no golden/reference regeneration and no live provider were run.

### Commands and results

| Command | Result |
|---|---|
| `bun test tests/unit/engine/emergency-micro-loan.test.ts` | 16 pass, 0 fail |
| `bun test tests/unit/engine/finance-night-wiring.test.ts` | 12 pass, 1 fail (unrelated pre-existing covenant-waiver professional-fee count; all emergency micro tests pass) |
| `bun test tests/unit/engine/enh-slice-03b.test.ts` | 8 pass, 0 fail |
| `bun test tests/unit/tools/enh-finance-integrity.test.ts tests/unit/admin-fixes-finance.test.ts` | 12 pass, 0 fail |
| `bun test tests/unit/engine/credit-insurance-specialty-contracts.test.ts` | 16 pass, 0 fail |
| `bun test tests/unit/tools/bankruptcy-terminal-freeze.test.ts` | 3 pass, 0 fail |
| `bunx biome check <touched files>` | 0 errors (pre-existing warnings only) |
| Scoped `tsc --noEmit` over the touched source and test files | exit 0 |
| `lat check` | 328 pre-existing leading-paragraph-length errors; none introduced by this change |

### New and updated tests

`tests/unit/engine/emergency-micro-loan.test.ts` now carries a `emergency micro-loan review regressions` block with one test per finding (EM-05, EM-06, EM-07, EM-08, EM-09, EM-10, EM-11, EM-12). The EM-09 regression drives the public dispatcher (`createSession` / `invokeTool`), so it is dispatcher-level evidence for the default-cure path.

Existing expectations that encoded the old contract were updated rather than deleted:

- `tests/unit/engine/emergency-micro-loan.test.ts` — full/partial/insufficient repayment amounts now include the flat 8% period charge.
- `tests/unit/engine/finance-night-wiring.test.ts` — the persisted micro row now carries the disclosed 29,200 bps annual equivalent.
- `tests/unit/engine/enh-slice-03b.test.ts` — the persisted micro row now carries 29,200 bps.

### Design-doc updates

- `lat.md/finance.md` — refinance refusal for emergency micro-loans, early-repayment charge settlement, the 29,200 bps disclosure row and the `accrueTermLoanInterest` skip.
- `lat.md/runner-internals.md` — the `isTerminatedLoanDefaultCure` exemption on the terminal gate.
- `lat.md/tests/unit-engine.md` — refreshed emergency micro-loan section summaries and count (8 → 16 tests).

### Outstanding unrelated failures observed

These failures were present in the working tree from parallel work and are outside this report's scope: `finance-night-wiring.test.ts` covenant waiver fee count, `w2-finance.test.ts` LE-03 oversized commercial loan down payment, `enh-credit-refusal-reasons.test.ts` operating-line payoff `enablingTool`, and `enh-slice-20b.test.ts` power export meter.
