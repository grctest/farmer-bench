# Verification - certification auditor

## Method

Source-first audit of the current tree. Verified in this session:

- Catalog `src/farmbench/catalog/data/certifications/certifications.json`: premiums 18/9/8/10/12/6, per-acre fees 3000/1500/1500/1200/800/1000, records 1/2/1/1/1/1, audit odds 25/35/20/20/10/15, transition years 3/0/0/0/0/0.
- Engine `src/farmbench/engine/certifications.ts`: `certificationAuditFires` (556), `auditCertificationsNight` (674), `certificationRecordsComplete` (522), `suspendCertification` (856), `reinstateCertification` (900), `resolveCertificationSale` (965).
- No `hire_inspector` tool exists in the tool registry groups read (`lat.md/tool-catalog.md`).

## Not verified

- Runtime audit outcomes and suspension flows (no probe).
- The prompt's transition-year claims (they conflict with the catalog - CA-F01).

## Enhancement pass

Re-verified source-only against the current tree (no runtime probe, no test
runner, no `lat` CLI). Fixed setup for any runtime claim: seed 42, current
ruleset, "standard diversified farm", 365 days; runtime not re-probed.

- **Re-verified:** `certifications.json` (six rows: transition 3/0/0/0/0/0,
  audit odds 25/35/20/20/10/15, premiums 18/9/8/10/12/6, fees
  3000/1500/1500/1200/800/1000, records 1/2/1/1/1/1);
  `certifications.ts#certificationRecordsComplete` (522),
  `#certificationAuditFires` (556), `#auditCertificationsNight` (674),
  `#suspendCertification` (856), `#reinstateCertification` (900),
  `#resolveCertificationSale` (965), `#certificationPremiumPct` (223-266),
  `#certificationNightAuditKey` (578-583); Night caller
  `finance/lending-night.ts:147`; `compliance.ts:961-1064`
  (`reinstate_certification` fee).
- **CA-F01:** confirmed - the prompt says pollinator_friendly 2,
  welfare_certified 1 and grass_fed 1; the catalog has 0 for all three.
- **Prompt caveats:** no bookable inspector confirmed; "nightly marker
  re-draws daily" not reproduced (one Night draw per application-year,
  `certifications.ts:702-709`); `local_csa` outlet requirement is documented
  (`certifications.ts:243-251`).
- **Could not verify:** runtime audit/suspension outcomes, certified-sale
  dispatch, and NAV/scoring treatment. No runtime probe authorized.
- **Queries used:** `grep` for
  `reinstate_certification|reinstateCertification|certificationReinstatementFeeCents`,
  `grep` for `certificationAuditFires|auditCertificationsNight|certificationRecordsComplete|suspendCertification|reinstateCertification|resolveCertificationSale`,
  `grep` for `hire_inspector|inspector`, and direct reads of the catalog and
  the cited engine/tool ranges.
- **Evidence summary:** source-verified for every statement above;
  committed-artifact none; runtime-probed none; historical none used.

