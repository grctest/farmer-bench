# Verification - pollinator friendly (`pollinator_friendly`)

## Fixed evidence coordinates

- Seed: `1`
- Ruleset: `realism_v1` (the sole ruleset, `src/farmbench/engine/run-config.ts#resolveRunConfig`)
- Opening scenario: `standard` (canonical `buildStartingState`: `F-001` 40 acres, cash 10,000,000 cents, operating line 5,000,000 cents, `baseAcres` corn 20 / soybean 16 / winter wheat 4, no stand, no field history)
- Horizon: 365 days / 1,460 ticks
- Evidence classes: source-verified, committed-artifact, runtime-probed (none), historical

No runtime probe was authorized, so every runtime behaviour in this pack is explicitly **not re-probed**.

## Checked (source-first)

- Read every non-test Markdown file directly under `lat.md/`, plus `README.md` and `CHANGELOG.md`, before the source audit; then re-read the certification sections of `compliance-trade.md`, `information-programs.md`, `marketing-channels.md`, `events-markets.md`, `finance-night.md`, `scoring.md`, `tool-catalog.md`, `tool-domains.md` and `tool-plumbing.md` against the code.
- Registry and dispatch: `TOOL_REGISTRY`, `certificationToolEntries`, `reinstate_certification`, `compile_audit_packet`, duplicate-name check (`TOOL_BY_NAME`), phase gates and the absence of `available` predicates.
- Engine: `src/farmbench/engine/certifications.ts` in full (status, reachability, coverage, premium, records, practice predicates, corroboration, audit, suspension, reinstatement, sale resolution), `compliance-state.ts`, `invariants-extra.ts#assertCertifications`, `scoring.ts` certification NAV bucket and haircuts, `marketing-contracts.ts`, `market-system.ts`, `ecosystem-markets.ts`, `operations-log.ts`, `spray-ticket-terms.ts`.
- Tools/settlement: `registry/certification.ts`, `registry/compliance.ts`, `registry/labor.ts` (`compile_audit_packet`, `assign_task records_filing`), `registry/records.ts`, `registry/markets-tool-sell-spot.ts`, `registry/markets.ts`, `registry/market-channels.ts`, `registry/logistics.ts`, `registry/markets-specialty.ts`, `livestock/registry-livestock-sales.ts`.
- Night wiring: `finance/lending-night.ts#settlementSweepsNight` calls `auditCertificationsNight`; `systems.ts` passes catalog certification definitions into the finance system.
- Observation: `observe-views.ts` (credentials slice, welfare and grass-fed cards), `observe.ts` (`buildObservation` wiring), `observe-alerts.ts` (certification deadlines), `registry/observe.ts#get_programs`.
- Catalog: `catalog/data/certifications/certifications.json` (pollinator row), `catalog/schemas.ts` pollinator literal, `catalog-loaders.md` / `catalog-domains.md` parser claims.
- Committed tests (read, not run): `tests/unit/admin-fixes-certification.test.ts`, `tests/unit/final-finance-certification-programs.test.ts`, `tests/unit/fail-closed-evidence.test.ts`, `tests/unit/narrow-seams.test.ts`, `tests/unit/entity-readiness/contractors-certification-auditor.test.ts`.

## Not checked

- No `bun test`, no check chain, no dispatcher probe, no model provider, no fixed-seed 365-day run. Runtime support and profitability are therefore unproven.
- No live audit draw, premium settlement, suspension or reinstatement was executed.
- Calibrated yield/price uncertainty was not resolved; stage 8 uses the opening APH and catalog price as planning assumptions only.

## Committed artifacts cited as dated evidence (not proof of current runtime)

- Catalog pollinator row: 6% premium, 1,000 c/acre, 1 record, 15% audit, 0 transition, seven crop ids.
- `tests/unit/admin-fixes-certification.test.ts:152-178` asserts field-history corroboration that current source cannot satisfy (PF-N2).
- `tests/unit/entity-readiness/contractors-certification-auditor.test.ts:631-658` is the only pollinator-specific test (apiary standing neutrality); `:660-690` asserts the certification NAV sign flip (PF-N10).
- `tests/unit/fail-closed-evidence.test.ts:36-89` exercises suspension and paid reinstatement (the path itself is verified in current source).

## Per-stage verdicts

| Stage | Verdict |
|---|---|
| 1 Identity and catalog | Partial |
| 2 Enrolment and eligibility | Partial |
| 3 Record and practice duties | Partial |
| 4 Sale resolution | Partial |
| 5 Live versus advisory | Pass (expiry path dead) |
| 6 Observation and alerts | Partial |
| 7 Failure modes and recovery | Partial |
| 8 Profit, invariants and repeatability | Not verifiable at runtime; source-derived only |

## Overall

- **Overall: Partially functional.**
- **Technical support:** real and wired, but not end-to-end sound (proration, practice attestation, record bounds, corroboration, observation).
- **Economic viability:** not established; source-derived arithmetic is negative on one honest bulk sale and positive only through the proration defect.

## Evidence classes

source-verified - committed-artifact - runtime-probed (none) - historical (prior reports only, used for preserved ids)
