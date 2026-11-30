# Stage 4 — Return flow

Audit frame: `--seed 1` (recorded, not executed) · `standard` · default opening · 365 days. Evidence **source-verified** unless labelled; runtime not re-probed.

Stage verdict: **Fully functional by source**.

## Scope

`manage_manure` haul/compost and `apply_manure` into soil nutrients, or honey harvest/grading into a saleable lot; verify real state mutation, inventory identity and no duplicate nutrient/product credit.

## Evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | Manure storage/application and apiary harvest tools registered once. | `tools/registry/manure.ts#manureToolEntries`; `tools/registry/manure-storage.ts#manureStorageToolEntries`; `tools/livestock/registry-apiary-harvest.ts#harvestApiaryHoney` | source-verified | Pass |
| Reachable | Haul/compost requires capacity and compliance gates; honey harvest requires hives. | `manure-storage.ts#advanceManureStorageNight`; `manure-application.ts#calculateManureNutrients` | source-verified | Pass |
| Executed | Handler mutates manure storage/soil nutrients or creates honey lot. | `manure-storage.ts#applyFinishedCompost`; `soil.ts#applyNutrients`; `apiary-quality.ts#honeyGrade` | source-verified | Pass |
| Effective | Nutrients mass-balance into one ledger; honey grade/withdrawal gate sale. | `manure-application.ts#calculateManureNutrients`; `soil-amendments.ts#applySoilAmendment`; `apiary-quality.ts#honeyGrade` | source-verified | Pass |
| Observable / recoverable | Nutrient and lot notices with enabling tools. | `engine/observe.ts#buildObservation` | source-verified | Pass |
| Settled / durable | Lot identity and nutrient ledger persisted; no duplicate credit. | `state/invariants-extra.ts`; `state/invariants.ts#assertStateInvariants` | source-verified | Pass |
| Repeatable / economical | Second return cycle structurally available; nutrient economics not probed. | README.md | committed-artifact | Not verifiable |

## Complete trace

- **Public tool / action and schema:** manure haul/compost/apply; apiary honey harvest.
- **Registration / availability predicate:** storage capacity/compliance; hives present.
- **Handler:** nutrient ledger or honey lot mutation.
- **Engine mutation:** soil nutrient state/inventory persisted.
- **Scheduler / Night caller:** `advanceManureStorageNight` in Night pass.
- **Persisted state / invariants:** mass balance and unique lots.
- **Observation / alert:** nutrient/lot notices.
- **Ledger / NAV / settlement:** no double nutrient/product credit.

## Positive path

Haul/compost manure and apply to a field; assert one nutrient credit and correct inventory identity.

## Negative / guard path

Apply without finished compost or over capacity; assert typed rejection with unchanged soil state.

## Findings raised in this stage

None. See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence caveat

Source-only at `b170effb`; runtime **not re-probed**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/apiary-quality.ts#driftExposureForPlacement`, `src/farmbench/engine/bees.ts#colonyWaterHaulCostCents`, `src/farmbench/engine/agronomy.ts#waterStressKyDiagnostics`. Historical stage analysis above is retained; no runtime probe was run.
