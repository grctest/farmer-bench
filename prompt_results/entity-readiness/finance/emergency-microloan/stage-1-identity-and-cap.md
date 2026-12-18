# Stage 1 — Identity and cap (emergency microloan)

Verdict: **Fully functional**. Evidence class: **source-verified** (no runtime probe).

## Evidence matrix

| Gate / claim | Source evidence | Result |
|---|---|---|
| Exactly one public tool path | `src/farmbench/tools/registry/finance.ts:530` registers `request_emergency_micro` once; `TOOL_BY_NAME` throws on duplicates (`lat.md/tools.md`); `request_credit` refuses `emergency_micro` with the explicit reason at `src/farmbench/tools/registry/finance-credit.ts:192` | Pass |
| Provider-visible | No `placeholder: true` / `readOnly` on the entry; phase `M/A/E`; schema built by `fallbackArgKeysFor` | Pass |
| Schema admits amount + aliases | `src/farmbench/tools/input-schema-fallbacks.json` tools entry `request_emergency_micro` includes `amount`, `amountCents`, `loan_id`; handler reads `numberArg(input,'amountCents', numberArg(input,'amount',0))` at `finance.ts:538-542` | Pass |
| Cap single-sourced | `credit.ts#EMERGENCY_MICRO_LOAN_CAP_CENTS = 500_000`; consumed by `#emergencyMicroLoanDrawCents` (`:501-506`) and `CREDIT_PRODUCT_CAPS_CENTS.emergency_micro` (`:102`) | Pass |
| Draw capped in engine and handler | Handler `finance.ts:552` calls `emergencyMicroLoanDrawCents(requested)`; engine `finance.ts#requestEmergencyMicro:753` caps again; response publishes `capCents`, `cappedCents` | Pass |
| Unique id under published prefix | `credit.ts#EMERGENCY_MICRO_LOAN_PREFIX = 'EMERG-MICRO-'`; `finance.ts:778-786` builds `<prefix><year>-<day>-<sequence>` | Pass (EM-04 resolved) |
| Persisted sequence / no id reuse | `funds['emergency_micro_seq']` written at `finance.ts:791`; reuse loop checks live `termLoans` ids and `funds[termLoanRepaidKey(loanId)]` at `:779-785` | Pass |
| Rejected draw posts nothing | Handler validation branches at `finance.ts:543-566`, `:568-583`, `:585-596` return the input `state` unchanged | Pass |
| Live callers only | `requestEmergencyMicro(` is called only from `finance.ts#request_emergency_micro` handler; `emergencyMicroLoanDrawCents(` only from that handler and the engine function | Pass |

## Complete trace

| Stage element | Symbol / file | Effect | Class |
|---|---|---|---|
| Public tool | `request_emergency_micro` (`tools/registry/finance.ts:530`, order 21.5) | Provider-visible mutation, phase `M/A/E` | source-verified |
| Handler | `finance.ts:536-630` (validate → cap → open-loan guard → distress guard → draw) | Returns `{state, code, data}` | source-verified |
| Engine mutation | `finance.ts#requestEmergencyMicro:741-829` → `finance.ts#issueTermLoan:435-495` | Appends one `TermLoanState` under the prefix; persists sequence | source-verified |
| Night caller (identity) | None needed for identity; accrual caller is `finance/lending-night.ts#interestAccrualNight:88` | — | source-verified |
| Observation | `credit.ts#emergencyMicroCreditObservation:211-261` (carried by `observe.ts:4330`, `:4401`) | Publishes `id`, `principalCents`, `capCents`, `periodRatePct`, `periodDays`, annual equivalents | source-verified |
| Ledger effect | `issueTermLoan` posts `cash` debit / `term_loan` credit of `drawnCents` once (`finance.ts:478-492`) | Balanced single posting | source-verified |
| Exact source symbol | `credit.ts#EMERGENCY_MICRO_LOAN_CAP_CENTS`, `#emergencyMicroLoanDrawCents`, `#EMERGENCY_MICRO_LOAN_PREFIX`; `finance.ts#requestEmergencyMicro`, `#termLoanRepaidKey` | — | source-verified |

## Notes / caveats

- The web client carries a duplicate display-only constant
  `src/_astro/src/game/finance-plan.ts#EMERGENCY_MICRO_LOAN_PREFIX = 'EMERG-MICRO-'`.
  It is not an engine authority and has no posting caller; it is a drift risk only,
  not an open finding under the scope guardrail.
- `issueTermLoan` multiplies `annualInterestBps` by `lenderStandingTermFactor`; for
  a micro draw that field is `0`, so the factor changes nothing (see stage 3 / EM-BPS).
- Arithmetic example (source-derived, not runtime): a requested `900_000` cents draws
  `emergencyMicroLoanDrawCents(900_000) = 500_000` cents, and `cappedCents = 400_000`.

## Resolved since prior audit

- EM-04 (prompt notes): the draw id includes a persisted sequence and refuses ids of
  repaid loans. Current source: `finance.ts:769-786` (`emergency_micro_seq` plus
  `termLoanRepaidKey` reuse check). Cross-checked and not re-reported as open.
