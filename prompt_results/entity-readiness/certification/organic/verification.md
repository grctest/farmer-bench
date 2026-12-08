# Verification - organic certification

## Method

Source-first audit of the current tree (`src/farmbench/engine/certifications.ts`, `src/farmbench/catalog/data/certifications/certifications.json`):

- Catalog row: 3-year transition, 18% premium, 3,000c/acre, 1 record, 25% audit, 15 crops.
- Exported pipeline: `certificationStatus` (69), `certificationStatusFromState` (104), `certificationDaysRemaining` (133), `certificationDaysUntilReinstatement` (148), `certificationsWithTransitional` (164), `certificationUnreachableThisRun` (176), `certificationCoversCrop` (184), `activeCertifications` (194), `certificationPremiumPct` (223), `certificationExpectedRecords` (269), `certificationRecordHasEvidence` (287), `certificationPracticeReady` (376), `certificationEvidenceCorroborated` (462), `certificationOutletMatches` (512), `certificationRecordsComplete` (522), `certificationAuditFires` (556), `certificationNightAuditKey` (578), `auditCertificationsNight` (674), `createCertificationApplication` (778), `recordCertificationPractice` (818), `suspendCertification` (856), `certificationReinstatementFeeCents` (881), `reinstateCertification` (900), `resolveCertificationSale` (965).
- `resolveCertificationSale` filters active applications by crop coverage and outlet match, prorates the premium by enrolled acres vs sale units, and withholds for incomplete records.

## Not verified

- Any runtime outcome or profitability (no probe). The 3-year transition makes the full premium unreachable in one 365-day run by design; transitional organic is the reachable entry point.
- The session filesystem intermittently returned I/O errors; retries succeeded where results are cited.

## Enhancement pass

Re-verified against current source only; no runtime probe (seed 42, current ruleset, "standard diversified farm", 365-day horizon not re-run).

- Every line number cited in this file was re-checked against the current tree and is still exact (69, 104, 133, 148, 164, 176, 184, 194, 223, 269, 287, 376, 462, 512, 522, 556, 578, 674, 778, 818, 856, 881, 900, 965).
- Catalog row re-read: 3 transition years, 18% premium, 3,000c/acre, 1 record, 25% audit, 15 crops (`certifications.json:5-31`). Unchanged.
- Unreachability: `certificationUnreachableThisRun` = `transition_years * 365 > 365 - clock.day` (`certifications.ts:176-181`), and `apply_certification` returns `CONFIRM_REQUIRED` unless `confirm: true` (`src/farmbench/tools/registry/certification.ts:157-177`). Confirmed.
- Night audit: `auditCertificationsNight` (`certifications.ts:674-775`) is called from `settlementSweepsNight` (`src/farmbench/engine/finance/lending-night.ts:145-157`); suspension (`:856-878`) and paid reinstatement (`src/farmbench/tools/registry/compliance.ts:1008-1104`). Confirmed live, not advisory.
- CF-01: `ORGANIC_TRANSITIONAL_DEFINITION` (`certifications.ts:29-41`) is still `crop_ids: ['*']`; `certificationsWithTransitional` (`:164-173`) prefers the catalog row, which now exists (`certifications.json:34-61`). Finding confirmed, scope corrected.
- NEW-01: `certificationExpectedRecords` (`certifications.ts:269-284`) vs the gate loop (`:543-551`), published in `get_certifications` (`src/farmbench/tools/registry/certification.ts:453-462`).
- NEW-02: proration (`certifications.ts:258-263`) against the five production call sites listed in the README.
- NEW-03: ordinal inverse in `createCertificationApplication` (`certifications.ts:793-809`) and `suspendCertification` (`:862-873`) vs `certificationOrdinal` (`:63-65`); readers `certificationStatus` (`:69-95`) and `certificationStatusFromState` (`:104-130`), the latter used by `observe-views.ts:1127`, `profit-opportunities.ts:678` and `scoring.ts:652`.

Queries used (read/grep only): `certificationExpectedRecords`, `certificationRecordsComplete`, `certificationPremiumPct`, `resolveCertificationSale(`, `certificationStatusFromState`, `auditCertificationsNight`, `reinstateCertification`; direct reads of `certifications.ts`, `certification.ts`, `compliance.ts:1000-1108`, `lending-night.ts:110-160`, `labour-management.ts:395-445`, `markets-tool-sell-spot.ts:330-430`, `markets.ts:755-805`, `logistics.ts:1780-1840`, `market-channels.ts:1050-1130`, `registry-livestock-sales.ts:760-850`, `certifications.json`, `lat.md/compliance-trade.md`.

Evidence-class summary: every material claim in this pass is source-verified; runtime not re-probed. Counts: confirmed 1, corrected 0, invalidated 0, new 3.
