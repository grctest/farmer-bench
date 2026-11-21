# Stage 6 — Compliance and acreage (leased acres in filings/programs)

This stage asks whether acreage reports and programs accept leased acres, and whether any compliance gate excludes a tenant. Design intent is in `lat.md/compliance-trade.md#Compliance filings`, `lat.md/information-programs.md#Programs`, and `lat.md/land-water.md#Reconsidered land enterprises`.

## Intended behavior (lat.md)

- Disaster programmes require filed loss documents, an acreage report, and active insurance; the acreage chain is `acreageReportKey`/`acreageSpotCheck` closed by `programDocumentClosure` and settled by `postFsaArcPlc` (`lat.md/information-programs.md#Programs`; `src/farmbench/engine/programs.ts#acreageReportKey`, `#acreageSpotCheck`, `#postFsaArcPlc`).
- Conservation easements and hunting leases are annual land-income choices; utility easements, water-quality trading, brokerage and multi-decade forestry are out of scope (`lat.md/land-water.md#Reconsidered land enterprises`).
- Compliance filing deadlines are tracked explicitly (`lat.md/compliance-trade.md#Compliance filings`).

## What works now (verified)

- **Acreage reports and FSA payments accept leased acres.** `acreageReportKey` requires only a non-negative year, non-blank crop and positive `filedAcres` (`src/farmbench/engine/programs.ts:583-594`); the `apply_grant` ARC/PLC tool accepts the fixed crop set, day ≤ 306 and positive `filedAcres` (`src/farmbench/tools/registry/programs.ts`). `postFsaArcPlc` uses `programs.baseAcres` plus `plantedAcres` summed over all fields including leased (`src/farmbench/engine/programs.ts`). A tenant who leases and plants can file and be paid.
- **`fsaEligibility` is ownership-neutral.** Its `NO_BASE_ACRES` gate reads the programs record, not owned land (`src/farmbench/engine/programs.ts`).
- **Land enterprises are field-based, not title-based** (`src/farmbench/engine/land-enterprises.ts#enrollLandEnterprise`, via `field.enterpriseUse`). The persona excludes long-term easements, but the seam itself does not gate on ownership.
- **Lease notices are filed through the compliance tool** (`file_report` → `filed:<requirement.id>:<filedDay>`), and `COMPLIANCE_FILING_REQUIREMENTS` includes a `lease_notice` obligation (`src/farmbench/engine/compliance-system.ts:117`, `:27`). P5 confirmed `filed:lease_notice:100` was written. Mechanically reachable, though it does not reach renewal (Stage 5).
- **Filing evaluation is real.** `file_report {report_type:'lease_notice',filedDay:100}` returned `{state:'on_time', daysLate:0, penaltyCents:0, dueDay:185, missedOutcome:'lease_auto_renews'}` (P5); compliance penalties are evaluated by `evaluateComplianceFiling` and the Night sweeper.

## What is broken or missing now

- **CRP is owner-only — a tenant cannot enroll (still open F12).** `enroll_crp` rejects any parcel whose `tenure !== 'owned'` (`src/farmbench/tools/registry/leases.ts:533-541`), with `CRP_PAYMENT_CENTS_PER_ACRE=15000` explicitly provisional (`leases.ts:27`). `crpRentalNight` pays only enrolled parcels and the CRP planting gate keys on `crp:<parcelId>`, which only an owned parcel can have. For a pure tenant, CRP income and its day-200 rental are structurally unavailable — a real revenue-leg gap versus an owner.
- **No dedicated acreage-report tool (still open F12).** Filing happens incidentally through `apply_grant`/`file_report`; there is no `file_acreage_report` on the surface despite a first-class `acreageReportKey`. `get_lease_status` is likewise absent (Stage 1).
- **Notice filing still does not satisfy renewal (still open F3).** The compliance writer key (`filed:lease_notice:<day>`) and renewal reader key (`lease_notice:<leaseId>:`) differ, so diligently filing `lease_notice` still cannot control renewal.
- **Input-schema fallbacks cover lease arg names but impose no required args (still open F10).** `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` now merges `COMMON_TOOL_ARG_KEYS` into every fallback schema (FIXED since v1 for key coverage), and closed schemas are built in `src/farmbench/tools/registry.ts`; but there are **no required-arg constraints**, so `create_lease {}` is accepted and now crashes the night (N1).
- **`record_farm_plan` cannot re-baseline after a pivot (cross-cutting, lower relevance).** The whole-farm plan tool forbids re-filing a plan for the same year (`src/farmbench/engine/farm-plan.ts#recordFarmPlan`), so a tenant who pivots after a lease change cannot re-file a variance baseline (`agent-readiness/implementation-status.md` remaining work #6).

## Exact fixes

- **F12:** if CRP is meant to be tenant-eligible, accept a leased parcel with a signed `leaseId` and route rental to the tenant (`enroll_crp` at `registry/leases.ts:527-566`); otherwise keep owner-only but document it as an explicit owner advantage. Add a `file_acreage_report {crop, filedAcres, year}` tool writing `acreageReportKey` (`src/farmbench/engine/programs.ts:583-594`).
- **F3:** unify the notice writer/reader key format (Stage 5).
- **F10:** add required-arg constraints for lease/auction/settle tools and guard zero-amount rent postings.
- Consider allowing `record_farm_plan` to replace a plan within the same year so variance can re-baseline after a tenancy pivot.

See `findings-and-fixes.md` F3, F10, F12. Compliance/acreage is the most tenant-friendly stage; the tenant-specific gap is CRP.
