# manure and nutrient-plan farmer — agent readiness v6 (current-source re-run)

**Re-run metadata:** Re-audited 2026-11-29 against current source at commit `b170effb` (HEAD), after commits `2d7e676d`, `54238115`, `9fe6429a`, `d2ebf4c0`, `b170effb` landed over the prior audit's `b22a8a34`. All 10 deliverables were fully rewritten from direct `src/` and `lat.md/` reads; prior text is retained only as **historical** leads. No protected folder was modified.

## Overall verdict: Partially functional

**Technical support:** MMP applicability/fees, storage registration/fill, application/setbacks, haul/compost and deadline sweeps are source-supported. Four gaps remain: status reports `unconfigured` cadence while a live sweep enforces it (MF-01), the generic filing fallback trusts caller penalty rate/cap (MF-03), cadence helpers have no production caller (MF-02), and the MMP threshold uses strict `>` while construction review uses `>=` (MF-05).

**Economic viability:** Not verifiable from source alone. `REAL_TOOL_PERSONA_LENSES` (`src/farmbench/validity/persona-lanes.ts:41-112`) has no dedicated MMP/manure persona entry, so there is no manure-specific counterfactual lane. The published `nutrient-sufficiency-uptake-farmer` lens prices soil N/P/K (`runner/lifecycle-drivers-environmental.ts:740-746`), not MMP fees, overflow fines, haul freight or compost nutrient return. `docs/reference/scripted-year-baseline.json` leaves all three published seeds unprofitable, and no dispatcher run was executed. Manure compliance/return economics remain unpriced from source.

## Persona parameters and evidence policy

Recorded parameters (not probed): `--seed 1`, `standard` ruleset, default opening scenario, 365-day horizon / 1,460 ticks.

Evidence classes: **source-verified** (current `src/` reads at `b170effb`), **committed-artifact** (dated `lat.md/`, README, CHANGELOG, reference baseline), **historical** (prior text as leads only). No **runtime-probed** evidence: no dispatcher probe, `bun test`, check chain, script, CLI or live provider was run (no operator authorization).

## Scope

Regulatory manure path (filings, fees, bans), storage, application, haul/compost and nutrient return. Out of scope: herd production depth, certification premiums and biogas except where a manure decision changes them (prompt section 5).

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 2 |
| Low | 2 |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Plan and fees | Partially functional | [stage-2-plan-and-fees.md](stage-2-plan-and-fees.md) |
| 3 | Storage | Fully functional by source | [stage-3-storage.md](stage-3-storage.md) |
| 4 | Application | Partially functional | [stage-4-application.md](stage-4-application.md) |
| 5 | Haul and compost | Fully functional by source | [stage-5-haul-and-compost.md](stage-5-haul-and-compost.md) |
| 6 | Deadlines | Partially functional | [stage-6-deadlines.md](stage-6-deadlines.md) |
| 7 | Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

1. **MF-01 (Medium):** `engine/manure-management.ts:201,214` return `annualUpdateEnforcement`/`constructionPermitEnforcement` as literal `'unconfigured'`, while `engine/compliance.ts#sweepMmpDeadlines:557` (called at `engine/finance/lending-night.ts:124`) and `engine/manure-storage.ts#mmpCadenceView:1139` enforce and price real cadence.
2. **MF-03 (Medium):** `tools/registry/compliance.ts:537-540` sources `daysLate`/`dailyPenaltyCents`/`capCents` from `numberArg(input, ...)`, letting a caller pass zero on the generic fallback path.
3. **MF-02 (Low):** `mmpPIndexUpdateDue`, `mmpSoilTestDue`, `mmpSoilSamplesRequired`, `mmpAnniversaryMonthDue`, `syntheticNmpThresholdEnforcementStatus` (`engine/manure-management.ts:298-357`) have no caller outside their defining file.
4. **MF-05 (Low):** MMP threshold uses strict `effectiveAnimalUnits > MMP_ANIMAL_UNIT_THRESHOLD` (`:151`) while construction review uses `>= 1_000` (`:205`).

## Now-fixed / re-verified items

- **MF-04 — RESOLVED (source-verified).** The prior "overflow fine re-charges every night" finding no longer reproduces. `engine/manure-storage.ts#advanceManureStorageNight:514` seeds `manureOverflowMarks`, charges once per episode at `:523-531`, clears the mark on drawdown below freeboard at `:550-555`, and persists at `:619`.
- **MF-06 — RESOLVED (source-verified).** Applicability is reachable: `manureStorageAnimalUnits` feeds `animalUnitCapacity` (`manure-management.ts:43-54,139-141`) and `registerManureFacility` writes capacity (`manure-storage.ts`).
- **MF-07 — RESOLVED (source-verified).** Finished compost reaches the soil path via `applyFinishedCompost` → `applySoilAmendment`.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source, 2026-11-30)

**Current verdict: Partially functional.** Re-traced against current `src/` (post-remediation working tree); earlier commit/date metadata above is **historical** and prior status was never inherited.
**Core gaps:** Medium 2, Low 2 open finding(s). Resolved: MF-04 — overflow fine re-charged nightly; MF-06 — MMP AU threshold unreachable; MF-07 — finished compost to soil. No runtime probe was run.

Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; the stage verdicts in the index above were renewed against current `src/`. Runtime behavior was not re-probed.
