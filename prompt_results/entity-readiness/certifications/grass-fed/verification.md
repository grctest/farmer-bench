# Verification methodology and limits

## What this audit is

A source-first, read-only audit of the single `grass_fed` certification in FarmBench. It re-derives current reality from the working tree, forms its own findings first, and only then maps them to preserved open ids from the prior report. It makes no claim of runtime success.

## Fixed reasoning coordinates

| Knob | Value |
|---|---|
| Seed | `grass-fed-audit-2026` (declared; no RNG draw was evaluated) |
| Ruleset | `realism_v1` (single mode; 1 m zones + grid; livestock detail `individual`) |
| Opening scenario | canonical `standard`: 40-acre starting lease `F-001`, layer herd `H-001` (60 head), 10,000,000 cents cash, year 0 day 1 morning tick 0 |
| Horizon | 365 days / 1,460 ticks, plus a year-2 boundary pass for durability and repeatability reasoning |

The seed is recorded for completeness only: without an authorized probe there is no seeded evidence to reproduce. Every claim below is a static read or arithmetic.

## Evidence classes used

- **source-verified** - read directly in the current working tree: engine modules, tool registries, state types and catalog JSON.
- **committed-artifact** - read from `lat.md/*`, `README.md`, `CHANGELOG.md`, or committed tests. These are dated evidence, not proof that today's source behaves identically.
- **runtime-probed** - **none**. No dispatcher call, test, check chain or model provider was run, per the operator constraints.
- **historical** - prior report ids (`CER-02`, `CER-07`, `CER-13`) and changelog statements, used only for continuity and context.

## Repository basis

- HEAD `4c62961e38f42ee96f835bfa86c49eb29e50672b`, dated 2026-12-16, message "updates to plans and code".
- The working tree has uncommitted modifications (including `CHANGELOG.md`, `docs/reference/tools.json` and registry files). This audit reads the working tree as it stands; a later commit could change it.
- No source, test, catalog, configuration or `lat.md/` file was modified. Only files under `prompt_results/entity-readiness/certifications/grass-fed/` were written.

## Doc coverage

All non-test Markdown files directly under `lat.md/` were enumerated (58 files, excluding `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Documents with any bearing on certification, livestock, grazing, sale, settlement, NAV, tools or state were read in full (`compliance-trade`, `information-programs`, `marketing-channels`, `events-markets`, `finance`, `finance-night`, `scoring`, `tool-catalog`, `tool-domains`, `tools`, `tool-plumbing`, `simulation`, `state-model`, `state-seams`, `invariants`, `architecture`, `catalog`, `catalog-loaders`, `catalog-domains`, `livestock`, `livestock-systems`, `land-water`, `scheduler`, `design-decisions`, `error-model`, `engine-support`, `enterprise-economics`, `season-workflows`, `glossary`, `core-primitives`, `api-barrels`, `persistence`, `provenance-integrity`, `validity`, `precision-agronomy`, `crop-operations`, `crops`, `nutrient-herd-detail`). The remaining UI/spatial/provider/testing documents were screened by content search for `certification`/`grass`; the only additional hits were UI desk descriptions (`web-client.md`), test summaries (`lat.md/tests/**`, excluded), and cached parse artifacts (excluded). No additional grass-fed authority was found outside the documents read.

## Section-4 verification checklist

| Requested check | Result | Evidence |
|---|---|---|
| `certifications.ts#certificationStatus` | present; clock-derived; suspension and expiry branches; stored label only a fallback | source-verified |
| `#certificationUnreachableThisRun` | present; `transition_years*365 > 365-day`; honest for the one-year horizon; ignores multi-year horizons | source-verified |
| `#certificationCoversCrop` | present; product ids first, then feed crops excluded for livestock programs | source-verified |
| `#certificationPremiumPct` | present; best active rate; record gate; livestock not prorated; processor gate; `local_csa` outlet match | source-verified |
| `#certificationRecordsComplete` | present; per calendar year; used by sale, audit, views, packet | source-verified |
| `#resolveCertificationSale` | present; seven call sites; audit, fine, withheld notice, `preAuditState` rollback | source-verified |
| `certifications.json` grass-fed row | present: 0 transition, 10%, 1,200c/acre, 1 record, 20% audit, 4 products | source-verified |
| `#ORGANIC_TRANSITIONAL_DEFINITION` | present; reachable/unreachable ids distinguished; not duplicating the catalog row | source-verified |
| `programs.ts#fsaEligibility` | present; used by `fsaEligibilityForState` readout and `fsaPaymentReadout` | source-verified |
| `programs.ts#arcPaymentCents` | present; shared by readout and `postFsaArcPlc` | source-verified |
| `programs.ts#crpEnrollmentEffects` | present; advisory readout in `leases.ts` | source-verified |
| `programs.ts#allocateExtendedPrograms` | present; public barrel only, no internal caller (matches docs) | source-verified |
| `programs.ts#postFsaArcPlc` | present; called by Night `settlementSweepsNight` | source-verified |
| `registry/certification.ts` / `registry/programs.ts` wiring | three certification tools registered once; programs tools separate | source-verified |
| `observe.ts#buildObservation` | includes grass-fed card, sales slice and welfare card | source-verified |
| `invariants.ts#assertStateInvariants` | calls `assertCertifications`; structural only | source-verified |

## Cross-cutting checks performed

- **Success and rejection paths:** every `apply_certification`, `log_certification_record`, `reinstate_certification` and livestock-sale rejection was read; rejection returns the original or `preAuditState`.
- **Duplicate registrations:** registry-wide name search found one entry each for `apply_certification`, `log_certification_record`, `get_certifications`, `reinstate_certification`, `compile_audit_packet`.
- **Schema parity:** `apply_certification` schema versus handler reads (mismatch: `answers`, `notes`); `sell_product` schema versus `sellLivestockProduct` reads (missing `outlet`); `log_certification_record` aliases all read.
- **Caller-controlled economics:** price, premium, grade and outlet override keys are rejected or echoed; the surviving caller control is the `acres` argument (GFA-02).
- **Units and integer quantities:** milk/wool lb, cull/lamb head or kg, integer quantity gate; fee is integer cents after rounding (GFA-01 for the zero case).
- **ID uniqueness:** application id `CERT-<year>-<day>-<len+1>`; violation ids from `recordViolation`; no collision path found within a run.
- **Phase/horizon boundaries:** all mutation tools `M/A/E`; `get_certifications` `*`; reachability arithmetic at day 1 and day 365.
- **Persistence across a tick:** certification state is in hashed `FarmState`; status is derived from the clock; `assertCertifications` runs at Night close and snapshot reads.

## What could not be verified (and why)

1. **Runtime dispatcher success.** No probe authorized. Source wiring is not execution.
2. **Seeded audit outcomes.** The RNG was not evaluated for the declared seed.
3. **A fixed-seed 365-day run reaching terminal state without harness faults.** No run was performed; `GFA-01` is a source-proven harness-fault input, so this cannot be asserted.
4. **Entity profitability.** No run, and no committed grass-fed reference-year artifact. The economic result is source arithmetic only.
5. **Whether committed tests pass.** `tests/unit/engine/grass-fed-certification-livestock.test.ts` exists as a committed artifact (9 tests per `lat.md/tests/unit-engine.md`) but was not run. It covers coverage, processor premium, non-processor withholding, grain exclusion, grazing-herd eligibility, the observation card and the milk sale; it does not cover the enrolment tool path, record filing, audit/suspension, reinstatement, NAV, or year boundaries.

## Reading this folder

Each stage document follows the prompt's trace order: public tool/action and schema, registration/availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, evidence class. `findings-and-fixes.md` is the single register with fixes and positive/negative regression scenarios. Nothing in this folder should be read as having been executed.
