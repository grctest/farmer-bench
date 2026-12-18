# Stage 8: The cooler as an enabling tool

**Stage verdict: Not functional** — evidence class **source-verified** (no runtime probe).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `build_structure`, `manage_storage action=hold_flowers`, `sell_direct`, `settle_florist_demand` are provider-visible |
| Reachable | FAIL | the advertised `hold_flowers` hint resolves to `hold_produce`, which rejects flower lots |
| Executed | PARTIAL | `holdFlowers` runs when called directly with the right action, but the hint cannot lead there |
| Effective | FAIL | both florist sale paths can settle unstored warm bunches; `sell_direct` checks only that a cooler exists |
| Observable and recoverable | FAIL | the two cooler refusal codes are unregistered, so the dispatcher reports `HARNESS_ERROR` |
| Settled and durable | PASS | cash/inventory post once when a sale is admitted |
| Repeatable and economical | NOT VERIFIED | no seeded agent loop executed |

## Trace

- **Discovery:** `src/farmbench/tools/registry.ts#availableToolsForState` admits the build/storage/market tools in `M/A/E`; `TOOL_BY_NAME` guarantees unique names; `providerVisibleTools` hides placeholders. The tools exist (source-verified).
- **Broken hint chain:** `src/farmbench/engine/enabling-tool-aliases.ts#ENABLING_TOOL_NAME_ALIASES` maps `hold_flowers → hold_produce`. `observe-alerts.ts#flowerCoolerAlerts` (line ~2676) and `#NOTICE_TOOL_BY_CODE#FLOWER_COOLER_READOUT` (line ~4525) run through `resolveEnablingTool`, producing `hold_produce`. `src/farmbench/tools/registry/observability.ts#getStorageStatus` also emits bare `hold_flowers`. `hold_produce` (`storage.ts#holdProduce`, line ~3143) requires a catalog `handling_class: 'produce'` profile via `crop-quality.ts#produceHoldingProfileForCrop`; flower ids are `ornamental`, so it returns `NON_PRODUCE_CROP`. The real handler `holdFlowers` is only reachable as `manage_storage action=hold_flowers`. `flowerEnterpriseObservation#enablingTools` uses the correct parsed reference, but observation/notice surfaces do not (FC3-HOLD-FLOWERS-ALIAS).
- **Sale gate is not a holding gate:** `src/farmbench/tools/registry/market-channels.ts` line ~799 calls `flowerCoolingGate(state)` with no `structureId` — it checks only that *some* serviceable bunch-capacity cooler exists, not that the sold lot is stored in it. `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand` (exposed as `tools/registry/diversification.ts#settle_florist_demand`) has no cooler check at all; `flowerLotHoldingFailed` returns false for a lot with no `storageStructureId`, so its harvest grade settles. An agent can bypass cold storage entirely (FC3-UNHELD-BUNCH-SALE).
- **Wrong next step on refusal:** `holdFlowers` overwrites the gate's precise `build_structure`/`repair_structure` hint with `hold_flowers` (FC3-HINT-OVERRIDE); `flowerCoolerCapacityGate`'s over-capacity hint is `sell_product`.
- **Dispatcher fault:** `COOLER_FULL` and `COOLING_REQUIRED` are emitted by these handlers but absent from `tool-codes.ts`, so `dispatcher.ts#invokeToolCore` line ~1575 converts every legitimate refusal into `HARNESS_ERROR` and records a harness fault (FC3-COOLER-CODES-UNREGISTERED).
- **Observation disclosure:** `buildObservation` has no consolidated cooler view; `flowerCoolerAlerts` only reports failed/full states and `get_storage_status` reports lot-level setpoints (FC3-OBSERVATION-GAP, stage 10).

## Entity-specific checks

- `availableToolsForState` and `buildObservation` disclose cooler/capacity/setpoints/load/next tool: **partial** (alerts + lot readout only).
- Downstream grade/sale tools require a working cooler: **partial** (`sell_direct` requires existence only; demand path none).
- Warm, over-capacity or failed store refused: **handler yes / dispatcher no** (unregistered codes).
- A cooler that can be built but never gates a sale: **effectively yes for the demand outlet and for unstored lots** (High).

## Findings

- FC3-HOLD-FLOWERS-ALIAS (High), FC3-UNHELD-BUNCH-SALE (High), FC3-COOLER-CODES-UNREGISTERED (Critical), FC3-HINT-OVERRIDE (Medium), FC3-OBSERVATION-GAP (Medium). See [findings-and-fixes.md](findings-and-fixes.md).

Back to the [pack index](README.md).
