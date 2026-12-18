# Verification - `organic` entity audit

## Audit identity

- **Prompt:** `prompts/plan-prompt/certification-01-organic.md`
- **Entity:** the `organic` certification (USDA Organic), `src/farmbench/catalog/data/certifications/certifications.json:4-32`.
- **Audit date:** 2026-12-18.
- **Mode:** read-only, source-first. No source, test, catalog, configuration or `lat.md/` file was modified. Only files under `prompt_results/entity-readiness/certifications/organic/` were written.

## Fixed scenario reasoned about

| Knob | Value | Source |
|---|---|---|
| Seed | `1` (fixed-mode fallback; no seeded draw executed) | `src/farmbench/settings.ts#resolveSeed` |
| Ruleset | `realism_v1` | `src/farmbench/engine/run-config.ts#resolveRunConfig` |
| Difficulty | `standard` (default; 10M cents starting capital) | `src/farmbench/runner/difficulty.ts#DIFFICULTY_TIER_CONFIGS` |
| Opening scenario | `standard` (canonical) | `src/farmbench/engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID` |
| Horizon | 365 days / 1,460 ticks; year 0, days 1-365 | `src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR`, `src/farmbench/season/manager.ts#SEASON_HORIZON_DAYS` |
| Opening farm | 40 leased acres, one field, cash 10,000,000c, line 5,000,000c | `src/farmbench/engine/scenario.ts#buildStartingState` |

No run was executed. Every economic number in this pack is source-derived arithmetic on this scenario.

## Evidence classes

| Class | Count in this pack | Meaning |
|---|---|---|
| `source-verified` | all findings and stage traces | Read in the current source at the cited symbol |
| `committed-artifact` | catalog rows, scripted drivers, docs | Dated checked-in evidence, not proof of runtime behaviour |
| `runtime-probed` | **0** | No probe was authorised or run |
| `historical` | prior finding ids only | Never used to establish current status |

## Sources read

### Design docs (`lat.md/` non-test Markdown)

Read in full while forming this audit: `compliance-trade.md`, `information-programs.md`, `marketing-channels.md`, `events-markets.md`, `finance-night.md`, `scoring.md`, `tool-catalog.md`, `tool-domains.md`, `tools.md`, `state-model.md`, `simulation.md`, `finance.md`, `persistence.md`, `error-model.md`, `invariants.md`, `tool-plumbing.md`, `architecture.md`, `public-api.md`, `agent-memory.md`, `api-barrels.md`, `catalog-domains.md`, `catalog-loaders.md`, `catalog.md`, `cli-and-operations.md`, `cli-commands.md`, `core-primitives.md`, `community-welfare.md`, `crop-operations.md`, `engine-support.md`, `design-decisions.md`, `enterprise-economics.md`, `season-workflows.md`, `scheduler.md`; plus root `README.md` and the recent sections of `CHANGELOG.md`.

Not read line-by-line: the remaining long-form domain docs (`crops.md`, `livestock.md`, `livestock-systems.md`, `flowers.md`, `land-water.md`, `machinery-labor.md`, `nutrient-herd-detail.md`, `environmental-systems.md`, `operator-dashboard.md`, `persistence-formats.md`, `precision-agronomy.md`, `provenance-integrity.md`, `providers.md`, `runner-internals.md`, `runner-scripts.md`, `scripts-and-tooling.md`, `spatial-internals.md`, `spatial-realism.md`, `state-seams.md`, `testing.md`, `validity.md`, `validity-evidence.md`, `weather.md`, `web-client.md`, `glossary.md`, `lat.md`). They do not carry the certification contract; the whole tree was grep-checked for `organic`/`certification` references and the hits were followed. `lat.md/tests/**` and `lat.md/.cache/**` were excluded as the prompt requires.

### Source files traced

- `src/farmbench/engine/certifications.ts` (whole file)
- `src/farmbench/tools/registry/certification.ts` (whole file)
- `src/farmbench/catalog/data/certifications/certifications.json` (whole file)
- `src/farmbench/catalog/certifications.ts`, `src/farmbench/catalog/schemas.ts` (certification schema)
- `src/farmbench/engine/state/compliance-state.ts`, `src/farmbench/engine/state/invariants-extra.ts#assertCertifications`
- `src/farmbench/engine/scoring.ts` (NAV bucket and reconciliation), `src/farmbench/engine/state/nav.ts`
- `src/farmbench/engine/observe-views.ts` (sales credentials, welfare/grass-fed cards, build tail)
- `src/farmbench/engine/observe.ts` (observation assembly)
- `src/farmbench/engine/observe-alerts.ts` (certification deadlines)
- `src/farmbench/engine/compliance.ts` (`complianceRequirements`, `recordViolation`), `src/farmbench/engine/finance/compliance-night.ts` (inspection lottery)
- `src/farmbench/engine/finance/lending-night.ts` (Night audit caller), `finance-system.ts`, `engine/systems.ts`
- `src/farmbench/engine/labour-management.ts` (inspection packet, packet audit)
- `src/farmbench/tools/registry/labor.ts` (records_filing chore, compile_audit_packet)
- `src/farmbench/tools/registry/compliance.ts` (reinstate_certification)
- `src/farmbench/tools/registry/finance.ts` (certification deadline list)
- `src/farmbench/tools/registry/markets.ts`, `markets-tool-sell-spot.ts`, `market-channels.ts`, `markets-specialty.ts`, `logistics.ts`, `tools/livestock/registry-livestock-sales.ts` (all seven `resolveCertificationSale` call sites)
- `src/farmbench/engine/marketing-contracts.ts` (forward delivery settlement)
- `src/farmbench/tools/registry.ts`, `src/farmbench/tools/registry-types.ts`, `src/farmbench/runner/tool-validation.ts`, `src/farmbench/runner/dispatcher.ts` (registration, normalization, validation, commit)
- `src/farmbench/engine/scenario.ts` (standard opening), `src/farmbench/season/attempt.ts` (fresh run per attempt)
- `src/farmbench/engine/profit-opportunities.ts`, `src/farmbench/core/rng.ts`, `src/farmbench/core/clock.ts`, `src/farmbench/engine/elevator.ts#settlementCashReconciliation`
- `src/farmbench/runner/scripted.ts#certification_welfare_sale` (committed artifact)
- `src/farmbench/runner/conduct.ts`, `src/farmbench/runner/personas.ts` (certification conduct reads)

## Checks performed

- One-registration check for `apply_certification`, `log_certification_record`, `get_certifications`, `reinstate_certification`; duplicate names would throw at registry construction.
- Provider visibility and phase/availability gates for every certification tool.
- Exported-schema versus handler-surface check for the certification tools (`answers` rejected, `notes` tolerated by the migration set, `confirm` honoured).
- Every caller of `recordCertificationPractice`, `certificationAuditFires`, `suspendCertification`, `certificationRecordsComplete`, `certificationPremiumPct`, `activeCertifications`, `resolveCertificationSale`.
- Night wiring from `createStandardSystems` -> finance composer -> `settlementSweepsNight` -> `auditCertificationsNight`.
- Sale-path coverage: seven `resolveCertificationSale` call sites versus forward-contract delivery settlement.
- Success and rejection/rollback paths for enrolment, record filing, sale audit, packet audit, reinstatement, fine settlement.
- Units and integer handling: acres versus sale units; per-acre fee rounding; premium percentage rounding at each sale.
- Duplicate and idempotency: enrolment dedupe, audit yearly marker, fraud fine marker, elevator reconciliation, duplicate record evidence.
- Phase/horizon boundaries: ordinal arithmetic at day 365, suspension of 365 days, `certifiedAt` across years.
- Persistence across a tick/phase: the application rides `extendedSystems` through normal state spreads and the invariant hub; a year boundary is only crossable in a multi-year run.
- NAV and scoring: `certificationNavCents` in `collectRawSums`, `assembleNav`, `navAssetTotalCents`, forced haircut 0, and the suspension/lapse sign swing.

## Checks deliberately not run

| Check | Reason |
|---|---|
| `bun test` / any test file | The prompt forbids running tests; this is a read-only audit. |
| The full check chain (`bun run check`, lint, typecheck, architecture, size gates) | The prompt forbids the check chain. |
| Public-dispatcher probe | Optional per the prompt, and only with explicit operator authorisation; none was given. |
| Live model provider | The prompt forbids it; no provider was contacted. |
| Any engine execution / RNG draw | No probe was authorised, so no seeded value (audit day, fine, NAV) is measured; audit probability and determinism are reported from source. |

## Limits and confidence

- The 365-day organic loop can be closed as an **impossibility** from source arithmetic: an application started on day 1 certifies at ordinal 1096, after day 365, and every premium/audit path requires `certified`. That is a proof about the horizon, not a claim that a dispatcher path succeeded.
- Multi-year behaviour (records required at certification, suspension/lapse NAV, forward-delivery premium) is reasoned from source in a hypothetical continuation past day 1096; it is not exercised by the fixed 365-day scenario.
- Committed artifacts (catalog rows, scripted drivers, docs) are dated evidence: they were read as-is and not re-generated.
- Prior reports were consulted after the source findings were formed, only to preserve finding ids (CER-02, CER-03, CER-07, CER-10, CER-11). The previous organic pack was incomplete (several stage stubs) and was overwritten; none of its conclusions was used as current status.

## How an authorised operator could probe this (not run)

```sh
# 1) In-year organic enrolment and readouts (fixed seed, standard opening)
bun run farmbench -- run --driver ai ...   # or the play CLI with a fixed --seed
#    call get_certifications, then apply_certification {certification:'organic'}
#    -> CONFIRM_REQUIRED (1095 days), then with confirm:true -> OK, cash -120000c
#    then get_certifications -> status applying, unreachableThisRun true

# 2) Multi-year continuation (engine supports horizonDays > 365)
#    run 1200 days, enrol on day 1, file records for years 0-3, inspect
#    certificationStatus on day 1096, then sell a covered crop with complete records.

# 3) Premium consistency
#    compare one 400-bu sale with ten 40-bu sales of the same lot on a 40-acre claim.

# 4) Packet audit
#    compile_audit_packet {enforceInspection:true} on a certified claim with one
#    missing record; inspect the returned data for the seed and the fine/violation.
```

## Deliverable map

| File | Role |
|---|---|
| `README.md` | Index, fixed scenario, verdicts, finding counts |
| `stage-01-identity-catalog.md` ... `stage-08-profit-invariants.md` | One document per prompt section-3 stage, each with an evidence matrix and full trace |
| `findings-and-fixes.md` | 25 ranked findings with exact fixes and positive/negative regression scenarios |
| `verification.md` | This file: sources, checks, omissions, limits |
