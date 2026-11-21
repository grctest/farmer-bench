# Stage 6 — Compliance and acreage

Intended behavior: a tenant must be able to file acreage reports and use programs tied to leased acres, and compliance filings must not be ownership-gated in a way that blocks a lease-only operation. `lat.md/compliance-trade#Compliance filings` describes filing requirements, deadlines and penalties; `lat.md/tool-catalog#Money and risk` lists programs and compliance groups; `lat.md/land-water#Reconsidered land enterprises` covers land-income choices such as CRP/easements.

## What works now (verified, seed 1)

- A first-class `file_acreage_report` tool now exists and works from a lease-only farm: `file_acreage_report {crop:'corn',filedAcres:40}` → `OK` with key `acreage_report:0:corn:40` and `deadlineDay:137` (P7; `src/farmbench/tools/registry/finance.ts:1287-1360`; `acreageReportKey` at `src/farmbench/engine/programs.ts:623`). Re-filing the same year/acres is idempotent. This closes v1/v2 F12's acreage-tool half.
- CRP is now tenant-eligible with a signed lease: `enroll_crp` accepts a leased parcel when a matching, non-terminated lease agreement with the same `parcelId` exists, and rejects otherwise with an explanatory reason (P7 code-verified; `src/farmbench/tools/registry/leases.ts:840-898`, `:859-862`). This closes v1/v2 F12's CRP half. `unenroll_crp` is available at `:903-934`.
- The Night CRP path pays rental for valid enrollments and handles breach when a cash crop is planted (`src/farmbench/engine/finance/transfers-night.ts:220-290`).
- Programs/FSA acreage paths remain ownership-neutral: they accept planted leased acres, so the tenant can use ARC/PLC-style programs on leased ground.
- Schema fallbacks now merge broad common argument keys, so lease/compliance tools accept realistic handler arguments rather than only `action` (`src/farmbench/tools/input-schema-fallbacks.ts:24-155`; `src/farmbench/tools/tool-domains.md#Schema fallbacks`). The remaining exception is the trigger-flex args noted in Stage 2/4.

## Broken / missing now

- No lease-specific compliance blocker remains for the tenant persona. The only residual is that `land-water.md` and `validity-evidence.md` still describe some helper/tool names loosely (F14; see Stage 7 and `findings-and-fixes.md`), which can confuse an agent relying on docs rather than `listTools()`.
- AUM `lease_pasture` acreage is not tied to a filed acreage report because it creates no parcel/field (NEW-4); acreage reporting for grazing land is therefore not directly supported.

## Exact fixes

- Update `lat.md/land-water#Leases` and `lat.md/tool-catalog#Money and risk` to name the real tenant-facing tools (`create_lease`, `lease_pasture`, `settle_crop_share`, `get_lease_status`, `give_lease_notice`, `terminate_lease`, `enroll_crp`, `file_acreage_report`) and the single canonical formula per tenancy form now that those formulas are wired.
- Once NEW-4 is fixed (pasture field created), route the grazing acres into `file_acreage_report` so a grazing lease has a reportable acreage basis.
- No code change is required for CRP tenant eligibility or the acreage-report tool; keep regression tests that a leased parcel with a signed lease can enroll in CRP and that a tenant can file an acreage report.
