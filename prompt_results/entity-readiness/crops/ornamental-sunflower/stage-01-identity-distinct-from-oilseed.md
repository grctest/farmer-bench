# Stage 1 — Identity — distinct from oilseed `sunflower` — Partially functional

**Verdict: Partially functional.** Claims are **source-verified** from direct reads of current source; dispatcher-path claims are `runtime-probed: NOT RUN`. Prior folder text is `committed-artifact` only.

## Evidence matrix

| Claim | Source symbol | Evidence class | Gate | Notes |
|---|---|---|---|---|
| Distinct id now exists — absence premise resolved | catalog/schemas.ts:60,68; sunflower_flowers.json | source-verified | Exposed | Critical absence finding removed. |
| No SEED_BUSHEL_CROP or price alias | seed-populations.ts:89-98; market-sale-paths.ts#bushelOnlyLotBlock; flower-contract.ts#isFlowerCropId | source-verified | Executed | Oilseed bushel logic cannot reach stems. |
| Name/cut count differ from prompt | sunflower_flowers.json#name/#cutting/#gdd/#base_price | source-verified | Observable | Catalog authoritative. |

## Complete trace

- **exposed** — `TOOL_REGISTRY` (src/farmbench/tools/registry.ts:579), `providerVisibleTools` (:741), `exportToolSchemas` (:807), `availableToolsForState` (:715), `normalizeToolArgKeys` (registry-types.ts:357), `validateToolArgs` (runner/tool-validation.ts:43), `invokeTool` (runner/dispatcher.ts:901) — source-verified.
- **reachable** — `availableToolsForState` (registry.ts:715) filters by phase/domain/state; args normalized/validated before handlers — source-verified.
- **executed** — `invokeToolCore` (dispatcher.ts:985) → handler → engine mutation → scheduler (engine/scheduler/index.ts) → Night (`runTick`, engine/tick.ts:80) — source-verified; runtime-probed NOT RUN.
- **effective** — Closed flower identity set rejects oilseed — source-verified.
- **observable** — `buildObservation` (engine/observe.ts:2702), `get_field_status` (tools/registry/observability.ts:441), `get_crop_guide` (:1480) — source-verified.
- **settled** — `postLedgerEntry` (engine/ledger.ts:141), `scoreFarmRun` (engine/scoring.ts:968), `assertStateInvariants` (engine/state/invariants.ts:115) — source-verified.
- **repeatable** — No fixed-seed dispatcher probe was run (no operator authorization); second-cycle and terminal-state claims are `runtime-probed: NOT RUN`.

## Stage findings

- OS-02 (Low): stale prompt identity.
