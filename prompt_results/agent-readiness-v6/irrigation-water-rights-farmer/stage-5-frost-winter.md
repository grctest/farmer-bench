# Stage 5 — Frost and winter

**Stage verdict:** Partially functional · **Technical:** Partially functional · **Economic:** Not verifiable (source-only; no persona season run).

**Evidence labels:** source-verified (current tree) · committed-artifact (repo docs/reference) · historical (prior audit, leads only). No runtime-probed claims.

**Audit frame:** seed: not probed (source-only) · rulesetId: standard (default per root README) · opening scenario id: not probed · horizon: 365 days.

## Scope

manage_water_ops (M/A/E, frost/pivot/outlet/status), winterise_irrigation (M/A/E), plant_field frost gates/overrides; same-day frost-arm resolution at Night, actual-temperature outcomes, pivot service, drainage, day-280 winterisation and burst-pipe refusal/repair recovery.

## Evidence chain

| Link | Current source | What it establishes | Label |
|---|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/water-operations.ts#waterOpsToolEntries; src/farmbench/tools/registry/field-work.ts#winterise_irrigation` | entries present with M/A/E phases | source-verified |
| Provider schema / fallback / aliases | `src/farmbench/tools/input-schema-fallbacks.json#manage_water_ops / #winterise_irrigation` | action/verb/fieldId keys admitted | source-verified |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs` | generated validation | source-verified |
| Handler | `src/farmbench/tools/registry/water-operations.ts#manage_water_ops` | frost/pivot/outlet/status dispatch to engine helpers | source-verified |
| Engine mutation | `src/farmbench/engine/water-operations.ts#armFrostProtection / #servicePivot / #setDrainageOutlet` | state mutations for arming and service | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses` | calls advanceWaterOpsNight each Night | source-verified |
| Persisted state / invariants | `src/farmbench/engine/water-rights.ts#frostProtectionOutcome / #winterisationStatus / #burstPipeOutcome` | outcomes derived from persisted arm/winter state | source-verified |
| Observation | `src/farmbench/engine/observe-alerts.ts#winterisationStatus / src/farmbench/engine/observe-views.ts` | winter and frost notices surfaced | source-verified |
| Ledger / NAV / scoring | `src/farmbench/engine/agronomy-charges.ts#burstPipeOutcome` | repair bill posted when overdue burst fires | source-verified |

## Positive path

Arming frost protection before a freezeNight yields a bounded reduction in failed-stand risk; winterise_irrigation before day 280 prevents the deterministic overdue/freeze burst and its repair bill.

## Negative / guard path

An unarmed frost night resolves with actual-temperature loss; an overdue, un-winterised system bursts at Night and irrigation is physically gated until repair; plant_field frost gate requires an explicit override and carries failedStandRisk.

## Exact citations

- `src/farmbench/engine/water-operations.ts#advanceWaterOpsNight`
- `src/farmbench/engine/water-rights.ts#frostProtectionOutcome`
- `src/farmbench/engine/water-rights.ts#winterisationStatus`
- `src/farmbench/engine/water-rights.ts#burstPipeOutcome`
- `src/farmbench/engine/water-rights.ts#frostPlantingGate`

## Stage findings

No stage-specific defect confirmed in the current tree; see `findings-and-fixes.md` for cross-stage items.
