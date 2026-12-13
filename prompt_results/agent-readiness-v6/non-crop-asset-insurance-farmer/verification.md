# Verification

## Method

1. Read the named docs: `information-programs.md` (Insurance), 
   `enterprise-economics.md` (Upkeep, insurance, and lending), `finance.md` and
   `finance-night.md` (Night settlement), `events-markets.md` (Events), plus
   `README.md` and `CHANGELOG.md`.
2. Re-derived from source first: `src/farmbench/engine/non-crop-insurance.ts`
   (read in full), `src/farmbench/tools/registry/insurance.ts` (enrolment,
   claim, renew, status), `src/farmbench/engine/finance/insurance-night.ts`
   (settlement caller), `src/farmbench/engine/finance/lending-night.ts`
   (premium caller), and the incident opener used as claim evidence.
3. Searched every named helper (`coinsurancePayoutCents`, `claimNoticeMet`,
   `underwriterInspection`, `nonCropLapsedYear`, `inspectNonCropPolicy`,
   `indemnityCentsFromPolicy`) for callers.

## Evidence classes

| Claim | Class |
| --- | --- |
| Policy maths, wiring, call sites | source-verified |
| Runtime claim outcomes | NOT CLAIMED - not re-probed |

## Not re-probed

No test suite, full check chain, dispatcher probe or live model provider was
run. The audit frame (seed `farmbench-audit-115`, standard ruleset, standard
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
