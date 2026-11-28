# Stage 4 — Return flow

Stage verdict: **Fully functional by source**. Evidence: **source-verified**.

## Scope

`manage_manure` haul/compost and `apply_manure` into soil nutrients, or honey harvest/grading into a saleable lot; real state mutation, inventory identity and no duplicate nutrient or product credit.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | manure and apiary-harvest tools registered once. | source-verified |
| Reachable | Manure/compost or honey prerequisites. | source-verified |
| Executed | `applyFinishedCompost`/`applyNutrients`/`harvestApiaryHoney` mutate state. | source-verified |
| Effective | Nutrients enter one ledger; honey lot graded via `honeyGrade`. | source-verified |
| Observable/recoverable | Nutrient and lot readouts observable. | source-verified |
| Settled/durable | Nutrient mass balance and lot identity persist. | source-verified |
| Repeatable/economical | `advanceManureStorageNight` composts; no duplicate credit. | source-verified |

## Complete trace

- **Public tool / action and schema:** `manage_manure`, `apply_manure`, `harvestApiaryHoney`.
- **Registration and availability predicate:** `manureToolEntries`, `manureStorageToolEntries`, apiary-harvest registry.
- **Handler:** `calculateManureNutrients`, `applyFinishedCompost`, `applyNutrients`, `harvestApiaryHoney` write state and lots.
- **Engine mutation:** Soil nutrients and honey inventory updated once.
- **Scheduler / Night caller:** `advanceManureStorageNight` composts in canonical Night system.
- **Persisted state and invariants:** Nutrient mass balance; `assertStateInvariants`.
- **Observation / alert:** Nutrient and honey-lot readouts with enabling tools.
- **Ledger / NAV / settlement:** No duplicate nutrient/product credit; lot value in NAV.

Exact source symbols: src/farmbench/engine/manure-application.ts#calculateManureNutrients; src/farmbench/engine/manure-storage.ts#advanceManureStorageNight / #applyFinishedCompost; src/farmbench/engine/soil.ts#applyNutrients; src/farmbench/tools/livestock/registry-apiary-harvest.ts#harvestApiaryHoney; src/farmbench/engine/apiary-quality.ts#honeyGrade.

## Positive path

Haul/compost manure and apply nutrients; or harvest and grade honey; assert one nutrient/lot credit.

## Negative / guard path

Apply without finished compost or harvest with no honey; assert `NO_DIGESTATE_INPUT`-style specific rejection with unchanged state.

## Findings raised in this stage

None. See `findings-and-fixes.md`.

## Evidence caveat

Source-only audit at commit `b22a8a34` (re-verified after `d65e9624`). No dispatcher, `bun test`, CLI or live provider run; runtime **not re-probed**. Persona: `--seed 1` (recorded, not executed); `standard` ruleset; `herd` detail; default opening; 365 days (1460 ticks).
