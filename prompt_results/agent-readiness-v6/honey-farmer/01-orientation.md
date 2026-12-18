# Stage 1 - Orientation

**Verdict: Fully functional** (source-verified; not runtime-probed).

The agent can see colony condition, mite/withdrawal state, split readiness, winter risk, bloom calendar, buyer standing and the enabling tools from `get_observation`, `get_apiary_quality`, `get_bee_treatment_guard` and `get_profit_levers`.

## Evidence matrix

| Gate | Finding | Source | Evidence class |
|---|---|---|---|
| Exposed | `get_apiary_quality` registered once, domain `apiary`, phase `*` | `src/farmbench/tools/registry/foundation.ts:189-194` | source-verified |
| Exposed | `manage_bees` registered once at order 82, phase `M/A/E` | `src/farmbench/tools/livestock/apiary.ts:42-54` | source-verified |
| Exposed | `get_bee_treatment_guard` registered once at order 41, phase `*`, domain `bees` | `src/farmbench/tools/livestock/bees.ts:19-91` | source-verified |
| Reachable | no prerequisite/`available` gate on any of the three; `availableToolsForState` admits them by phase | `src/farmbench/tools/registry.ts:1054-1088` | source-verified |
| Executed | `get_apiary_quality` invokes `apiaryQuality`, a pure read of state | `src/farmbench/tools/registry/foundation.ts:778-900,1144-1157` | source-verified |
| Effective | split readiness and winter risk are computed by the same helpers the split handler and winter settlement use | `src/farmbench/engine/observe-views.ts:4426-4428`, `src/farmbench/engine/apiary-gates.ts#splitGate`, `src/farmbench/engine/bees.ts#deriveWinterRisk` | source-verified |
| Observable | observation publishes `splitReady`, `splitBlockers`, `winterRisk`, `bloomCalendar`, `miteDynamics`, `holdCountdown`, `taintReadout`, water stress and an enabling tool | `src/farmbench/engine/observe.ts:1661-1728,4484-4516` | source-verified |
| Recoverable | water-stress alert names `manage_bees action=water`; mite alert names `treat`; split alert names `split`; residue hold names `clear_honey_residue` | `src/farmbench/engine/bees.ts:842-966`, `src/farmbench/tools/livestock/registry-apiary-harvest.ts:36-59` | source-verified |
| Durable | all reads are pure projections; no state mutation | `foundation.ts:1144-1157`, `observe-views.ts` | source-verified |

## Trace

- **Public tool/action and schema.** `get_apiary_quality` is a foundation read with a generated schema whose accepted keys are the shared identity set (`colonyId`/`colony_id` via `TOOL_ARG_ALIASES`); `get_bee_treatment_guard` declares `colonyId`/`colony_id`/`hiveId`, `supersOn`, `honeyKg`; `manage_bees` carries `action` plus the shared key union from `COMMON_TOOL_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts:1199-1357`).
- **Availability predicate.** None of the three tools sets `available` or `prerequisite` in the registry entries, so phase is the only gate; all are readable before any colony exists (establish guidance) and after.
- **Handler.** `get_apiary_quality` → `apiaryQuality` (foundation.ts) per colony: grade from state (`honeyGradeFromHiveState` unless a persisted grade exists), buyer standing from persisted record or `buyerStanding`, `splitGate`, `colonyWaterObservation`, `forageIndex`, `varroaSeasonFactor`, `deriveWinterRisk`.
- **Engine mutation.** None (read-only).
- **Scheduler/Night caller.** None needed for a read.
- **Persisted state and invariants.** Reads `apiary[]`, `apiaryContracts`, `apiarySeams`, climate and clock; invariants bound `miteLevel` 0..1, `placementFactor` 0..2 and `queenStatus='recovering'`↔`requeenUntilTick` (`lat.md/invariants.md:31`).
- **Observation/alert.** `Observation.apiary` is present only when colonies exist (`observe.ts:4484-4516`); `bloomCalendar` is published on observation (not on `get_apiary_quality`); `miteDynamics.predictedThresholdDay` is a hard-coded `null` (HNY-21, Low).
- **Ledger/NAV settlement.** Honey grade enters NAV as a signed book bucket (`src/farmbench/engine/scoring.ts:415-424,662-668`).
- **Repeatable/economical.** Repeat reads are free and idempotent.

## Gaps

- `get_apiary_quality` discloses `splitReady`/`splitBlockers` but no winter-risk enabling hint, although `lat.md/livestock.md:51` says both reach it "with an enabling-tool hint".
- `miteDynamics.predictedThresholdDay` is always `null` in both the observation and the tool (`observe-views.ts:4463-4471`, `foundation.ts:876-884`); the treatment-window threshold is also 0.3 in the tool but 0.25 (`WINTER_RISK_MITE_THRESHOLD`) in the observation.
