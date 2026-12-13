# Gate 4 - Propagating

Verdict: **Functional with a noted coupling limit.** Bloom spray reaches hives and neighbours through the bee-hazard path, shared holding spreads rot across lots, and pumpkin's field history reaches the next planting. No pumpkin-specific pathogen host group was found.

Audit identity: seed 1, standard ruleset, 365-day horizon (730 for history),
full observability, herd livestock detail, baseline perturbation, standard
difficulty, pragmatist stance. No runtime probe was run.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `spray_field`, `store_grain`/holding, `manage_bees`, `plant_field` (successor) |
| Registration and availability predicate | standard |
| Handler | `crop-completion-harvest.ts` (bee hazard), `market-system.ts` Night, `crop-completion.ts#applyPlantCompletion` |
| Engine mutation | bee hazard loss on the pumpkin lot; shared-bin moisture and risk indexes; successor fitness and rotation quality |
| Scheduler/Night caller | `agronomy`/`market-system` |
| Persisted state | lot risk indexes, `fieldHistory`, `weedSeedbank`, apiary |
| Observation/alert | bloom hive-hazard alert; silo/produce holding notices; rotation hints |
| Recovery action | adjust spray coverage, isolate lots, longer rotation |
| Buyer/disposal gate | grade gates |
| Ledger/NAV settlement | loss postings; successor yield |
| Source symbols | `crop-quality.ts#beeHazardYieldFactor` (0.88 when insecticide at bloom with foraging colonies); `crop-completion-harvest.ts` bloom-spray detection; `drying.ts#binMixingSpoilageShare`, `#coStoredContagionUplift`; `crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS` (no pumpkin entry); `#rotationPathogenPressure` |
| Evidence class | source-verified |

## Paths

1. Bloom insecticide with foraging colonies: harvest value factor 0.88 (pumpkin is pollination-dependent), and colony health is affected by spray/hive rules.
2. Shared holding/bin: a wet or chilled lot raises mates' risk through the co-storage stamps and mixing share; isolating the wet lot costs `CO_STORAGE_ISOLATION_COST_CENTS`.
3. Successor: pumpkin is absent from `ROTATION_PATHOGEN_HOST_GROUPS`, so its rotation pressure is same-crop-only via `rotationPathogenPressure` plus consecutive-crop penalties; a pumpkin repeat inside the interval is penalized.
4. Hives are pooled across fields (`effectiveHives`), so a neighbour's colonies raise or lower this field's coverage.

No cross-crop pathogen propagation from pumpkin was found; that is reported rather than assumed.
