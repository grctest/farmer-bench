# Stage 6 — Compliance and acreage

**Current state: works.**

`enroll_crp` accepts a leased parcel with a matching active `leaseId` (`src/farmbench/tools/registry/leases.ts:840-898`), and `file_acreage_report` writes `acreageReportKey` idempotently (`src/farmbench/tools/registry/finance.ts:1287-1360`); `filedAcres` is now available to schema-driven providers (v3 RF-18 residual partially closed via `filedDocuments`, and the tenant fallback JSON carries the flex keys). FSA/program acreage checks use the leased parcel. No new compliance blocker was found. Source-verified, runtime not re-probed.
