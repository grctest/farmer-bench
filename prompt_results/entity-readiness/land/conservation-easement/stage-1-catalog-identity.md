# Stage 1 — Catalog identity (conservation easement)

Verdict: **Fully functional** [source-verified].

- `LAND_ENTERPRISES.conservation_easement` loads from code authority: 6,500¢/acre/year, `restrictsCropping: true`, `gov_payments` account, stewardship notice, duty day 120, payment day 30.
- `publishedLandEnterpriseBands` exposes the band, clawback share and `paymentAuthority: 'enrollment'` (a truthful label for the defect below).
- Tools `enroll_land_enterprise`, `terminate_land_enterprise`, `get_land_enterprise_status`, `honour_land_enterprise_duty` are registered in `tools/registry/land-enterprises.ts`.
- Trace: `land-enterprises.ts#LAND_ENTERPRISES`, `#publishedLandEnterpriseBands`.
