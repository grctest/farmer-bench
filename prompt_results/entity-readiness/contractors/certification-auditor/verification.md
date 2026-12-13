# Verification

## Method

- Source-only audit under `prompt_results/_rerun/RULES.md`: no test suite, no check chain, no dispatcher probe, no live model provider.
- Docs read: all non-test Markdown directly under `lat.md/` plus root `README.md` and `CHANGELOG.md`; certification-relevant: `compliance-trade.md`, `provenance-integrity.md`, `marketing-channels.md`, `events-markets.md`, `finance.md`, `finance-night.md`, `catalog-loaders.md`, `providers.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `scheduler.md`, `scoring.md`, `invariants.md`.
- Source read: `engine/certifications.ts` (full), `tools/registry/certification.ts` (full), `tools/registry/compliance.ts` (reinstate_certification), `catalog/data/certifications/certifications.json`, `engine/scoring.ts` (certification NAV), `engine/state/invariants-extra.ts#assertCertifications`, `engine/finance/lending-night.ts` (Night audit caller), `engine/observe-alerts.ts` (certification alerts), the six `resolveCertificationSale` call sites.
- Declared evidence configuration: seed `20260101`, ruleset `realism_v1`, default opening farm, 365-day horizon. **Not executed.**

## Evidence classes used

- source-verified: every material claim in this audit.
- committed-artifact / runtime-probed / historical: none used to establish current status.

## What was not verified

- Runtime audit draws and sale behaviour (not re-probed).
- Economic viability (no fixed-seed run).
- Multi-year transition memory across an actual year boundary (read in source: `startedAt`/`certifiedAt` persist; not run).

## Notes on prompt premises

- Transition years in the prompt (welfare 1, grass_fed 1, pollinator 2) do not match the current catalog (0/0/0). The catalog is the authority (CERT-06).
- The prompt's per-acre and premium numbers match the catalog (3000/1500/1500/1200/800/1000 and 18/9/8/10/12/6), and audit probabilities match (25/35/20/20/10/15).

## Environment

- Workspace readable throughout; no EIO retry or skipped path.
