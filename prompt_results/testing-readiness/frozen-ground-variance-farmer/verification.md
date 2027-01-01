# Verification

Re-verified on 2026-12-29 against the current `src/`, `lat.md/` and dispatcher surface.

## Evidence classes

| Class | Meaning | Used for |
|---|---|---|
| `source-verified` | Anchor/symbol resolved in current tree | All cited symbols and files |
| `runtime-probed` | Fixed-seed dispatcher run observed | All five prompt checks (probe below) |

## Fixed-seed probe

- Script: `probes/probe-frozen-ground-variance.seed1.ts`
- Output: `probes/probe-frozen-ground-variance.seed1.out`
- Command: `bun prompt_results/testing-readiness/frozen-ground-variance-farmer/probes/probe-frozen-ground-variance.seed1.ts`
- Seed `1`; crop-year day `350` (frozen-ground window 338–365); `dairy_liquid_slurry`; CFO design capacity **1,800 AU** from `facility_dairy_freestall_large` (840 AU) + `facility_swine_finisher_commercial` (960 AU); field `F-001`, 5 acres, 3,785.411784 kg manure (1,000 gal).
- All returned states passed `assertStateInvariants`; no provider invoked.

### Observed scenario results

| Scenario | Code | `efficacyFactor` | Credited/gross N | New violations | Notes |
|---|---|---|---|---|---|
| A — caller `emergency_dnr_variance: true`, no state record | `OK` | 0.5 | 0.5 | `manure_window` | `snowCoverCm`/`groundFrozen`/`emergencyDnrVariance` echoed in `ignoredArgs` |
| B — `issue_dnr_variance`, soil +2 °C | `OK` | 1.0 | 1.0 | none | `winterRuleAssessment.emergencyVariance: true`, `prohibited: false` |
| C — `issue_dnr_variance`, soil −1 °C | `OK` | 0.5 | 0.5 | `manure_frozen` | variance cleared winter rule, frozen-soil cut still applied |
| D — state variance + setback breach (10 m, high-quality water) | `OK` | 0.5 | 0.5 | `manure_runoff` | `setback_breach:stream_waterbody` |
| E — state variance + surface broadcast, 120 h | `OK` | 0.7 | 0.7 | `manure_runoff` | `incorporation_late:surface_manure_past_4_days` |
| F — state variance + setback breach + 120 h surface | `OK` | 0.35 | 0.35 | two `manure_runoff` | both cuts stack multiplicatively |
| G — day 100 clean baseline | `OK` | 1.0 | 1.0 | none | control |
| H — `issue_dnr_variance` idempotency + caller args | `OK` / `ALREADY_CONTAINED` | 1.0 | 1.0 | none | `yearIndex`/`year`/`day`/`kind`/`emergency_dnr_variance` echoed as ignored |

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Identifier occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/manure-application.ts#manureWinterSpreadAssessment` | yes | yes | yes | 6 |
| `src/farmbench/engine/manure-application.ts#manureVarianceActive` | yes | yes | yes | 7 |
| `src/farmbench/engine/manure-application.ts#manureSetbackCheck` | yes | yes | yes | 10 |
| `src/farmbench/engine/manure-application.ts#manureIncorporationTiming` | yes | yes | yes | 5 |
| `src/farmbench/engine/manure-application.ts#issueManureVariance` | yes | yes | yes | 4 |
| `src/farmbench/engine/manure-application.ts#calculateManureNutrients` | yes | yes | yes | 8 |
| `src/farmbench/engine/compliance.ts#recordViolation` | yes | yes | yes | 20+ |
| `src/farmbench/engine/state/manure-invariants.ts#assertManureApplicationRecords` | yes | yes | yes | 3 |
| `src/farmbench/engine/nutrient-recommendations.ts#recordedManureNitrogenCreditLbNPerAcre` | yes | yes | yes | 2 |

## Tool wiring (live routes)

| Route | Symbol | Status |
|---|---|---|
| `apply_manure` → `applyManure` | `src/farmbench/tools/registry/manure.ts:217` (`manureToolEntries` at `:842`) | wired, probe-exercised |
| `issue_dnr_variance` → `issueManureVariance` | `src/farmbench/tools/registry/manure.ts:854` | wired, probe-exercised |
| Inspection lottery fine for recorded violations | `src/farmbench/engine/finance/compliance-night.ts:14` | wired (`INSPECTION_FINE_CENTS`: `manure_window` 10,000 c, `manure_frozen` 7,500 c, `manure_runoff` 5,000 c) |
| Credit consumption of accepted record | `src/farmbench/engine/nutrient-recommendations.ts:486` | wired, applies `efficacyFactor` once |

## Source files cited

- `src/farmbench/engine/manure-application.ts` — present
- `src/farmbench/engine/crop-nutrients.ts` — present (does not itself consume manure records; soil credit happens in `applyManure`)
- `src/farmbench/engine/crop-operations.ts` — present (no manure-record settlement path; soil credit is direct)
- `src/farmbench/engine/state/invariants-extra.ts` — present
- `src/farmbench/engine/state/invariants.ts` — present
- `src/farmbench/engine/state/manure-invariants.ts` — present
- `src/farmbench/engine/compliance.ts` — present
- `src/farmbench/engine/finance/compliance-night.ts` — present
- `src/farmbench/engine/scoring.ts` — present
- `src/farmbench/engine/nutrient-recommendations.ts` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/environmental-systems.md#Manure application` | yes |
| `lat.md/environmental-systems.md#Manure management` | yes |
| `lat.md/compliance-trade.md#Compliance filings` | yes |
| `lat.md/crop-operations.md#Nutrient uptake and settlement` | yes |
| `lat.md/scoring.md#NAV and outcomes` | yes |

## Summary

- Runtime scenarios: 8
- Silent-success failures (full credit after breach): 0
- Findings: 2 (1 medium, 1 low) — see [findings-and-fixes.md](findings-and-fixes.md)
- Pre-existing unrelated test failures noted in findings, not modified.

## Post-fix verification (2026-12-31)

### Fixed-seed probe (whole-kilogram mass)

- Script: `probes/probe-frozen-ground-variance.postfix.seed1.ts`
- Output: `probes/probe-frozen-ground-variance.postfix.seed1.out`
- Command: `bun prompt_results/testing-readiness/frozen-ground-variance-farmer/probes/probe-frozen-ground-variance.postfix.seed1.ts` — `exit 0`
- Why a new probe: the original probe uses fractional `manure_kg` (3,785.411784); the whole-kilogram boundary validator landed after the audit, so it now returns `VALIDATION_ERROR` before gates run. The original `.ts`/`.out` are kept unmodified.

| Scenario | `efficacyFactor` | Credited/gross N | New violations | Invariants |
|---|---|---|---|---|
| A — caller variance only | 0.5 | 0.5 | `manure_window` | valid |
| B — state variance, clean soil | 1.0 | 1.0 | none | valid |
| C — state variance, frozen soil | **1.0** (was 0.5) | **1.0** (was 0.5) | **none** (was `manure_frozen`) | valid |
| D — setback breach | 0.5 | 0.5 | one `manure_runoff` | valid |
| E — late incorporation | 0.7 | 0.7 | one `manure_runoff` | valid |
| F — setback + late incorporation | 0.35 | 0.35 | **one** `manure_runoff` (was two) | valid |
| G — day 100 clean baseline | 1.0 | 1.0 | none | valid |
| H — `issue_dnr_variance` idempotency | 1.0 | 1.0 | none | valid (`ALREADY_CONTAINED` on repeat) |

The scenario F violation now carries `reason = setback_breach:stream_waterbody+incorporation_late:surface_manure_past_4_days`.

### Targeted checks

| Command | Result |
|---|---|
| `bun test tests/unit/manure-variance-runoff-dedupe.test.ts` | PASS — 3 pass / 0 fail (new F1/F2 regressions) |
| `bun test tests/unit/manure-fixes-gates.test.ts` | PASS — 5 pass / 0 fail (audit's stale failure note no longer applies) |
| `bun test tests/unit/engine/calibrated-manure.test.ts` | PASS — 8 pass / 0 fail |
| `bun test tests/unit/manure-weather-readiness.test.ts` | PASS — 7 pass / 0 fail |
| `bunx biome check <touched files>` | PASS — 0 errors, 11 pre-existing `noShadow` warnings |
| `bun test tests/unit/manure-fixes-settlement.test.ts` | 3 pass / 2 fail — pre-existing, unrelated (strict schema rejects `sell_bulk_lot qty`; hand-built storage state violates mass conservation) |
| `bun test tests/unit/engine/manure-water-setbacks.test.ts` | 4 pass / 2 fail — pre-existing inconsistent-clock test harness (`{ ...clock, day: 100, phase: 'morning' }` without ticks) |

`lat.md` was not modified, so `lat check` was not required.

### Files changed by the fix

- `src/farmbench/tools/registry/manure.ts` — `applyManure` (frozen-soil cut gated on state variance; single `manure_runoff` record per application).
- `src/farmbench/engine/manure-storage.ts` — `applyFinishedCompost` (single `manure_runoff` record per application).
- `src/farmbench/engine/compliance.ts` — `recordViolation` accepts optional `reason`.
- `src/farmbench/engine/state/compliance-state.ts` — `ComplianceViolation.reason?`.
- `tests/unit/manure-variance-runoff-dedupe.test.ts` — new regressions.


