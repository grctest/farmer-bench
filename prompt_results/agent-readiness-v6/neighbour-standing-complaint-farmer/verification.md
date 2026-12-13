# Verification

## Method

1. Read the named design docs: `community-welfare.md` (Community standing,
   Food-bank donation outlet), `crop-operations.md`/`compliance-trade.md` (label
   and drift gates), `marketing-channels.md` (Direct channels), plus
   `events-markets.md`, `finance.md`, `finance-night.md`, `information-programs.md`,
   `README.md` and `CHANGELOG.md`.
2. Re-derived from source first: `src/farmbench/engine/community.ts` (drift,
   complaint, donation and sale-block sections), `src/farmbench/tools/registry/community.ts`
   (tool handlers), `src/farmbench/engine/crop-interventions.ts` (drift call
   site), `src/farmbench/engine/application-constraints.ts` (shared drift
   decision), and the state invariants.
3. Searched every named helper for callers and checked both success and
   rejection branches.

## Evidence classes

| Claim | Class |
| --- | --- |
| Schemas, handlers, engines, callers, constants | source-verified |
| Prior NSC-01 defect | historical claim, re-checked and now resolved (source-verified) |
| Runtime behavior / profitability | NOT CLAIMED - not re-probed |

## Not re-probed

No test suite, full check chain, dispatcher probe or live model provider was
run. The audit frame (seed `farmbench-audit-112`, standard ruleset, standard
opening, 365 days) is declared for a future probe, not executed.

## Environment

- No EIO was encountered.
- `rg` is unavailable; the built-in grep tool was used.
- The prompt's implementation-map files `agent-readiness.md`,
  `remediation-state.md`, `code-quality-improvements.md` and `navigation.md`
  are absent from this checkout; treated as the post-remediation doc set.

## Scope

Agentic farming operations only; no source, test, catalog, config or `lat.md/`
file was modified.
