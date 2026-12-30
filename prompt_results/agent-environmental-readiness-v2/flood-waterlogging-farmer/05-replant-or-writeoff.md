# 5. Replant or write-off

**Question:** do drowned stands trigger a real replant or abandonment settlement?

## Design intent

`lat.md/crops.md` (`#Crop development`) says the ordered kill verdict (`evaluateCropKillGates`) is shared by whole-field and zoned stands; a `failed` stand must be replanted or terminated. `lat.md/environmental-systems.md` and the emergency-response playbook define a `replant_squeeze` incident with `get_replant_advice`, `order_seed` and `replant_field`. The prompt's "current implementation notes" record that "no replant advice" was resolved and that `applyReplantFieldCompletion` has no production caller.

## What the code does

- Drowning: `evaluateCropKillGates` (`src/farmbench/engine/crop-kill-gates.ts:219-225`) sets `killCause: 'drown'` for young stands when WFPS ≥ 0.75, pond depth ≥ 10 mm or a flood is active. `agronomy.ts:1957` flips `stage: 'failed'`, `deathCause` and caps cumulative quality at 0.02.
- Replant advice: `get_replant_advice` (`src/farmbench/tools/registry/observability.ts:2892`) derives `replantRecommended` from `replantTriggered(crop, emergedPlants, plantingDay)` and `replantFeasible` from `replantFeasibleForDay(day, gddTarget)`. It reads persisted `stand.replantRecommended` when present.
- Replant playbook: `INCIDENT_PLAYBOOKS.replant_squeeze` (`src/farmbench/engine/emergency-response.ts:137-154`) exposes `get_replant_advice` (600c), `order_seed` (2,200c) and `replant_field` (3,200c). `order_seed` mints a 100 kg `seed-<crop>` lot; `replant_field` requires that lot, resets the stand to `planted`, sets `populationFactor`/`cumulativeQuality` to `REPLANT_YIELD_FACTOR = 0.85`, and consumes the seed.
- Normal replant: `plant_field` accepts `replant: true` and `applyPlantCompletion` allows planting a failed or `replantRecommended` stand (`src/farmbench/engine/crop-completion.ts:795-805`).
- Write-off: `terminate_crop` completion (`crop-completion.ts:1783`) removes the stand with no extra settlement (the seed/inputs are already sunk).
- `applyReplantFieldCompletion` (`src/farmbench/engine/water-operations.ts:890`) and its test-only alias `replantFieldWorkOrderAlias` are not called from any production path.

## Runtime probe (seed 1)

- Injected failed corn stand (`stage: failed, deathCause: drown`):
  - `get_replant_advice` returned `replantRecommended: false` (emergedPlants 32,000 == target), `replantFeasible: true`.
  - `open_incident kind=replant_squeeze` returned `remainingActions: ["get_replant_advice","order_seed","replant_field"]`.
  - `order_seed` created `seed-replant-0-1-corn` quantity 100.
  - `replant_field` returned `OK`; the stand became `stage: planted`, `populationFactor: 0.85`, `cumulativeQuality: 0.85`; the seed lot was consumed to 0.
  - `deathCause: 'drown'` persisted on the replanted stand.
- A real flood-tick probe (seed 1, armed flood day 3) drove an emergence stand to `stage: failed, deathCause: drown`, confirming the drowning gate.
- `applyReplantFieldCompletion` search: only `tests/unit/wire-canonical-helpers.test.ts` and the alias in the same file reference it.

## What works

- Drowning of young stands is real and sets a durable `failed` stage + `deathCause`.
- The replant playbook is exposed, priced, requires replacement seed, and genuinely resets the stand with a yield penalty and seed consumption.
- There is a normal per-field `plant_field replant: true` path for agent freedom, and `terminate` for write-off.
- A `get_replant_advice` tool now exists (former L-1 resolved at the tool-existence level).

## What is broken or missing

- **`get_replant_advice` does not recommend replant for a failed (drowned) stand.** `replantRecommended` is derived only from emergence population vs trigger, so a stand killed by flood returns `replantRecommended: false` while `replantFeasible: true`. The advice read is misleading at exactly the moment the agent needs it.
- **`applyReplantFieldCompletion` has no production caller**; `replantFieldWorkOrderAlias` is test-only. The production replant logic lives in `applyPlaybookAssetEffect` (`emergency-response.ts:205-267`). Two implementations of the same reset exist and can drift; the dead helper also has an inconsistent "first failed field" guard.
- **`replant_field` cannot target a field.** It always picks the first `stage === 'failed'` field (`state.fields.findIndex(...)`), has no `fieldId` input, and is once per incident. A flood that drowns several fields only replants one through the playbook; the rest need a new incident or the generic `plant_field replant` path.
- **Replant leaves stale `deathCause` on the new stand** (`...previous` spread in `applyPlaybookAssetEffect`).
- **No explicit write-off settlement.** Terminating a drowned stand removes it silently; there is no consolidated abandonment record or alert that distinguishes a write-off from never planting, although `terminate` is a legitimate choice.
- **`replant_squeeze` is only auto-opened by a `replant_squeeze` event**, not by a flood that drowns a stand. A natural flood opens only a `flood` incident; the agent must notice the failed stand and either use `plant_field replant` or manually open a `replant_squeeze` incident.

## Fixes

1. In `src/farmbench/tools/registry/observability.ts:2892` (`get_replant_advice`), treat `stand.stage === 'failed'` as replant-relevant: return `replantRecommended: true` (and add `failedStand: true` + `enablingTool: 'plant_field'`) regardless of emergence count.
2. Make production call `applyReplantFieldCompletion` (from the `replant_squeeze` playbook handler) or delete the dead alias and keep one implementation; add a test pinning the 0.85 factor.
3. Extend the replant action to accept `fieldId` (via `respond_to_incident` args/`assetIds` pattern) and scope the stand reset to that field; allow one replant action per failed field rather than once per incident.
4. Clear `deathCause`, `hailDamagePct`, `frostDamagePct` and stubble markers in the replanted `CropStand` object in `applyPlaybookAssetEffect`.
5. Add a `replant_due` alert on a failed stand naming `get_replant_advice` and `plant_field`, and consider auto-opening a `replant_squeeze` handoff when a flood drowns a stand.

