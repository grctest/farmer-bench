# Verification

## Method

1. Read the named docs: `community-welfare.md` (Counterparty reputation,
   Community standing), `compliance-trade.md` (Chain audit and verification),
   `marketing-channels.md` (Elevator and freight), plus `finance.md`,
   `finance-night.md`, `information-programs.md`, `README.md`, `CHANGELOG.md`.
2. Re-derived from source first: `src/farmbench/engine/reputation.ts`,
   `src/farmbench/engine/buyer-standing.ts`, `src/farmbench/engine/elevator.ts`
   (ticket/reputation seams), `src/farmbench/engine/consultation.ts` (fees),
   `src/farmbench/engine/market-system.ts`, and every `buyerStandingBlock`
   caller.
3. Searched each named helper for callers and checked both success and refusal
   branches.

## Evidence classes

| Claim | Class |
| --- | --- |
| Multiplier formulas, keys, blocks, fee wiring | source-verified |
| Runtime sale/elevator outcomes | NOT CLAIMED - not re-probed |

## Not re-probed

No test suite, full check chain, dispatcher probe or live model provider was
run. The audit frame (seed `farmbench-audit-114`, standard ruleset, standard
opening, 365 days) is declared for a future probe, not executed.

## Environment

- No EIO was encountered.
- `rg` is unavailable; the built-in grep tool was used.
- `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`
  and `navigation.md` are absent from this checkout's `lat.md/`; treated as the
  post-remediation doc set.

## Scope

Agentic farming operations only; no source, test, catalog, config or `lat.md/`
file was modified.
