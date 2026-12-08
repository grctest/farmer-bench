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

## Enhancement pass

Re-verified against current `src/farmbench` (source-verified; no runtime probe):

- FSA-02: `terminalSettlementPosting` `season/attempt.ts:155-187`; manifest write `:572`;
  `grep terminalSettlement` yields only `attempt.ts` and the read-only `finance.ts:1511-1520`
  caller - no ledger application. Confirmed.
- FSA-03: `debtDischarge` `engine/fsa.ts:229-244`, consumed at `:277`; no state mutation.
  Confirmed.
- FSA-01: `terminalSettlementPayout` owner is `scoring.ts:1430`; the prompt still cites
  `obligations-night.ts` (`prompts/scenario-prompts/121-fsa-insolvency-recovery-farmer.md:52`).
  Confirmed as a stale reference.
- FSA-04: `try/catch` and zero coercions at `tools/registry/finance.ts:1511-1541`. Confirmed.
- Stage citations re-checked: `bankruptcyReason` `scoring.ts:1516-1534`; freeze guard
  `invoke-guards.ts:18-20`, `dispatcher.ts:1196-1206`; post-bankruptcy availability
  `dispatcher.ts:1611-1615`.

Could not re-verify: the insolvency day for seed 42, a full 365-day path reaching bankruptcy, replay hash identity, and profitability (all require runtime; not re-probed).

Queries used: `grep terminalSettlement` over `src/farmbench`; `grep "export function bankruptcyReason"`; `grep "export function terminalSettlementPayout"`; direct reads of `season/attempt.ts:130-199,525-594`, `engine/fsa.ts:200-297`, `engine/scoring.ts:1420-1594`, `tools/registry/finance.ts:1495-1554`, `runner/invoke-guards.ts`, `runner/dispatcher.ts:1188-1212,1600-1619`.

Evidence-class summary: all enhancement-pass claims are **source-verified**. Dispositions: 4 confirmed, 0 corrected, 0 invalidated, 0 new.
