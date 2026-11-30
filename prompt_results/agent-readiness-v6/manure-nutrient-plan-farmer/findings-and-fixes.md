# Findings and fixes — manure and nutrient-plan farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **runtime-probed: none**, **historical** (prior-audit leads). No live model provider, dispatcher probe, `bun test`, or full suite was run.

**Frame:** seed 1 (not probed) · rulesetId `standard` · default/base opening (not probed) · 365 days (1460 ticks). Findings are severity-ranked; each carries an exact file/symbol fix plus a proposed positive and negative regression.

## Still open in current source

### MF-01 — Medium — [Medium] [OPEN] MMP status advertises unconfigured cadence while a live Night sweep enforces it

**Finding (source-verified).** `engine/manure-management.ts#manureManagementStatus:201,214` returns literal `'unconfigured'` for `annualUpdateEnforcement` and `constructionPermitEnforcement`, while `engine/compliance.ts#sweepMmpDeadlines:557` is called by `engine/finance/lending-night.ts:124` and `engine/manure-storage.ts#mmpCadenceView:1139` recomputes real `overduePenaltyCents` (consumed at `:1086` and `engine/observe.ts:2622`, and exposed by `tools/registry/manure-storage.ts:111`). `tools/registry/compliance.ts:241` repeats the `'unconfigured'` literal.

**Fix.** In `engine/manure-management.ts#manureManagementStatus`, replace the two literal strings with cadence values from a shared helper extracted from `engine/manure-storage.ts#mmpCadenceView`, and use the same helper in `tools/registry/compliance.ts:241`, so status and sweep agree.

**Positive regression scenario (proposed).** File at year 0 with anniversary day 60; advance into year 1 past day 90 without paying: `get_mmp_status` reports due/overdue and a non-zero penalty, and the sweep posts exactly one `MMP_ANNUAL_UPDATE_LATE` notice.

**Negative regression scenario (proposed).** With `lastAnnualFeePaidYearIndex` set to the current due year, status reports current and the sweep posts no penalty.

### MF-03 — Medium — [Medium] [OPEN] Generic filing fallback accepts caller-authored penalty rate and cap

**Finding (source-verified).** `tools/registry/compliance.ts:537-540` calls `filingPenaltyCents` with `daysLate`/`dailyPenaltyCents`/`capCents` all from `numberArg(input, ...)`; a caller can pass zero to avoid a modeled penalty on the generic fallback path (not the MMP-specific path). `COMPLIANCE_FILING_REQUIREMENTS` is already imported at `:18` and used at `:484`.

**Fix.** In `tools/registry/compliance.ts#file_report` fallback, source `dailyPenaltyCents`/`capCents` from the published `COMPLIANCE_FILING_REQUIREMENTS` entry and echo caller-supplied values in `ignoredArgs`.

**Positive regression scenario (proposed).** A late filing on a named requirement charges the published daily rate up to the cap; caller `capCents=0` is reported in `ignoredArgs`.

**Negative regression scenario (proposed).** An on-time filing charges zero regardless of caller values.

### MF-02 — Low — [Low] [OPEN] Cadence helper set has no production caller

**Finding (source-verified).** `mmpPIndexUpdateDue` (`:298`), `mmpSoilTestDue` (`:315`), `mmpSoilSamplesRequired` (`:332`), `mmpAnniversaryMonthDue` (`:340`) and `syntheticNmpThresholdEnforcementStatus` (`:355`) are exported from `engine/manure-management.ts`, but a src-wide scan finds no caller outside that file.

**Fix.** Wire the helpers into `engine/compliance.ts#sweepMmpDeadlines` / the `get_mmp_status` payload, or label them advisory-only in `lat.md/environmental-systems.md` and a public read tool.

**Positive regression scenario (proposed).** A filed plan older than 4 years surfaces a P-Index-due flag with enabling tool `file_report`.

**Negative regression scenario (proposed).** A freshly filed plan surfaces no cadence flag and no penalty.

### MF-05 — Low — [Low] [OPEN] MMP threshold strict-greater-than while construction review is greater-or-equal

**Finding (source-verified).** `manureManagementStatus` uses `effectiveAnimalUnits > MMP_ANIMAL_UNIT_THRESHOLD` (`engine/manure-management.ts:151`, threshold 500 at `:12`) while `constructionPermitReviewRequired` uses `>= 1_000` (`:205`), so exactly 500 AU is exempt from MMP but exactly 1000 AU triggers review.

**Fix.** Align both comparisons to the calibrated framework's stated at-or-above rule in `engine/manure-management.ts#manureManagementStatus`, or document the boundary explicitly in `lat.md/environmental-systems.md`.

**Positive regression scenario (proposed).** At 501 AU the plan is required; at exactly 500 AU it is not (strict rule retained).

**Negative regression scenario (proposed).** At 1000 AU construction review is required and a fee is quoted.

## Resolved since the prior audit

These previously-open findings no longer reproduce at current source. Each is closed by the exact current symbol named; they are carried for continuity only and are **not** open findings.

- **MF-04 — overflow fine re-charged nightly — resolved (source-verified).** Closed by: engine/manure-storage.ts uses extendedSystems.manureOverflowMarks episode markers (:514,523-531,550-555,619).
- **MF-06 — MMP AU threshold unreachable — resolved (source-verified).** Closed by: engine/manure-management.ts#manureStorageAnimalUnits (:43-54) feeds animalUnitCapacity (:139-141).
- **MF-07 — finished compost to soil — resolved (source-verified).** Closed by: engine/manure-storage.ts#applyFinishedCompost routes through applySoilAmendment.

## Verified working (no finding; source-verified)

Current relevant symbols re-opened in `src/`: `src/farmbench/engine/manure-management.ts#mmpCadenceStatus`, `src/farmbench/engine/manure-management.ts#MmpCadenceStatus`. Changed files: `src/farmbench/engine/manure-management.ts`, `src/farmbench/engine/finance-system.ts`, `src/farmbench/engine/finance/lending-night.ts`, `src/farmbench/tools/registry/manure.ts`. Each was confirmed present at its current owner; where a symbol only partially closes a gap, that is recorded on the still-open finding instead of as a closure.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Source-derived arithmetic can establish an impossibility but cannot prove a dispatcher path succeeds; persona profitability is not claimed without a fixed-seed persona run.
