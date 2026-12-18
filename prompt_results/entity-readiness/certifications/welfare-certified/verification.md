# Verification - welfare certified audit

## Method

This is a **source-first, read-only audit** of the single entity
`welfare_certified` against the checked-out FarmBench tree.

Sequence actually followed:

1. Read the audit prompt in full.
2. Read the design documents: every non-test Markdown file directly under
   `lat.md/` (excluding `lat.md/tests/**` and `lat.md/.cache/**`), plus root
   `README.md` and `CHANGELOG.md`.
3. Re-derived current behavior from source, starting at the certification
   engine and tool registry and following every caller of the named helpers
   (`certificationStatus`, `certificationUnreachableThisRun`,
   `certificationCoversCrop`, `certificationPremiumPct`,
   `certificationRecordsComplete`, `resolveCertificationSale`,
   `recordWelfareReputation`, `auditCertificationsNight`,
   `suspendCertification`, `reinstateCertification`).
4. Checked the catalog rows, the opening state, the phase clock, the Night
   composer, observation builders, invariants, scoring and the dispatch
   boundary.
5. Consulted prior audit folders only afterwards, to reconcile ids.

No source, test, catalog, configuration or `lat.md/` file was modified.

## Constraints observed

| Constraint | Status |
|---|---|
| Do not run tests | no test was run |
| Do not run the check chain | no check was run |
| Do not call a live model provider | no provider was called |
| Do not modify source/tests/catalogs/config/lat.md | none modified |
| Runtime probe only with explicit authorization | not authorized, so none was made |
| Work source-first before prior reports | done; prior folders consulted last |

## Fixed framing

- Seed: `1` (documented fixed-mode fallback in `settings.ts#resolveSeed`).
- Ruleset: `realism_v1` (the only ruleset, `run-config.ts#resolveRunConfig`).
- Opening: canonical `standard` opening (`scenario.ts#buildStartingState`):
  40-acre starting lease, field `F-001`, 60 layers `H-001`, 10,000,000 cents
  cash, 5,000,000-cent operating line.
- Horizon: 365 days = 1,460 ticks, four phases per day, start year 0 day 1
  morning (`core/calendar.ts`, `clock.ts#initialClock`).

No run was executed, so the seed is only the replay coordinate a future
authorized probe would use.

## What was verified, and how

| Claim area | Class | Basis |
|---|---|---|
| `welfare_certified` catalog terms (8%, 1,500c/ac, 1 record, 20% audit, 0 transition, 9 product ids) | committed-artifact | `catalog/data/certifications/certifications.json` |
| Catalog loader/cross-reference acceptance | source-verified | `catalog/certifications.ts`, `catalog/loader.ts` L632-660 |
| Tool registration, phase, availability, schema | source-verified | `tools/registry/certification.ts`, `tools/registry.ts` |
| Welfare enrolment gate | source-verified | `certifications.ts#certificationPracticeReady` L441-470 |
| Opening welfare score 80 | source-derived arithmetic | `livestock-welfare.ts#herdWelfare` over the opening herd and housing defaults |
| Fee posting and dated application record | source-verified | `certification.ts` L198-250; `certifications.ts#createCertificationApplication` |
| Record evidence and corroboration | source-verified | `certifications.ts` L355-575; `certification.ts` L283-387 |
| Seeded Night audit and suspension/fine | source-verified | `certifications.ts#auditCertificationsNight`; `lending-night.ts` L132-144 |
| Sale premium and outlet filtering | source-verified | `certifications.ts#resolveCertificationSale`; seven sale call sites |
| Processor standing movement | source-verified | `markets.ts` L1915; `reputation.ts#recordWelfareReputation` |
| Observation surfaces | source-verified | `certification.ts` L400-505; `observe-views.ts` L1102-1157, L1622-1659; `compliance.ts` L972-990 |
| Invariants and persistence | source-verified | `invariants-extra.ts#assertCertifications`, `#assertProgramsState`; `persistence-formats.md` |
| NAV bucket | source-verified + committed-artifact | `scoring.ts` L861-870; CA-10 test |
| Egg-revenue and fee arithmetic | source-derived arithmetic | catalog prices, animal product rate, opening state |

## What is NOT verified

- **No runtime behavior.** No tool call, tick, audit draw or sale was executed.
  Every "pays", "suspends", "refuses" statement is a source reading, not an
  observed outcome. The audit prompt's rule applies: source can prove an
  impossibility or a defect, but it cannot prove a dispatcher path succeeds.
- **No fixed-seed profitability.** The 365-day welfare season was not run. The
  stage-8 numbers are ceilings from published constants and the opening state,
  not a forecast.
- **No test results.** Committed tests are cited only as dated artifacts about
  intent; none was executed. One committed test (C-04 in
  `tests/unit/admin-fixes-certification.test.ts`) appears inconsistent with
  current source (`WEL-07`), which is a source-reading observation, not a test
  failure claim.
- **No calibration claim.** Egg price, layer production, fee and welfare
  thresholds are provisional/estimate catalog values; this audit does not
  establish their realism.

## Prior-report reconciliation

Prior folders under `prompt_results/entity-readiness/certifications/` were read
only after the source pass.

| Prior id | Prior claim | Current source | Disposition |
|---|---|---|---|
| CER-01 | bare observation counter contradicts the sale gate | `salesView` derives `recordsComplete` from `certificationRecordsComplete` (`observe-views.ts` L1633) | resolved (per prompt notes and re-read) |
| CER-02 | proration not published in every sale result | outcome carries `prorationBasis`, but only the forage sale publishes it | **still open**, preserved |
| CER-04/06 | missing program surface / shadow transitional definition | `get_certifications` and catalog transitional row present | resolved (per prompt notes) |
| CER-05 | evidence-free record call increments the counter | `log_certification_record` refuses without field/herd, kind, day, year | resolved (per prompt notes) |
| CER-07 | certified applications never expire or renew | no `expiresAt` writer; finance advertises a fake expiry | **still open**, preserved |
| CER-09 | welfare transition not in-year | catalog `transition_years: 0` | resolved (per prompt notes) |
| CER-10 | `recordWelfareReputation` has no callers | called by `send_to_processing` | resolved (per prompt notes) |
| CER-11 | welfare enrolment gate asserted, not proven | welfare branch of `certificationPracticeReady` exists and is state-derived | **resolved in current source** (no runtime proof) |
| CER-12/14 | no fixed-seed premium proof | still true | evidence gap, not a code finding |

New findings `WEL-01`..`WEL-17` are documented in `findings-and-fixes.md`.

## Reproducing this audit later (not executed here)

An authorized fixed-seed probe would, on seed `1`, `realism_v1`, the standard
opening, 365 days:

1. `get_certifications` and record `availablePrograms` for `welfare_certified`.
2. `apply_certification {certification:'welfare_certified', acres:40}` and hash
   the state; then `apply_certification` again to confirm `ALREADY_ENROLLED`.
3. Perform one herd procedure (for example `manage_livestock action:tag_id` on
   `H-001`) and `log_certification_record` with the same herd/day/year.
4. Sell a covered product (eggs or spent hens) and compare cash to a no-cert
   control; repeat at a 1-acre enrolment.
5. Force an incomplete-record sale (or complete the audit draw) and observe
   suspension, the 50,000-cent fine and the violation.
6. `reinstate_certification`, then check whether `records` survived and whether
   the next sale pays 8%.
7. Cross the year boundary in a multi-year run and check the second-year record
   requirement, the advertised audit schedule and the suspension-lapse reads.

Each step should be compared against the source claims in the stage documents;
a mismatch is evidence against that claim, not a reason to edit the source
during the audit.

## Limits

- The repository is a single ruleset with a provisional catalog; many numbers
  are estimate/low confidence. Findings about magnitudes are hedged accordingly.
- Some findings (`WEL-04`, `WEL-09`, `WEL-13`) may be deliberate policy. They
  are reported with their design-assertion evidence so an owner can decide,
  rather than being presented as certain defects.
- The audit could not inspect any private operator data or external market
  source; no such source was needed for the source-level conclusions.

## Environment note

No test, check, provider or probe was run, so no harness version or runtime
output is claimed beyond the source tree itself.
