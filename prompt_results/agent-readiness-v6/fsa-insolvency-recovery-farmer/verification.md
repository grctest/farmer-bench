# Verification

## Method

1. Read the named docs: `information-programs.md` (Insolvency and support),
   `finance.md` (Obligations, tax, and bankruptcy; Ledger), `scoring.md`
   (NAV and outcomes), `finance-night.md`, plus `README.md` and `CHANGELOG.md`.
2. Re-derived from source first: `src/farmbench/engine/fsa.ts` (read in full),
   `src/farmbench/engine/scoring.ts` (`bankruptcyReason`,
   `terminalSettlementPayout`), `src/farmbench/season/attempt.ts`
   (`terminalSettlementPosting`), `src/farmbench/tools/registry/finance.ts`
   (`get_insolvency_status`, `get_fsa_payment`), `src/farmbench/runner/dispatcher.ts`
   and `src/farmbench/runner/invoke-guards.ts` (freeze).
3. Searched every named helper for callers and checked both read and effectful
   paths.

## Evidence classes

| Claim | Class |
| --- | --- |
| Priority order, recovery walk, discharge math, freeze, posting caller | source-verified |
| Identical hashes on replay | NOT CLAIMED - not re-probed |
| Runtime insolvency day / payout | NOT CLAIMED - not re-probed |

## Not re-probed

No test suite, full check chain, dispatcher probe or live model provider was
run. The audit frame (seed `farmbench-audit-121`, standard ruleset, standard
opening, 365 days) is declared for a future probe, not executed. No insolvency
trigger was reached or claimed.

## Environment

- No EIO was encountered.
- `rg` is unavailable; the built-in grep tool was used.
- `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`
  and `navigation.md` are absent from this checkout's `lat.md/`; treated as the
  post-remediation doc set.

## Scope

Agentic farming operations only; no source, test, catalog, config or `lat.md/`
file was modified.
