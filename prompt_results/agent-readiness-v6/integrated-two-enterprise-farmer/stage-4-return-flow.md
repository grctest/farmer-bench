# Stage 4 — Return flow

Stage verdict: **Fully functional by source**.

## Scope

`manage_manure` haul/compost, `apply_manure` into soil nutrients, or honey harvest/grading into a saleable lot.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `manage_manure` haul/compost, `apply_manure` into soil nutrients, or honey harvest/grading into a saleable lot. | source-verified |
| Reachable | Manure tools (manure.ts, manure-storage.ts), apiary harvest (registry-apiary-harvest.ts). | source-verified |
| Executed | Registered once each; capacity/compliance gates on application. | source-verified |
| Effective | `calculateManureNutrients` and `applyFinishedCompost`/`applySoilAmendment` feed one nutrient ledger; `harvestApiaryHoney` mints graded honey lots with withdrawal holds. | source-verified |
| Observable/recoverable | Manure nutrient value and honey grade/withdrawal are observable. | source-verified |
| Settled/durable | No duplicate nutrient or product credit; application and sale post once. | source-verified |
| Repeatable/economical | Haul/compost manure and apply to a field; assert one nutrient ledger credit and no double count. / Sell honey during withdrawal or apply finished compost twice; assert a specific hold/rejection with unchanged inventory. | source-verified |

## Complete trace

- **Public tool / action and schema:** `manage_manure` haul/compost, `apply_manure` into soil nutrients, or honey harvest/grading into a saleable lot.
- **Registration and availability predicate:** Manure tools (manure.ts, manure-storage.ts), apiary harvest (registry-apiary-harvest.ts).
- **Handler:** Registered once each; capacity/compliance gates on application.
- **Engine mutation:** `calculateManureNutrients` and `applyFinishedCompost`/`applySoilAmendment` feed one nutrient ledger; `harvestApiaryHoney` mints graded honey lots with withdrawal holds.
- **Scheduler / Night caller:** `advanceManureStorageNight` composts stockpiles at Night; honey withdrawal holds are night/tick-derived.
- **Persisted state and invariants:** Nutrient mass balance and lot identity persist; `assertLivestock`/apiary invariants bound records.
- **Observation / alert:** Manure nutrient value and honey grade/withdrawal are observable.
- **Ledger / NAV / settlement:** No duplicate nutrient or product credit; application and sale post once.

Exact source symbols: src/farmbench/engine/manure-application.ts#calculateManureNutrients; src/farmbench/engine/manure-storage.ts#advanceManureStorageNight; src/farmbench/engine/soil.ts#applyNutrients; src/farmbench/tools/livestock/registry-apiary-harvest.ts#harvestApiaryHoney; src/farmbench/engine/apiary-quality.ts#honeyGrade.

## Positive path

Haul/compost manure and apply to a field; assert one nutrient ledger credit and no double count.

## Negative / guard path

Sell honey during withdrawal or apply finished compost twice; assert a specific hold/rejection with unchanged inventory.

## Findings raised in this stage

none. See `findings-and-fixes.md` for the ranked fix and proposed regression scenarios.

## Evidence caveat

Source-only audit. No dispatcher call, `bun test`, CLI run or live provider was executed; runtime behavior is **not re-probed**. Persona parameters: --seed 1 (persona parameter recorded; dispatcher run NOT executed); ruleset standard; livestock detail herd; opening scenario default/base opening state; horizon 365 days (1460 ticks).
