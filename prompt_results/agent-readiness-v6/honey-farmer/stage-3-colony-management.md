# Stage 3 — Colony management (honey)

**Stage verdict:** Partially functional.

**Scope:** `manage_bees feed/water/treat/requeen/split/reposition`, `stand_upkeep`; inventory units, calibrated Varroa cost/efficacy, honey condemnation, withdrawal, queen recovery, split strength/id uniqueness, move stress, winter loss and rejection recovery.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/livestock/registry-livestock-bees.ts#manageBees`, `src/farmbench/tools/livestock/registry-apiary-upkeep.ts#manageApiaryUpkeep` | source-verified | Care/upkeep registered. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#exportToolSchemas` | source-verified | Exposed. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Cash/phase gate. |
| Handler | `src/farmbench/engine/bees.ts#updateColony` (277) | source-verified | Care state mutation. |
| Engine mutation | `src/farmbench/engine/bees.ts#resolveHoneyOversupply` (346), `#deriveSplitReady` (211), `src/farmbench/engine/apiary-quality.ts#geographyForageFactor` (512) | source-verified | Varroa/split/forage effects. |
| Scheduler / Night caller | `src/farmbench/engine/bees.ts#createApiarySystem` (708) | source-verified | Winter/mite night effects. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-foundation.ts:456` | source-verified | Colony id invariants. |
| Observation | `src/farmbench/engine/observe-views.ts:639-700` | source-verified | Mite/withdrawal/split alerts. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified | Feed/treatment costs post. |

## Positive path

Feed, water, treatment, requeening, splits and repositioning mutate persisted colony state; mite load, honey withdrawal and winter ration are consumed by the nightly bee system.

## Negative / guard path

`plan_move` writes `NOTICE-HIVE-MOVE-${colonyId}-${yearIndex}-${day}` (`registry-apiary-upkeep.ts:262`) with no unique component, so two same-day moves for one colony collide. Split ids are source-verified but not runtime-probed here.

## Findings

- HNY-02 (Critical): duplicate hive-move notice ids — [findings-and-fixes.md](findings-and-fixes.md).
