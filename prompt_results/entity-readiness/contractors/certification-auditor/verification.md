# Verification

Source-first verification on 2026-12-28 against the current `src/`, `lat.md/` and catalog tree.
No `bun test`, no full check chain and no live model provider were run. No fixed-seed public-dispatcher probe was run, because the operator did not authorize one; every runtime-behaviour claim below is therefore marked `source-verified` or `not re-probed`.

## Recorded configuration

| Item | Value |
|---|---|
| Seed (declared only) | `certification-auditor-2026-12-28` |
| Ruleset | `standard` |
| Opening scenario | `buildStartingState` over the standard catalog |
| Horizon | 365 days (year 0); year-1 carryover for `organic` reasoned from source |
| Runtime probe | none |

## What was read

- All non-test Markdown under `lat.md/` (focus: `compliance-trade.md`, `provenance-integrity.md`, `marketing-channels.md`, `events-markets.md`, `finance.md`, `finance-night.md`, `catalog-loaders.md`, `providers.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `scheduler.md`, `scoring.md`, `invariants.md`, `tools.md`).
- Root `README.md` and `CHANGELOG.md`.
- `src/farmbench/engine/certifications.ts` (all 1,354 lines), `src/farmbench/tools/registry/certification.ts`, the certification portions of `compliance.ts`, `labour-management.ts`, `observe-alerts.ts`, `observe-views.ts`, `observe.ts`, `scoring.ts`, `invariants-extra.ts`, `tick.ts`, `systems.ts`, `finance-system.ts`, `finance/lending-night.ts`, `finance/compliance-night.ts`, `reputation.ts`, `ledger.ts`, `active-domains.ts`, and the sale outlets `markets-tool-sell-spot.ts`, `markets.ts`, `markets-specialty.ts`, `market-channels.ts`, `logistics.ts`, and `livestock/registry-livestock-sales.ts`.
- `src/farmbench/tools/registry.ts` (`TOOL_REGISTRY`, `TOOL_BY_NAME`, `providerVisibleTools`, `availableToolsForState`, `exportToolSchemas`), `src/farmbench/catalog/data/certifications/certifications.json`, `src/farmbench/catalog/data/markets/markets.json`, `src/farmbench/tools/input-schema-fallbacks.ts`.
- Committed test files for context only (not executed): `tests/unit/entity-readiness/contractors-certification-auditor.test.ts`, `tests/unit/engine/wave-i-certifications-programs.test.ts`.

## Source anchor verification

| Anchor | Present | Exported | Note |
|---|---|---|---|
| `src/farmbench/engine/certifications.ts#certificationAuditFires` | yes | yes | annual per-application draw |
| `src/farmbench/engine/certifications.ts#auditCertificationsNight` | yes | yes | Night caller in `settlementSweepsNight` |
| `src/farmbench/engine/certifications.ts#certificationRecordsComplete` | yes | yes | consumed by `certificationPremiumPct`, `resolveCertificationSale`, readouts, Night audit |
| `src/farmbench/engine/certifications.ts#suspendCertification` | yes | yes | Night, sale and packet paths |
| `src/farmbench/engine/certifications.ts#resolveCertificationSale` | yes | yes | 7 sale-outlet call sites |
| `src/farmbench/engine/certifications.ts#reinstateCertification` | yes | yes | one live caller: `reinstate_certification` |
| `src/farmbench/engine/certifications.ts#certificationRecordsComplete` | yes | yes | live gate |
| `src/farmbench/tools/registry.ts#exportToolSchemas` | yes | yes | exports admitted provider-visible tools |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | credentials slice via `observe-views.ts` |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | post-tick invariant hub |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | fee, reinstatement and fine posting |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | certification NAV bucket |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | delegates `assertCertifications` |
| `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE` | yes | yes | unrelated to certification face (no certification caller) |
| `src/farmbench/engine/certifications.ts#POLLINATOR_LOW_DRIFT_MIN_BUFFER_M` | yes | yes | pollinator practice gate |
| `src/farmbench/engine/certifications.ts#certificationHabitatWorkRecorded` | yes | yes | pollinator practice gate |

## Catalog terms verified (`committed-artifact`, re-read from current JSON)

| id | transition_years | audit_probability_pct | premium_pct | fee_cents_per_acre | annual_record_requirement |
|---|---|---|---|---|---|
| organic | 3 | 25 | 18 | 3000 | 1 |
| organic_transitional | 0 | 35 | 9 | 1500 | 2 |
| welfare_certified | 0 | 20 | 8 | 1500 | 1 |
| grass_fed | 0 | 20 | 10 | 1200 | 1 |
| local_csa | 0 | 10 | 12 | 800 | 1 |
| pollinator_friendly | 0 | 15 | 6 | 1000 | 1 |

All six match the prompt's published terms exactly.

## Static checks and negative proofs

- `rg -n "hire_inspector" src/` → no registered tool, alias or handler; only UI/comment references and unrelated `inspectorSignoff` arguments exist.
- Tool names containing `cert`/`inspect`/`audit`: `apply_certification`, `get_certifications`, `log_certification_record`, `reinstate_certification`, `compile_audit_packet`; no booked inspector and no capacity/slot table.
- `TOOL_BY_NAME` construction throws on duplicate tool names, so the registry itself guarantees single registration.
- `assertProgramsState` rejects duplicate `programsState.applications` strings — this is the mechanism behind CA-01.
- `reinstateCertification` constructs `restored` without `records` (source-read lines 1068–1106) — CA-02.
- `certificationRecordsComplete` counts records per year without uniqueness or corroboration matching — CA-03.
- `certificationExpectedRecords` arithmetic yields 1 at certification for `organic`, while `certificationRecordsComplete` requires years 0–3 (4 records) — CA-04.
- `resolveCertificationSale` applies the 200-units/acre cap even when `livestockOnly` is true, while `prorationBasis` states it is not volume-capped — CA-05.
- All seven sale outlets call `resolveCertificationSale` with the persisted `extendedSystems.certifications` state and multiply the settled unit price by `(1 + premiumPct/100)` exactly once.
- `settlementSweepsNight` consumes `ctx.certificationDefinitions` populated from `catalog.certifications.certifications` in `systems.ts`, and `createFinanceSystem` runs it only on the `night` phase.

## Not verified (runtime)

- Fixed-seed 365-day terminal run, season profitability, organic carryover into year 1, and tool-dispatch round-trips were **not probed**. Source-derived arithmetic only.
- The prompt's operator-note caveat "the audit-schedule readout lists per-day draws" was checked and is **stale**: `seededAuditSchedule` returns only `{basis, bookable, seedBound, auditProbabilityPct}`.
- The caveat "local_csa needs an outlet flag" is **partially stale**: `src/farmbench/catalog/data/markets/markets.json` declares `"requires_certification": "local_csa"` on the `food_hub` channel; the premium is still outlet-limited to channels that declare that flag.

---

## Post-implementation verification (2026-12-31)

Commands run for this implementation pass (targeted only; no full-suite or whole-repo runs):

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/contractors-certification-auditor.test.ts` | **34 pass, 0 fail** (includes new CA-01/CA-06, CA-07/CA-08/CA-11/CA-12 regressions) |
| `bun test tests/unit/entity-readiness/certifications-grass-fed.test.ts tests/unit/entity-readiness/certifications-organic.test.ts` | **44 pass, 0 fail** |
| `bun test tests/unit/admin-fixes-certification.test.ts` | **9 pass, 0 fail** (C-08 stale expectation updated for CA-08) |
| `bun test tests/unit/sales-readiness-certification-premium.test.ts` | **8 pass, 0 fail** |
| `bunx biome check <10 touched source/test files>` | pass (warnings/infos only, no errors) |
| `bunx tsc --noEmit -p <scoped tsconfig for the touched files>` | pass (exit 0) |
| `bun test tests/unit/engine/wave-i-certifications-programs.test.ts` | 9 pass, 3 fail — pre-existing unrelated failures (ARC/PLC stacking, EQIP `INVARIANT_VIOLATION`, custom work `recordedCents`); not caused by the touched certification changes |

Notes on changes made in this pass:
- `certifications.ts`: added shared `certificationAuditResolved`; `auditCertificationsNight` skips resolved application-years, dedupes appended markers, and no longer writes `lastAuditPassed: false` on skipped draws; `resolveCertificationSale` skips an already-resolved year.
- `labour-management.ts#applyCertificationInspection`: skips already-resolved application-years.
- `registry/certification.ts`: `get_certifications` `auditOutcome` prefers the skip marker; `availablePrograms` adds `practiceReady`/`practiceReason`.
- `observe-views.ts` / `observe.ts`: observation `availablePrograms` adds `eligibleAcres`, `practiceReady`, `practiceReason`.
- `state/invariants-extra.ts#assertCertifications`: bounded suspension/audit fields.
- `tools/registry.ts`: `apply_certification` required-identifier alternative.
- `registry/compliance.ts#reinstate_certification`: documents the "no re-audit in the same crop year" rule.

Known artifact staleness: `api-manifest.json` and golden observation hashes covering `credentials.availablePrograms` were not regenerated; they are stale relative to the added `practiceReady`/`practiceReason`/`eligibleAcres` observation fields (no regeneration per task instructions).
