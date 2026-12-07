# Verification

## Fixed setup

- Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days.
- Runtime: **not re-probed**. No dispatcher probe was authorized; `bun test`, the check chain, a model provider and the lat CLI were not run.

## What was verified (source-verified)

- `bankruptcyReason` thresholds and reason codes: `src/farmbench/engine/scoring.ts:1516-1534`.
- `insolventDays` / `mandatoryPaymentFailure` written in Night: `src/farmbench/engine/finance/lending-night.ts:193-203`; `obligations-night.ts:240-241`.
- `liquidationPriority`, `debtDischarge`, `insolvencyRecovery`: `src/farmbench/engine/fsa.ts:214-288`.
- `terminalSettlementPayout` and its recovery wiring: `src/farmbench/engine/scoring.ts:1430-1487`.
- Provider-visible readout `get_insolvency_status`: `src/farmbench/tools/registry/finance.ts:1502-1544`.
- Freeze: `src/farmbench/runner/invoke-guards.ts:18-20`, `src/farmbench/runner/dispatcher.ts:1196-1206`.
- Settlement posting is manifest-only: `src/farmbench/season/attempt.ts:155-187,554-572`.

## What was not verified

- Exact insolvency day for seed 42 (requires runtime).
- That a 365-day dispatcher path reaches bankruptcy and settles successfully (runtime).
- Economic viability / profitability (runtime).
- Whether the settlement manifest is hashed identically on replay (no runtime).

## Queries used

- `grep "insolvencyRecovery|liquidationPriority|debtDischarge|terminalSettlementPayout|terminalSettlementPosting" src/farmbench` -> 16 matches.
- `grep "terminalSettlement" src/farmbench` -> only `attempt.ts` and `finance.ts`.
- `grep "liquidation|mandatoryPaymentFailure|insolventDays" src/farmbench/engine` -> trigger/settlement owners.
- `grep "get_insolvency_status|financeToolEntries" src/farmbench/tools`.

## Evidence summary

| Stage | Gate result | Basis |
| --- | --- | --- |
| Trigger | Exposed/Reachable/Executed/Effective | source-verified |
| Priority | Exposed/Effective | source-verified |
| Recovery | Exposed/Reachable/Executed; not Settled | source-verified |
| Discharge | Effective arithmetic; not Settled | source-verified |
| Freeze | Exposed/Executed/Observable | source-verified |

## Overall

Partially functional. Technical support is partial (settlement not applied, discharge not persisted). Economic result not established.
