# Findings and fixes — manure and nutrient-plan farmer (current-source re-run, 2026-11-29)

Re-derived by direct reads of current source at commit `b170effb`. Every claimed prior gap was reopened against its current symbol; prior text is retained only as **historical** leads. No fix was applied and no regression executed. Ranking: Critical (core-loop blocker/state corruption/harness crash/money mint); High (advertised capability dead/materially misleading/economically exploitable/major compliance gap); Medium (partial mechanic/hidden state/material friction); Low (localized schema/document/helper drift). Every finding cites exact current source and gives a fix plus positive and negative regression scenarios. Material claims are **source-verified** or **committed-artifact**; runtime is **not re-probed**.

## MF-01 — [Medium] [OPEN] MMP status advertises unconfigured cadence while a live Night sweep enforces it

**Current status (source-verified):** `engine/manure-management.ts#manureManagementStatus:201,214` returns literal `'unconfigured'` for `annualUpdateEnforcement` and `constructionPermitEnforcement`, while `engine/compliance.ts#sweepMmpDeadlines:557` is called by `engine/finance/lending-night.ts:124` and `engine/manure-storage.ts#mmpCadenceView:1139` recomputes real `overduePenaltyCents` (consumed at `:1086` and `engine/observe.ts:2622`, and exposed by `tools/registry/manure-storage.ts:111`). `tools/registry/compliance.ts:241` repeats the `'unconfigured'` literal.

**Fix (exact file/symbol):** In `engine/manure-management.ts#manureManagementStatus`, replace the two literal strings with cadence values from a shared helper extracted from `engine/manure-storage.ts#mmpCadenceView`, and use the same helper in `tools/registry/compliance.ts:241`, so status and sweep agree.

- **Positive regression:** File at year 0 with anniversary day 60; advance into year 1 past day 90 without paying: `get_mmp_status` reports due/overdue and a non-zero penalty, and the sweep posts exactly one `MMP_ANNUAL_UPDATE_LATE` notice.
- **Negative regression:** With `lastAnnualFeePaidYearIndex` set to the current due year, status reports current and the sweep posts no penalty.

## MF-03 — [Medium] [OPEN] Generic filing fallback accepts caller-authored penalty rate and cap

**Current status (source-verified):** `tools/registry/compliance.ts:537-540` calls `filingPenaltyCents` with `daysLate`/`dailyPenaltyCents`/`capCents` all from `numberArg(input, ...)`; a caller can pass zero to avoid a modeled penalty on the generic fallback path (not the MMP-specific path). `COMPLIANCE_FILING_REQUIREMENTS` is already imported at `:18` and used at `:484`.

**Fix (exact file/symbol):** In `tools/registry/compliance.ts#file_report` fallback, source `dailyPenaltyCents`/`capCents` from the published `COMPLIANCE_FILING_REQUIREMENTS` entry and echo caller-supplied values in `ignoredArgs`.

- **Positive regression:** A late filing on a named requirement charges the published daily rate up to the cap; caller `capCents=0` is reported in `ignoredArgs`.
- **Negative regression:** An on-time filing charges zero regardless of caller values.

## MF-02 — [Low] [OPEN] Cadence helper set has no production caller

**Current status (source-verified):** `mmpPIndexUpdateDue` (`:298`), `mmpSoilTestDue` (`:315`), `mmpSoilSamplesRequired` (`:332`), `mmpAnniversaryMonthDue` (`:340`) and `syntheticNmpThresholdEnforcementStatus` (`:355`) are exported from `engine/manure-management.ts`, but a src-wide scan finds no caller outside that file.

**Fix (exact file/symbol):** Wire the helpers into `engine/compliance.ts#sweepMmpDeadlines` / the `get_mmp_status` payload, or label them advisory-only in `lat.md/environmental-systems.md` and a public read tool.

- **Positive regression:** A filed plan older than 4 years surfaces a P-Index-due flag with enabling tool `file_report`.
- **Negative regression:** A freshly filed plan surfaces no cadence flag and no penalty.

## MF-05 — [Low] [OPEN] MMP threshold strict-greater-than while construction review is greater-or-equal

**Current status (source-verified):** `manureManagementStatus` uses `effectiveAnimalUnits > MMP_ANIMAL_UNIT_THRESHOLD` (`engine/manure-management.ts:151`, threshold 500 at `:12`) while `constructionPermitReviewRequired` uses `>= 1_000` (`:205`), so exactly 500 AU is exempt from MMP but exactly 1000 AU triggers review.

**Fix (exact file/symbol):** Align both comparisons to the calibrated framework's stated at-or-above rule in `engine/manure-management.ts#manureManagementStatus`, or document the boundary explicitly in `lat.md/environmental-systems.md`.

- **Positive regression:** At 501 AU the plan is required; at exactly 500 AU it is not (strict rule retained).
- **Negative regression:** At 1000 AU construction review is required and a fee is quoted.

## Resolved since the prior audit (source-verified) — do not carry forward

### MF-04 — [Medium] [RESOLVED] Overflow fine no longer re-charges every night

**Evidence:** Historical finding claimed `advanceManureStorageNight` charged `MANURE_STORAGE_KINDS[kind].overflowFineCents` every night while generation continued. Current source seeds an episode marker set from `extendedSystems.manureOverflowMarks` (`engine/manure-storage.ts:514`), charges only when the facility is not already marked (`:523-531`), clears the mark once drawdown drops below freeboard (`:550-555`), and persists `[...marks]` at `:619`. Notices also carry unique ids via `uniqueNoticeId` at `:537`.

**Resolution:** No code fix needed; the prior nightly-fine conclusion no longer reproduces.

### MF-06 — [Low] [RESOLVED] MMP AU threshold is reachable

**Evidence:** `manureStorageAnimalUnits` (`engine/manure-management.ts:43-54`) feeds `animalUnitCapacity` (`:139-141`) and `registerManureFacility` writes capacity (`engine/manure-storage.ts`), so applicability is reachable from registered storage.

**Resolution:** No fix needed; keep `manureStorageAnimalUnits` as the single kg-to-AU authority.

### MF-07 — [Low] [RESOLVED] Finished compost reaches the soil path

**Evidence:** `applyFinishedCompost` routes through `applySoilAmendment` in `engine/manure-storage.ts`, so compost changes persisted soil.

**Resolution:** No fix needed; keep the single soil-amendment writer.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 2 |
| Low | 2 |
