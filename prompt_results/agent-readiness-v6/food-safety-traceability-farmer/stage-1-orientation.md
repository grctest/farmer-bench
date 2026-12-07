# Stage 1 — Orientation

Read withdrawal countdowns, lineage, holds and enabling tools without previewing a
seeded buyer-test outcome.

## Tools

- `get_food_safety_status` → `src/farmbench/tools/registry/w3-read-tools.ts#foodSafetyStatusTool`
- `get_herd_status` → `src/farmbench/tools/registry/foundation.ts#herdStatus`
- `get_observation` → `src/farmbench/engine/observe.ts#buildObservation`

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | each tool registered once, provider-visible | source-verified |
| Reachable | read-only, no prerequisites | source-verified |
| Executed | handlers project persisted herd/treatment/lot state | source-verified |
| Effective | withdrawal ticks shown via `withdrawalTicksRemaining` (`livestock-health.ts:174-182`) | source-verified |
| Observable | alerts carry enabling tools (`observe-alerts.ts:2775-2778,3088-3158`) | source-verified |
| Settled/durable | reads state only | source-visible |

## Trace

- **Withdrawal countdown:** `withdrawalTicksRemaining` = `max(0, startedTick + withdrawalTicks - currentTick)`
  (`src/farmbench/engine/livestock-health.ts:174-182`); surfaced in `observe-views.ts:3166-3169`
  and `observe-alerts.ts:2514,3157-3158`.
- **Lineage:** `lotSourceHerdIds` (`food-safety.ts:102-129`) walks up to 8 hops over
  `sourceHerdId`/`origin.herdId`/`processedFromLotId`.
- **Buyer-test preview:** `get_food_safety_status` reports risk and withdrawal, not the
  seeded pass/fail draw; the residue draw is only rolled in `residueTestOutcome` at sale
  (`food-safety.ts:198-267`). L-37-4 (buyer-test preview) was reported fixed.

## Assessment

**Functional (source).** Withdrawal and lineage state are readable before sale and the
seeded buyer outcome is not previewable through the read tools.
