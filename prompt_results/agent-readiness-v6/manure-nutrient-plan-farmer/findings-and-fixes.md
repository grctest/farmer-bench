# Findings and fixes — Manure and nutrient-plan farmer

Ranking: Critical (core-loop blocker, state corruption, harness crash, money mint); High (advertised capability dead, materially misleading, economically exploitable, major compliance gap); Medium (partial mechanic, hidden state, material agent friction); Low (localized schema/doc/helper drift). Every finding below cites exact source and gives a fix plus positive and negative regression scenarios.

## MF-01 — [Medium] MMP status advertises unconfigured cadence while a live Night sweep enforces it

**Current status (source-verified):** manureManagementStatus returns annualUpdateEnforcement/constructionPermitEnforcement "unconfigured" (engine/manure-management.ts:201, :214) while sweepMmpDeadlines (engine/compliance.ts:557) posts penalties via settlementSweepsNight (finance/lending-night.ts:124) and mmpCadenceView computes real overduePenaltyCents (manure-storage.ts:1025-1105). The status tool (tools/registry/compliance.ts:665) is the agent's primary read.

**Fix (exact file/symbol):** In engine/manure-management.ts#manureManagementStatus, replace literal unconfigured strings with the live cadence values from a shared helper (extract the due/overdue computation from engine/manure-storage.ts#mmpCadenceView into a single authority imported by both).

- **Positive regression:** After filing at year 0 with anniversary day 60, advance to day 91 of year 1 without paying: get_mmp_status reports annualUpdateDue/overdue true and a non-zero penalty; Night sweep posts one MMP_ANNUAL_UPDATE_LATE notice.
- **Negative regression:** With lastAnnualFeePaidYearIndex set to the current due year, status reports current and the sweep posts no penalty (marker guard intact).

## MF-02 — [Low] Cadence helper set has no production caller

**Current status (source-verified):** mmpPIndexUpdateDue, mmpSoilTestDue, mmpSoilSamplesRequired, mmpAnniversaryMonthDue and syntheticNmpThresholdEnforcementStatus are declared in engine/manure-management.ts (:298-357) but a src-wide scan finds no callers outside that file.

**Fix (exact file/symbol):** Either wire the helpers into engine/compliance.ts#sweepMmpDeadlines / the get_mmp_status payload, or mark them explicitly as advisory-only in lat.md and a public read tool so the agent can act on P-Index/soil-test cadence.

- **Positive regression:** A filed plan older than 4 years surfaces a P-Index-due flag with the enabling tool file_report.
- **Negative regression:** A freshly filed plan surfaces no cadence flag and no penalty.

## MF-03 — [Medium] Generic filing fallback accepts caller-authored penalty rate and cap

**Current status (source-verified):** tools/registry/compliance.ts:537-541 calls filingPenaltyCents with daysLate/dailyPenaltyCents/capCents taken from numberArg(input,...). A caller can supply zero to avoid a modeled penalty on the generic fallback path (not the MMP-specific path).

**Fix (exact file/symbol):** In tools/registry/compliance.ts#file_report fallback, source dailyPenaltyCents and capCents from a published compliance requirement constant (e.g. COMPLIANCE_FILING_REQUIREMENTS entries) and echo ignoredArgs for caller-supplied values.

- **Positive regression:** A late filing on a named requirement charges the published daily rate to the cap; caller-supplied capCents=0 is reported in ignoredArgs.
- **Negative regression:** An on-time filing charges zero regardless of caller values.

## MF-04 — [Medium] Storage overflow fine appears re-chargeable every night while generation continues

**Current status (source-verified):** advanceManureStorageNight (engine/manure-storage.ts:458-488) computes after=before+generation-drawdown, charges MANURE_STORAGE_KINDS[kind].overflowFineCents when after>capacity, then clamps level to capacity. The next night before=capacity and generation>0, so the fine recurs; no once-only marker is present.

**Fix (exact file/symbol):** Add an overflow marker keyed by facility and continuous-overfill episode in engine/manure-storage.ts#advanceManureStorageNight, cleared on a drawdown below capacity; or document the nightly fine explicitly and expose it in manureAlerts.

- **Positive regression:** A facility over capacity for three consecutive nights posts either one fine (episode guard) or three documented fines with distinct notice ids.
- **Negative regression:** A facility drawn below capacity does not post a further fine.

## MF-05 — [Low] MMP threshold is strict-greater-than while construction review is greater-or-equal

**Current status (source-verified):** manureManagementStatus uses effectiveAnimalUnits > MMP_ANIMAL_UNIT_THRESHOLD (manure-management.ts:151) but constructionPermitReviewRequired uses >= 1000 (:205); exactly 500 AU is exempt from MMP while exactly 1000 AU triggers review.

**Fix (exact file/symbol):** Align both comparisons in engine/manure-management.ts#manureManagementStatus to the calibrated framework's stated at-or-above rule, or document the boundary explicitly in lat.md/environmental-systems.md.

- **Positive regression:** At 501 AU the plan is required; at exactly 500 AU it is not (if strict rule retained).
- **Negative regression:** At 1000 AU construction review is required and a fee is quoted.

## MF-06 — [Low] Prior v6 finding that MMP threshold is unreachable is stale

**Current status (historical):** The existing v6 README states MF-01 "MMP 500 AU threshold unreachable from 400 AU opening capacity; no tool writes design capacity". Current source adds manureStorageAnimalUnits (manure-management.ts:43-54, :141) and housings with facilityId (:117-125) to the AU authority, and registerManureFacility writes capacityKg (manure-storage.ts:291-337).

**Fix (exact file/symbol):** Update the prior report finding to reflect the current authority; do not carry the unreachable conclusion forward.

- **Positive regression:** Registering ~2,525 kg of lagoon capacity from the 400 AU opening raises effective AU above 500 and get_mmp_status reports mmp_required.
- **Negative regression:** With no storage or CFO housings, the 400 AU opening reports safo_exempt.

