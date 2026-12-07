# Verification - certification auditor

## Method

Source-first audit of the current tree. Verified in this session:

- Catalog `src/farmbench/catalog/data/certifications/certifications.json`: premiums 18/9/8/10/12/6, per-acre fees 3000/1500/1500/1200/800/1000, records 1/2/1/1/1/1, audit odds 25/35/20/20/10/15, transition years 3/0/0/0/0/0.
- Engine `src/farmbench/engine/certifications.ts`: `certificationAuditFires` (556), `auditCertificationsNight` (674), `certificationRecordsComplete` (522), `suspendCertification` (856), `reinstateCertification` (900), `resolveCertificationSale` (965).
- No `hire_inspector` tool exists in the tool registry groups read (`lat.md/tool-catalog.md`).

## Not verified

- Runtime audit outcomes and suspension flows (no probe).
- The prompt's transition-year claims (they conflict with the catalog - CA-F01).
