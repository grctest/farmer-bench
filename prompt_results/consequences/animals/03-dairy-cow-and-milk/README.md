# Dairy cow and milk consequence audit

**Overall verdict: Partially functional.** Milking, SCC/mastitis, cold-chain, dry-off, HPAI hold, commingled-lot settlement and paid recovery are wired through public tools and persisted state. The notable defects are a unit error in the HPAI milk hold (`milkHoldDays` used as ticks), the absence of an explicit bulk-tank hygiene state, and shared disposal/SCC issues.

## Run identity

| Field | Value |
|---|---|
| Seed | `1` (repeat `2`, `3` for determinism claims) |
| Ruleset | `standard` as requested; single shipped mode based on the former `realism_v1` physics (`README.md` §Rulesets) |
| Opening scenario | `buildStartingState`: one layer herd `H-001`; no dairy herd seeded (`src/farmbench/engine/scenario.ts#LIVESTOCK`) |
| Observability / detail | `full` / `herd` as requested; shipped `resolveRunConfig` resolves `individual`, which adds per-cow rows via `dairyPerCow`/`advanceDairyCows` |
| Perturbation | `baseline` |
| Difficulty / stance | `standard` / `pragmatist` |
| Horizon | 365 days (730 for SCC/hold/dry-off carry-over) |
| Runtime | **Not re-probed**; all claims source-verified or committed-artifact. |

## Evidence classes

source-verified / committed-artifact / historical / runtime-probed (none here). A projected yield or advisory notice is not a milk-lot settlement; `survivorsAfterDays` is advisory.

## Technical support result

Supported with gaps. A dairy herd is bought through `buy_livestock`; milking needs a delivered parlor or robot and is settled by `collectLivestock` (`src/farmbench/tools/livestock/registry-livestock.ts:1194`). The Night tick owns SCC, mastitis, missed milkings, tank temperature and HPAI hold (`src/farmbench/engine/livestock-tick.ts:1002-1073`). Milk lots carry collection-time grade and are settled once by `sellLivestockProduct` (`src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`). `manage_dairy` provides paid cooler service, emergency cool-down, mastitis treatment and CIP (`src/farmbench/tools/registry/animal-care.ts:1903`).

## Economic result

Not verifiable from source alone. Milk pays the Class III base times component/SCC multipliers minus dump share and spoilage; a season's profitability needs a runtime run.

## Coverage caveats

- Only `lat.md/*.md` (excluding tests/cache), root `README.md` and `CHANGELOG.md` were used as design evidence; `plans/`/`deferred/` were not treated as truth.
- Prior `prompt_results/` text was used only as a historical lead.
- The bulk tank is optional at collection; a herd can milk through a parlor without binding a tank, in which case capacity and cooler come from defaults (see Gate 1).
- No tests, lint, typecheck, `lat check` or providers were run.
