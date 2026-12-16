# Findings and fixes: `eco-biodiversity`

Evidence: source-verified. No runtime probe was run.

## F-01 (High) In-season tool converts the 5-year contract to 1 year

- Where: `src/farmbench/tools/registry/programs.ts#enroll_ecosystem_market_season` (`:1512`); `ecosystem-markets.ts#ecosystemShortTermProgram` (`:68-75`), `#ecosystemEnrollmentRecordForSeason` (`:465-472`).
- Fix: keep the catalog contract and permanence term; shorten only the settlement window, or mark the record short-term while preserving `permanenceYears`.
- Positive regression: season enrollment records 5 contract years and 5 permanence years.
- Negative regression: an early cancel still pays the 2× clawback.

## F-02 (Critical) Duplicate caller record id crashes the next invariant sweep

- Where: `advanced-systems.ts:2036-2039`; `invariants-advanced-systems.ts:933-936`.
- Fix: reject an existing id before the fee posts.
- Positive regression: unique id succeeds and the tick stays valid.
- Negative regression: duplicate id returns `DUPLICATE_RECORD_ID` with no state change.

## F-03 (High) Remote-sensing evidence is advisory, not a gate

- Where: `ecosystem-markets.ts:346-357`, `:519-533`.
- Why it matters: the program's declared measurement method does not have to exist for verification to succeed.
- Fix: for `remote_sensing` programs require a current-year fresh imagery order (as `ecosystemImageryEvidence` already resolves) and reject with `missing_remote_sensing` when absent.
- Positive regression: verification with fresh imagery succeeds.
- Negative regression: verification without imagery is rejected.

## F-04 (High) Cancelled/expired records can be re-verified

- Where: `ecosystem-markets.ts#verifyEcosystemCreditsForYear` (`:478-550`).
- Fix: require status `enrolled` or `pending`.
- Positive regression: enrolled record verifies.
- Negative regression: cancelled record stays cancelled.

## F-05 (Medium) Caller-declared measurement uncertainty

- Where: `advanced-systems.ts:2051-2059`; `ecosystem-markets.ts:612`.
- Fix: derive uncertainty from the measurement kind and evidence quality.
- Positive regression: the published default applies.
- Negative regression: caller zero does not change it.

## F-06 (High) Same acre-year paid through two records

- Where: `ecosystemSettlementOnceKey` (`ecosystem-markets.ts:418-422`); `ecosystemStackingConflict` (`:288-299`).
- Fix: add a persisted `fieldId:yearIndex` paid marker.
- Positive regression: one payment per field-year.
- Negative regression: a second record settles zero.

## F-07 (High) Habitat acre backs both certification and a biodiversity credit

- Where: `src/farmbench/engine/certifications.ts#certificationHabitatWorkRecorded` (`:399-433`); certification premium path `certificationPremiumPct`/`resolveCertificationSale`.
- Why it matters: one habitat record earns an ecosystem credit and satisfies pollinator-friendly certification, so the same acre is paid twice.
- Fix: exclude acres already paid under an ecosystem credit from certification habitat evidence, or subtract the credited acres from the certification premium base.
- Positive regression: an uncredited habitat strip still satisfies certification.
- Negative regression: a strip with a settled biodiversity credit no longer backs the certification premium.

## F-08 (Medium) Permanence dilution and NAV double-count

- Where: `ecosystem-markets.ts:189`, `:821-830`; `scoring.ts:284-299`.
- Fix: persist the program permanence term separately and price NAV at the settlement amount without re-subtracting the fee.
- Positive regression: NAV equals the amount the settle tool pays.
- Negative regression: a settled record contributes zero.
