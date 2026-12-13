# Stage 1 - Identity and registration

The MMP must be a named, priced duty with its published constants, bounded records and state-backed exposure through the manure tools.

**Verdict: Partial.**

## Evidence matrix

| Gate | Status | Evidence class | Exact source evidence |
| --- | --- | --- | --- |
| Threshold | Pass | source-verified | `src/farmbench/engine/manure-management.ts#MMP_ANIMAL_UNIT_THRESHOLD = 500` (`:17`) |
| Initial fee | Pass | source-verified | `#MMP_INITIAL_FILING_FEE_CENTS = 25_000` (`:19`) |
| Annual fee band | Pass | source-verified | `#MMP_ANNUAL_FEE_CENTS_PER_AU = 15` (`:21`), min 1,500 (`:23`), cap 50,000 (`:25`), `#manureManagementAnnualFeeCents:340-353` |
| Retention | Pass | source-verified | `#MMP_RECORD_RETENTION_YEARS = 5` (`:28`), used by the filing at `src/farmbench/tools/registry/compliance.ts:159-160` |
| Facility cap | Pass | source-verified | `src/farmbench/engine/manure-storage.ts#MAX_MANURE_FACILITIES = 12` (`:110`), enforced at `:363` and by invariants (`src/farmbench/engine/state/manure-invariants.ts:344`) |
| Registration is priced | Pass | source-verified | `#registerManureFacility` (`manure-storage.ts:340-...`) refuses at the cap and posts the build cost |
| Exposed through tools | Pass | source-verified | `manage_manure` (`src/farmbench/tools/registry/manure-storage.ts:85-...`), `get_mmp_status` (`src/farmbench/tools/registry/compliance.ts:778-...`), `get_waste_status` (`src/farmbench/tools/registry/operations.ts:71-...`), manure scouting through `manureAlerts` |
| Status read is state-backed | Pass | source-verified | `#manureManagementStatus:216-337` derives AU from facilities, storage and herds, then classification and fees |
| Boundary classification matches the published wording | **No** | source-verified | `#mmpApplicable:152-154` uses `animalUnits > 500`; the tool text says "at or above the 500 AU threshold" (`src/farmbench/tools/registry/manure.ts:753-755`), so exactly 500 is `safo_exempt` |

## Full trace

- **Public tool/action:** `manage_manure` (storage/registration), `get_mmp_status`, `get_waste_status`, `file_report` (filing).
- **Handler:** `src/farmbench/tools/registry/manure-storage.ts:85-...`; `src/farmbench/tools/registry/compliance.ts:65-277`, `:482-520`.
- **Mutation:** facility records (`manure-storage.ts:340-...`); plan records and filings (`compliance.ts:186-260`).
- **Night caller:** `advanceManureStorageNight` (`src/farmbench/engine/finance-system.ts:198`); `sweepMmpDeadlines` (`src/farmbench/engine/finance/lending-night.ts:129`).
- **Observation:** `manureAlerts` (`manure-storage.ts:1150-1268`); `get_mmp_status`.
- **Ledger effect:** facility build cost; filing fee `professional_fees`/`cash` (`compliance.ts:209-216`).
- **Source symbols:** `MMP_ANIMAL_UNIT_THRESHOLD`, `MMP_INITIAL_FILING_FEE_CENTS`, `MMP_ANNUAL_FEE_CENTS_PER_AU`, `MMP_ANNUAL_FEE_MIN_CENTS`, `MMP_ANNUAL_FEE_CAP_CENTS`, `MMP_RECORD_RETENTION_YEARS`, `MAX_MANURE_FACILITIES`.
- **Evidence class:** source-verified.

## Analysis

The identity is real: one AU authority, one fee curve, one five-year retention stamp, a twelve-facility bound and a status tool that reports `mmp_required`/`safo_exempt` with filing and cadence fields. The register does not literally hold a "manure management plan" storage kind or waste-duty row - the MMP lives on `compliance.manureManagementPlan` - so the prompt's framing is a naming shortcut, not a catalog row. The only identity defect is the exact-threshold boundary.

## Stage findings

- **MMP-03 (Low):** 500 AU exactly is exempt despite the published "at or above" wording.
