# Stage 1 - Identity and terms (`crp`)

Entity identity, the enrollment key, and the published contract/timing terms.
Evidence setup: seed 42, ruleset `standard`, opening scenario "standard
diversified farm", horizon 365 days; **no runtime probe**.

## Evidence matrix

| Trace item | Value | Exact source symbol | Evidence class |
|---|---|---|---|
| Program identity | `crp:<parcelId>` marker in `programsState.applications` | `src/farmbench/tools/registry/leases.ts:2204-2214`; `lat.md/information-programs.md:39` | source-verified |
| Where the term is published | `contractLengthYears {min: 10, max: 15}` | `get_programs` CRP readout, `src/farmbench/tools/registry/observe.ts:1386-1390` | source-verified |
| Calibrated term | `minContractYears: 10`, `maxContractYears: 15` | `src/farmbench/engine/calibrated-finance.ts#CALIBRATED_PROGRAMS` (`:359-367`) | source-verified |
| Term helper | `crpContractYears()` = midpoint 12.5 | `calibrated-finance.ts#crpContractYears` (`:404-412`) | source-verified |
| Term persisted per enrollment | **none** - no expiry field, no scheduled item, no marker | `enroll_crp` (`leases.ts:2234-2274`); `crpRentalNight` (`transfers-night.ts:349-521`) | source-verified |
| Rental rate | calibrated midpoint 26,750c/acre (band 24,500-29,000) | `calibrated-finance.ts#crpRentalCentsPerAcre` (`:388-394`) | source-verified |
| Payment day | October sweep, `crpPaymentDay() = 275`, legacy day 200 accepted | `calibrated-finance.ts:397-400`; `transfers-night.ts#crpPaymentDay` (`:328-330`) | source-verified |
| Annual cap | 5,000,000c shared across parcels | `calibrated-finance.ts#crpAnnualPaymentCents` (`:418-424`); `transfers-night.ts:368` | source-verified |
| Program-eligible land | `program_eligible` catalog feature | `src/farmbench/catalog/data/parcels.json` (`crp_ready_strip_35`); `programs.ts#crpCatalogParcelEligible` (`:275-279`) | committed-artifact |
| Exposure of terms | `get_programs` (after enrolment), `get_land_auctions` (`programEligible` on the lot) | `observe.ts:1374-1403`; `registry/land-auctions.ts:243-255` | source-verified |

## Trace

CRP is represented as a single application marker per parcel. The multi-year
contract is not a persisted object: `enroll_crp` writes `crp:<parcelId>` and,
for leased land, a conservation restriction on the lease, and the Night
sweep pays an annual rental from the global `crp_paid:<year>` marker. Nothing
records a start year, end year, or contract id, so `get_programs` can only
publish the catalog term as metadata (`lat.md/information-programs.md:39`
documents this explicitly: "no CRP expiry is persisted").

The only `program_eligible` parcel in the catalog is `crp_ready_strip_35`
(35 acres). It is not held at the opening; it is auctioned on days 120-135
with a 6,300,000c reserve. So the identity exists but its principal term - the
10-15-year commitment - is descriptive only.

## Gate classification

- **Exposed: pass** - `enroll_crp` is registered once (`leases.ts:2139`).
- **Reachable: pass with a state prerequisite** - requires the auction win.
- **Effective: partial** - the payment is real; the term is not.
- **Observable: partial** - the term is advertised, but no enrolled term is
  tracked or shown.
