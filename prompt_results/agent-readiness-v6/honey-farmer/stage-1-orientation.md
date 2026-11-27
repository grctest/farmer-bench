# Stage 1 — Orientation

**Question:** Can the agent see colony strength, mite/withdrawal state, split readiness, winter risk, bloom calendar, buyer standing and enabling tools?

## Evidence matrix

| Claim | Source | Class | Status |
|---|---|---|---|
| `get_apiary_quality` registered | `src/farmbench/tools/registry/foundation.ts#foundationToolEntries` line 563 (`apiaryQuality`), entry at line 854 | source-verified | Pass |
| `get_bee_treatment_guard` registered | `src/farmbench/tools/livestock/bees.ts#beesToolEntries` line 19 | source-verified | Pass |
| `manage_bees action:inspect` registered | `src/farmbench/tools/livestock/apiary.ts#apiaryToolEntries` line 41 | source-verified | Pass |
| Split readiness and winter risk are state-derived | `src/farmbench/engine/bees.ts#deriveSplitReady` line 252, `#deriveWinterRisk` line 263; used by `foundation.ts:609,615` | source-verified | Pass |
| Bloom calendar and apiary calibration exported | `src/farmbench/engine/calibrated-livestock.ts#APIARY_BLOOM_CALENDAR` line 264, `#CALIBRATED_APIARY` line 296 | source-verified | Pass |
| Buyer standing is a single accessor | `src/farmbench/engine/buyer-standing.ts#getBuyerStanding` line 81; `lat.md/v6-remediation.md` | source-verified | Pass |
| Alerts name enabling tools | `engine/bees.ts` alert block lines 753–809 (`manage_bees action:feed/treat/requeen`, `action:store`, `action:reposition`) | source-verified | Pass |

## Trace

- **Public tools:** `get_apiary_quality`, `get_bee_treatment_guard`, `manage_bees action:inspect`, `get_observation`, `get_profit_levers`.
- **Schema:** `manage_bees` has no hand-written inputSchema; `fallbackArgKeysFor('manage_bees')` supplies the broad closed key set via `COMMON_TOOL_ARG_KEYS`.
- **Handler:** read-only projections from `state.apiary`, `state.inventory`, buyer standing and bloom calendar.
- **Observation:** `buildObservation` apiary rows with mite level, honey kg, withdrawal flag and enabling tools.
- **Settlement:** none.

## What works

The treatment guard is unusually honest: it reports live mite load, withdrawal days remaining, whether a forced treatment would condemn supers, and a `honeySaleBlocked` flag with an enabling tool before the agent acts. Split readiness and winter risk come from state, not caller labels.

## What is broken or missing

The bloom calendar is catalog data but `get_apiary_quality` does not project the upcoming bloom windows or required hive counts per field; an agent must read `manage_bees action:offers` and observability tools separately. Buyer standing is not surfaced in the apiary status tool.

## Fix

Add `bloomWindows`, `hivesRequiredByField` and `buyerStanding` to the `get_apiary_quality` response using `requiredHivesPerAcre` (`engine/bees.ts:534`) and `getBuyerStanding` (`buyer-standing.ts:81`).

## Regression scenarios

- **Positive:** a honey-bearing colony with high mites produces a guard response with `condemns: true` and `enablingTool: manage_bees action:harvest honey before a forced treatment`.
- **Negative:** an empty apiary returns `NOT_FOUND` with `enablingTool: manage_bees action:establish` and no state mutation.
