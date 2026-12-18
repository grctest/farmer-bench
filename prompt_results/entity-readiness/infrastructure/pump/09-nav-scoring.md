# Stage 9: NAV, write-down and scoring

**Stage verdict: Fully functional** — evidence class **source-verified** (no runtime probe was performed).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `computeNav`/`computeDetailedNav` and status readouts are public; single NAV pricer |
| Reachable | PASS | NAV called by scoring system, finance tools and replay/human-baseline callers |
| Executed | PASS | `computeNav` includes the infrastructure sub-bucket via the shared pricer |
| Effective | PASS | failed pump is written down once (condition scaling + one repair-cost step); repair restores |
| Observable and recoverable | PASS | status shows condition/failed; `repair_infrastructure_asset` restores NAV |
| Settled and durable | PASS | NAV is a pure function of persisted state; no double posting |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run was executed |

## Complete trace

- **Public tool / action + schema:** `computeNav` in `src/farmbench/engine/scoring.ts#1032`, `computeDetailedNav` at #1922; `get_detailed_nav`/`get_nav` tool in `src/farmbench/tools/registry/observability.ts#...` (line 1472) and finance tools (`registry/finance.ts` lines 1320, 1524, 1800).
- **Availability predicate:** pure functions of `FarmState`; no gating.
- **Handler:** NAV composers call raw sums once.
- **Engine mutation:** none (NAV is a read).
- **Scheduler/Night caller:** `scoring` slot in `tick.ts#CANONICAL_SYSTEM_ORDER` (line 41); Night asset damage (Stage 7) changes the condition the pricer reads.
- **Persisted state and invariants:** `computeNav`'s raw sums (`scoring.ts#788`) add `infrastructureAssetNavValueCents(state)` into the `structures` bucket; `infrastructureAssetNavCents` is repeated as a named sub-bucket for readers (lines 784–796). `computeDetailedNav` reconciles to `computeNav` (lines 1926+).
- **Single authority:** `src/farmbench/engine/scoring-nav-helpers.ts#infrastructureAssetNavValueCents` (lines 27–40): basis `infrastructureRegistrationCostCents(kind)`, times bounded `conditionPct/100`, minus `repairCostCents` once when `failed`. `src/farmbench/engine/infrastructure-service.ts#infrastructureAssetNavCents` (lines 336–342) delegates to it; no divergent second pricer.
- **Observation/alert:** `STRUCTURE_STORM_DAMAGE` notice reports the write-down; `get_detailed_nav` exposes reconciled buckets.
- **Ledger/NAV settlement:** registration and repair post ledger entries once (Stages 1/5); NAV itself is not a posting.
- **Exact source symbols:** `computeNav`, `computeDetailedNav`, `infrastructureAssetNavValueCents`, `infrastructureAssetNavCents`, `applyStructureWeatherDamage`, `FAILED_BIN_SPOILAGE_STEP`, `failedStorageSpoilageFactor`.
- **Evidence class:** source-verified.

## Entity-specific checks

- The structure write-down is owned by `applyStructureWeatherDamage` (condition/resale write), which the single pricer consumes via persisted `conditionPct`; a failed pump reduces NAV once (100,000×0.85 − 15,000 = 70,000c from a 100,000c basis) and repair restores 100,000c.
- `FAILED_BIN_SPOILAGE_STEP = 0.25` and `failedStorageSpoilageFactor` reach the sale side via `src/farmbench/engine/market-system.ts#...` (line 631) and `src/farmbench/tools/registry/storage.ts#...` (line 2435) — confirmed, though this is the bin/silo/cooler path, not the pump.
- Power-continuity bucket consumer confirmed (`scoring.ts#681–683` reads `extendedSystems.power.availabilityFactor` produced by `applyPowerAvailabilityBucket`), but it is grid/generator-derived and **not** credited to the pump (scope guardrail honored).

## Findings

- No stage-specific finding. See [findings-and-fixes.md](findings-and-fixes.md).

Back to the [pack index](../README.md).
