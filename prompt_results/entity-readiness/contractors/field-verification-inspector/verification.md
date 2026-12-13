# Verification

## Method

- Source-only audit under `prompt_results/_rerun/RULES.md`: no test suite, no check chain, no dispatcher probe, no live model provider.
- Docs read: all non-test Markdown directly under `lat.md/` plus root `README.md` and `CHANGELOG.md`; verification-relevant: `compliance-trade.md`, `provenance-integrity.md`, `precision-agronomy.md`, `crop-operations.md`, `state-seams.md`, `information-programs.md`, `finance.md`, `finance-night.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `scheduler.md`, `scoring.md`, `invariants.md`.
- Source read: `engine/verification.ts` (full), `tools/registry/scheduler.ts#verify_field`, `tools/registry/advanced-systems.ts#verify_ecosystem_credits`, `engine/ecosystem-markets.ts#verifyEcosystemCreditsFromState/#ecosystemEvidenceValid`, `engine/observe-alerts.ts` (verification fields), `engine/scoring.ts` (traceability credit), `engine/state/foundation-seams.ts#VERIFY_CHECK_KINDS`, `engine/state/invariants.ts`.
- Declared evidence configuration: seed `20260101`, ruleset `realism_v1`, default opening farm, 365-day horizon. **Not executed.**

## Evidence classes used

- source-verified: every material claim in this audit.
- committed-artifact / runtime-probed / historical: none used to establish current status.

## What was not verified

- Runtime dispatcher behaviour and capacity allocation (not re-probed).
- Economic viability (no fixed-seed run).
- Whether a delegated verification path ever writes `reworkComplete` at runtime (grep shows no source writer).

## Notes on prompt premises

- The prompt says H-1 is resolved. The clearing condition exists, but no writer sets `reworkComplete`, so an ISSUE is still effectively permanent in-year (VER-02).
- The prompt caveat about the STANDALONE-AUDIT capacity bypass matches source (VER-06).
- Docs undercount check kinds: the tool schema enumerates all eight (`VERIFY_CHECK_KINDS`); the audit documents eight.

## Environment

- Workspace readable throughout; no EIO retry or skipped path.
