# Stage 2 — Certification (v4)

**Works.** `apply_certification` can file the one-season `organic_transitional` profile (0 transition years, 9% premium) defined at `src/farmbench/engine/certifications.ts:18-33`; classic three-year organic remains multi-year by design. `certificationPremiumPct` is now called with `{requireRecords:true}` from `resolveCertificationSale` (`certifications.ts:464-470`), so the premium is deterministically record-gated (CE-8 engine half FIXED). `certificationRecordsComplete` is honestly reported by `get_certifications` (`src/farmbench/tools/registry/certification.ts:268`).

**Still-open.** The incomplete-record application ids are returned by the engine but not forwarded through the sale tool result (CE-8 residual). The nightly `auditCertificationsNight` hook (`certifications.ts:262`) still has no caller (CE-12).

**Fix.** Forward `recordsIncompleteApplicationIds`/`suspendedApplicationIds`; wire the night audit into the settlement sweep.
