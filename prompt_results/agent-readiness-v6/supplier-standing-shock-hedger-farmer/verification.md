# Verification

## Method

1. Read the named docs: `events-markets.md` (Supply shocks and competitors),
   `community-welfare.md` (Counterparty reputation), `finance.md` (Credit and
   debt), `machinery-labor.md` (Inputs and upkeep), `marketing-channels.md`
   (Input market quote derivation), plus `README.md` and `CHANGELOG.md`.
2. Re-derived from source first: `src/farmbench/engine/supply-shocks.ts`
   (records, rationing, pricing, expiry, advance), 
   `src/farmbench/engine/input-supplier-standing.ts`, 
   `src/farmbench/engine/input-market.ts` (quote and order paths, cancellation),
   `src/farmbench/tools/registry/market-input-quote.ts`, and
   `src/farmbench/tools/registry/finance-credit.ts` (hold write/read/clear).
3. Searched each named helper for callers and checked both read and order paths.

## Evidence classes

| Claim | Class |
| --- | --- |
| Shock maths, standing writers, hold gating, quote/order parity | source-verified |
| Runtime procurement outcomes | NOT CLAIMED - not re-probed |

## Not re-probed

No test suite, full check chain, dispatcher probe or live model provider was
run. The audit frame (seed `farmbench-audit-119`, standard ruleset, standard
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
