# Stage 6 - Alerts

Fixed setup: seed 42, ruleset `realism_v1`, scenario `farm-year-1y`, horizon 365
days. Runtime not re-probed. All claims source-verified.

## Evidence matrix

| Trace field | Value |
|---|---|
| Observation builder | `buildObservation` (`src/farmbench/engine/observe.ts`) |
| Alerts | payable/deadline alerts from `upcomingObligationItems` and `upcomingNamedDeadlines`, credit denials (`CREDIT_DENIED` with `enablingTool`), covenant notices, overdraft/distress, `MANDATORY_PAYMENT_FAILURE` markers |
| Truncation | `boundToolResultData` (`src/farmbench/runner/dispatcher.ts`) and the observation prompt-budget path |
| Rejection paths | finance handlers return codes with unchanged state on validation failure (`finance.ts:400-470,520-620`) |

## Alert-to-tool chains traced

| Alert / rejection | Next tool (source) |
|---|---|
| `LOAN_LIMIT_EXCEEDED` | `get_lender_status` (`finance.ts:400-420`) |
| `CREDIT_DENIED` | `creditDenialEnablingTool` -> `clear_supplier_hold`, `request_credit`, `file_lender_package`, `build_structure`, `get_credit_status` (`finance-credit.ts:150-168`) |
| `DUPLICATE_CREDIT_REQUEST` | `get_credit_status` (`finance-credit.ts:213-220`) |
| `LEAD_TIME_EXCEEDS_HORIZON` | `request_credit` with next application day (`finance-credit.ts:389-408`) |
| `INSUFFICIENT_FUNDS` | `borrow_operating_line` (`finance.ts:1600` region) |
| `NOT_ELIGIBLE` (emergency micro) | `get_insolvency_status` (`finance.ts:565-575`) |
| `BANKRUPT` | terminal; blocked calls refused (`dispatcher.ts:1175-1190`) |

## Truncation and severity

The dispatcher bounds tool result payloads (`boundToolResultData`,
`dispatcher.ts:979-985`). The observation is assembled by `buildObservation`
with its own budget; no code was found that sorts cash warnings below other
content in the finance observation. This was checked at the builder level, not
by running a truncated observation - the highest-severity retention is
**not runtime-verified**.

## Rejection state preservation

Finance handlers validate before mutating and return the unchanged `state`
(e.g. `borrow_operating_line` limit refusal `finance.ts:400-420`,
`request_credit` denials `finance-credit.ts:340-390`). The dispatcher commits
`result.state`, which is the input state on those paths.

## Stage verdict

**Fully functional (source-verified)** for alert-to-tool chains and
non-destructive rejections; truncation priority is not runtime-verified.
