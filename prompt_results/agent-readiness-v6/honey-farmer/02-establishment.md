# Stage 2 - Establishment

**Verdict: Partially functional** (source-verified; not runtime-probed).

`manage_bees action=establish` acquires colonies; `place` configures siting and can consume a briefed move plan; the helpers behind the briefing (`parseHiveBriefing`, `upsertApiarySeam`, `requireStandPlan`, `assessHiveSiting`, `geographyForageFactor`, `bloomBonusForField`) are wired into real handlers rather than being advisory-only. The gaps are a caller-controlled move rate and a siting seam that can disagree with the chosen placement.

## Evidence matrix

| Gate | Finding | Source | Evidence class |
|---|---|---|---|
| Exposed | `establish` and `place` dispatch through the single `manage_bees` entry | `src/farmbench/tools/livestock/registry-livestock-bees.ts:208-209,273-354` | source-verified |
| Reachable | `establish` needs the apiary catalog and cash ≥ `hive_value_cents`; opening apiary is empty and cash is 10,000,000c, so 30 colonies are affordable under `max_colonies` 30 | `registry-livestock-bees.ts:277-301`; `src/farmbench/catalog/data/apiary/apiary.json`; `src/farmbench/engine/scenario.ts:790` | source-verified |
| Executed | `establish` posts `apiary` debit / `cash` credit, appends the colony and persists `apiaryColonyHighWater` | `registry-livestock-bees.ts:303-354` | source-verified |
| Executed | `place` validates `site`, parses the briefing, enforces stand plans, prices a stress/move, writes the seam and updates placement | `registry-livestock-bees-actions.ts:91-293` | source-verified |
| Effective | `geographyForageFactor` is driven by a landscape-derived basis, not caller distances (caller distance/shade/wind keys are echoed as `ignoredArgs`) | `registry-livestock-bees-actions.ts:186-196`; `src/farmbench/engine/apiary-quality.ts:604-684` | source-verified |
| Effective | `assessHiveSiting` is read by the apiary tick for stock/water/spray hazards and drives colony health and herd health | `src/farmbench/engine/bees.ts:1183-1190,1351-1392` | source-verified |
| Effective | `bloomBonusForField` is read by the apiary tick and the projection | `bees.ts:1249-1272`; `apiary-quality.ts:1246-1271` | source-verified |
| Observable | `place` returns placement factor, geography basis, ignored args and stress/move cost | `registry-livestock-bees-actions.ts:272-292` | source-verified |
| Recoverable | a contracted colony without a stand plan gets `STAND_PLAN_REQUIRED` with `enablingTool: manage_bees` and `argument: standPlanId` | `src/farmbench/tools/livestock/registry-apiary-upkeep.ts:120-151` | source-verified |
| Durable | high-water id persists on `ExtendedSystemsState`; seam persists in `apiarySeams` (trimmed to 40) | `src/farmbench/engine/apiary-gates.ts:55-80`; `registry-apiary-upkeep.ts:97-114` | source-verified |

## Trace

- **Public tool/action and schema.** `manage_bees` with `action=establish|place|plan_move`; schema carries `colonyId`, `site`, `fieldId`, `siteKind`, `standId`, `standPlanId`, `waterCheckPassed`, `distanceKm`, `nightMove`, `forageTarget`, `contractId`, `labourRateCentsPerHour` is *not* in the provider schema (HNY-18).
- **Availability predicate.** Phase `M/A/E`; no prerequisite.
- **Handler.** `manageBeesCore` → `manageBeesPlace`; `planHiveMove` runs before the action switch (`registry-livestock-bees.ts:206-208`).
- **Engine mutation.** `establish`: new `ApiaryState` with health 80, population 20,000, mite 0.1, `valueCents = 25000 × 0.8`; `place`: `placement`, `placementFactor`, `placementConfigured`, `geographyBasis`, optional seam and move-plan consumption.
- **Scheduler/Night caller.** The apiary tick consumes the seam (`bees.ts:1181-1191`) and the stand-plan winter bonus (`bees.ts:1393-1398`); no work order is created - bees use direct-charge chores.
- **Persisted state and invariants.** `apiary[]`, `apiarySeams[]`, `hiveMovePlans[]`, `apiaryColonyHighWater`; the invariant fails closed when the high-water mark is behind a live `B-<n>` id (`lat.md/invariants.md:31`).
- **Observation/alert.** Placement, siting hazard and drift exposure appear in `Observation.apiary`; `apiary:siting` alerts name `reposition`.
- **Ledger/NAV settlement.** `establish` books 25,000c per hive against cash while the colony NAV starts at 20,000c (`hive_value × health`), a real 5,000c loss that health regrowth closes (`bees.ts:1550-1557`).
- **Repeatable/economical.** One-time `place` then `reposition`; 30-colony cap is state-enforced.

## Gaps

- `place` accepts a `siteKind` independent of `site` (e.g. `site=near_bloom` with `siteKind=yard`), so the siting hazard read and the placement factor can describe different sites; `reposition` forces `siteKind: site` (`registry-livestock-bees-actions.ts:114-134,207-225` vs `1258-1263`). HNY-23 (Low).
- Move cost is priced from a caller `labourRateCentsPerHour` (default 1800), so a 0 rate makes the paid move free (`registry-livestock-bees-actions.ts:147-159`). HNY-18 (Low).
- `upsertApiarySeam` trims to the newest 40 entries, which can silently drop a contracted colony's stand plan in a large apiary (`registry-apiary-upkeep.ts:107-113`).
