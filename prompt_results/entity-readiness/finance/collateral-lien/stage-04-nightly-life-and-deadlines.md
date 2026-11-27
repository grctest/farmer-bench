# Stage 04 — Nightly life and deadlines

**Verdict: Functional.**

## Evidence matrix

| Claim | Source symbol | Current source behavior | Class |
|---|---|---|---|
| Covenant check day 306 | `lender.ts#COVENANT_CHECK_DAY = 306`, `checkLenderCovenants` consumer at `lender.ts:800` | Night `covenantsNight` skips days <306, evaluates `checkLenderCovenants`, applies remedy | S/CA |
| Review window / due days | `lender.ts#REVIEW_WINDOW_OPEN_DAY/REVIEW_WINDOW_CLOSE_DAY` (1..30), `#OPERATING_LINE_DUE_DAY = 275`, `finance.ts:203-207` | `get_lender_status` publishes `reviewWindowOpen`; `namedDeadlines` adds `line_due`, `covenant_check`, `loan_due:<id>` | S |
| Guarantee fee 150 bps | `lender.ts#GUARANTEE_FEE_BPS:983`, consumer `1026` | `feeCents = round(guaranteedCents * 150 / 10000)` | S |
| Missed-deadline non-destructive path | `lender.ts#covenantRemedy`, `operatingLineRollover` | Breach marker + spread step-up; uncured default at day >306 (`lender.ts:882-910`) | S |

## Complete trace

- **Scheduler / Night caller**: `engine/finance-system.ts#createFinanceSystem` → `finance/lending-night.ts#covenantsNight` (CA `finance-night.md#Lending and covenants`).
- **Engine mutation**: breach markers on `programsState.applications`, line rollover, `credit.ts#applyOverdraftDistress`, failure candidate promotion.
- **Persisted state / invariants**: `state.finance`, `programsState.applications`, `state.ledger`.
- **Observation / alert**: `get_lender_status`, `get_upcoming_obligations` finance alerts (CA `finance.md#Obligations`).
- **Ledger / NAV**: guarantee fee and spread changes post through the ledger; covenant breach affects debt cost, not a hidden cash mint.
- **Evidence class**: S/CA; no runtime probe.
