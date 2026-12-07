# Stage 4 — Harvest

Tool: `harvest_field` (`*`). Setup: seed 42, current ruleset, "standard diversified farm", 365 days; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence class | Source |
| --- | --- | --- | --- |
| Exposed | `harvest_field` registered; potato yield unit is `cwt/ac` and sale unit `cwt` in catalog | source-verified | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`; `src/farmbench/catalog/data/crops/potato.json:61,66` |
| Reachable | Mature, trafficable field; frost-sensitive harvest needs explicit override | source-verified | `src/farmbench/engine/weather.ts#frostHarvestGate`; `lat.md/crop-operations.md` |
| Executed | `applyCropWorkOrderCompletion`/`crop-completion-harvest` → `harvestToInventory` mints the lot | source-verified | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`; `src/farmbench/engine/harvest.ts#harvestToInventory:811` |
| Effective | `harvestQualityOverlay` attaches potato cure/sugar-beet quality and storage fields to the harvested lot | source-verified | `src/farmbench/engine/crop-quality.ts#harvestQualityOverlay:809`; callers `crop-completion-harvest.ts:667`, `crop-zone-commit.ts:462`, `forage.ts:1057` |
| Observable/recoverable | Header mismatch, rock ingestion, combine loss are reported and priced | source-verified | `lat.md/crop-operations.md#Harvest losses and field history` |
| Settled/durable | Lot persisted with grade/quantity/value and `storageQuality`; invariant-checked | source-verified (design) | `src/farmbench/engine/state/storage-state.ts:270` |
| Repeatable/economical | Harvest horizon per crop; winter wheat has an explicit long horizon; root crops fit 365 | source-verified | `lat.md/crop-operations.md#Hauling and storage` |

## Trace

- **Tool/schema:** harvest with settings/header and zone scope; validated per-order settings.
- **Registration/availability:** phase-free; work-window and maturity gated.
- **Handler:** harvest work-order completion → `harvestToInventory`.
- **Engine mutation:** crop stand settled, inventory lot minted, nutrients exported.
- **Scheduler/Night caller:** scheduler; Night regrades stored lots afterward.
- **Persisted state/invariants:** inventory lot + `storageQuality` (storability, curingDays, stored day/year), field history.
- **Observation/alert:** harvest reports, moisture/loss notices.
- **Ledger/NAV:** crop inventory value enters NAV; no separate sale here.
- **Source symbol:** `src/farmbench/engine/crop-quality.ts#potatoCureOutcome`, `src/farmbench/engine/crop-quality.ts#sugarBeetQuality`, `src/farmbench/engine/harvest.ts#harvestToInventory`.

## Verdict

Technically functional on read evidence: root quality is attached to the exact harvested lot in the live harvest overlay, and units are catalogued as `cwt`. Runtime not re-probed.
