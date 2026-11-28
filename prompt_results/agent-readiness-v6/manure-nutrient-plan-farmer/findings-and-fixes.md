# Findings and fixes — Manure and nutrient-plan farmer

Ranking: Critical (core-loop blocker, state corruption, harness crash, money mint); High (advertised capability dead, materially misleading, economically exploitable, major compliance gap); Medium (partial mechanic, hidden state, material agent friction); Low (localized schema/document/helper drift). Every finding cites exact source and gives a fix plus positive and negative regression scenarios. Status is re-derived from current source; `RESOLVED` items were recently fixed and are no longer open.

## MF-01 — [Medium] [OPEN] MMP status advertises unconfigured cadence while a live Night sweep enforces it

**Current status (source-verified):** manureManagementStatus returns the literal 'unconfigured' for annualUpdateEnforcement and constructionPermitEnforcement (engine/manure-management.ts:201,214) while sweepMmpDeadlines posts MMP_ANNUAL_UPDATE_LATE fines/notices via settlementSweepsNight (engine/compliance.ts:557; engine/finance/lending-night.ts:124) and mmpCadenceView recomputes real overduePenaltyCents (engine/manure-storage.ts:1119). source-verified.

**Fix (exact file/symbol):** In engine/manure-management.ts#manureManagementStatus replace the two literal strings with cadence values from a shared helper extracted from engine/manure-storage.ts#mmpCadenceView so status and sweep agree.

- **Positive regression:** File at year 0 with anniversary day 60; advance into year 1 past day 90 without paying: get_mmp_status reports due/overdue and a non-zero penalty, and the sweep posts exactly one MMP_ANNUAL_UPDATE_LATE notice.
- **Negative regression:** With lastAnnualFeePaidYearIndex set to the current due year, status reports current and the sweep posts no penalty.

## MF-03 — [Medium] [OPEN] Generic filing fallback accepts caller-authored penalty rate and cap

**Current status (source-verified):** tools/registry/compliance.ts:537-541 calls filingPenaltyCents with daysLate/dailyPenaltyCents/capCents all from numberArg(input,...); a caller can pass zero to avoid a modeled penalty on the generic fallback path (not the MMP-specific path). source-verified.

**Fix (exact file/symbol):** In tools/registry/compliance.ts#file_report fallback, source dailyPenaltyCents/capCents from a published COMPLIANCE_FILING_REQUIREMENTS constant and echo ignoredArgs for caller-supplied values.

- **Positive regression:** A late filing on a named requirement charges the published daily rate up to the cap; caller capCents=0 is reported in ignoredArgs.
- **Negative regression:** An on-time filing charges zero regardless of caller values.

## MF-04 — [Medium] [OPEN] Storage overflow fine re-charges every night while generation continues

**Current status (source-verified):** advanceManureStorageNight computes after=before+generation-drawdown and charges MANURE_STORAGE_KINDS[kind].overflowFineCents when after>capacity, then clamps level to capacity (engine/manure-storage.ts:466-494). Next night before=capacity and generation>0, so the fine recurs; no once-only episode marker exists (notice ids are deduplicated but the fine is not). source-verified.

**Fix (exact file/symbol):** Add an overflow-episode marker keyed by facility in engine/manure-storage.ts#advanceManureStorageNight, cleared on drawdown below capacity, or document a deliberate nightly fine and expose the count in manureAlerts.

- **Positive regression:** A facility over capacity for three consecutive nights posts either one fine (episode guard) or three documented fines with distinct notice ids.
- **Negative regression:** A facility drawn below capacity posts no further fine.

## MF-02 — [Low] [OPEN] Cadence helper set has no production caller

**Current status (source-verified):** mmpPIndexUpdateDue, mmpSoilTestDue, mmpSoilSamplesRequired, mmpAnniversaryMonthDue and syntheticNmpThresholdEnforcementStatus are exported (engine/manure-management.ts:298-357) but a src-wide scan finds no caller outside that file. source-verified.

**Fix (exact file/symbol):** Either wire the helpers into engine/compliance.ts#sweepMmpDeadlines / the get_mmp_status payload, or label them advisory-only in lat.md/environmental-systems.md and a public read tool.

- **Positive regression:** A filed plan older than 4 years surfaces a P-Index-due flag with enabling tool file_report.
- **Negative regression:** A freshly filed plan surfaces no cadence flag and no penalty.

## MF-05 — [Low] [OPEN] MMP threshold strict-greater-than while construction review is greater-or-equal

**Current status (source-verified):** manureManagementStatus uses effectiveAnimalUnits > MMP_ANIMAL_UNIT_THRESHOLD (engine/manure-management.ts:151) while constructionPermitReviewRequired uses >= 1000 (:205), so exactly 500 AU is exempt from MMP but exactly 1000 AU triggers review. source-verified.

**Fix (exact file/symbol):** Align both comparisons to the calibrated framework's stated at-or-above rule in engine/manure-management.ts#manureManagementStatus, or document the boundary explicitly in lat.md/environmental-systems.md.

- **Positive regression:** At 501 AU the plan is required; at exactly 500 AU it is not (strict rule retained).
- **Negative regression:** At 1000 AU construction review is required and a fee is quoted.

## Resolved since the prior v6 audit (source-verified)

These findings are recorded for continuity but are **not** open defects; each was verified fixed in current source and must not be carried forward.

### MF-06 — [Low] [RESOLVED] Prior v6 finding that the MMP AU threshold was unreachable is stale

**Evidence:** Historical finding claimed the 500 AU threshold could not be reached from a 400 AU opening because no tool wrote design capacity. Current source adds manureStorageAnimalUnits (engine/manure-management.ts:43-54) into animalUnitCapacity (:139-141) and registerManureFacility writes capacityKg (engine/manure-storage.ts:297), so applicability is reachable from registered storage.

**Resolution:** No code fix needed; the prior report must not carry the unreachable conclusion forward. Keep manureStorageAnimalUnits as the single kg-to-AU authority.

### MF-07 — [Low] [RESOLVED] Finished compost reaches the soil path

**Evidence:** Historical concern that finished compost might not reach the soil system. Current source routes applyFinishedCompost through applySoilAmendment (engine/manure-storage.ts:795, call at :809), so compost changes persisted soil.

**Resolution:** No fix needed; keep the single soil-amendment writer.
