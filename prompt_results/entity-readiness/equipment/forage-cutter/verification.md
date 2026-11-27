# Verification record — forage cutter/mower audit

## Method

1. Read every non-test Markdown file directly under `lat.md/` (excluding `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Current-map files used for intent: `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`; domain intent from `machinery-labor.md`, `scheduler.md`, `crops.md`, `crop-operations.md`, `weather.md`, `land-water.md`, `finance.md`, `events-markets.md`, `tool-domains.md`, `engineering-support` notes. `lat.md/harvest.md` and `lat.md/storage-logistics.md` do not exist; their topics are covered in `crop-operations.md`. Semantic `lat search` returned no results (no embedding key), so `lat locate`/direct reads were used. `plans/` and `deferred/` were not used for status.
2. Formed findings source-first from current `src/`; prior audits were not consulted. Traced `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/scoring → `assertStateInvariants`.
3. Ran a caller search for every named helper (`headerCoversCrop`, `machineWorkRateFactor`, `foragePriceFactor`, `forageCutWindow`, `storageCapacityAvailable`, `terminateIntercrop`, `harvestQualityOverlay`, `laidUp`, `leased`, etc.). An unwired helper is reported as such, not treated as a loop.
4. Applied all seven gates per stage and wrote a per-stage evidence matrix with exact `file:line` symbols and an evidence label for each material claim.

## What was and was not done

| Item | Status |
|---|---|
| Read all non-test `lat.md/*.md`, README, CHANGELOG | Done |
| Source-first findings from current `src/` | Done |
| Direct `node`/`bun` static reads of catalog JSON and TS | Done |
| `lat search` | Attempted; no results (no embedding key) |
| `lat check` | Run at task close (does not modify `lat.md/`) |
| `bun test` | Not run (explicitly out of contract) |
| Full `check` chain | Not run (explicitly out of contract) |
| Live model provider | Not used |
| Public-dispatcher probe | Not authorized; runtime marked **not re-probed** |
| Source/test/catalog/config/`lat.md/` modification | None |
| Sibling audit folders | Untouched |

## Evidence labels

- **source-verified** — read directly from current `src/farmbench/...` or `catalog/data/...` during this audit. All stage matrix rows and all findings are in this class.
- **committed-artifact** — dated project snapshot (`README.md`, `CHANGELOG.md`, `lat.md/*.md`). Used for intent and baseline context only; not proof of today's runtime behavior.
- **runtime-probed** — none. No dispatcher call, no full-season run, no live provider call.
- **historical** — prior audit families; not used to establish status.

No material claim in these documents asserts runtime success. Source arithmetic is used only to show absence of callers, dead guards and unreachable paths (e.g. no catalog header covering `alfalfa`/`cover_mix`; no caller of `foragePriceFactor`).

## Persona / frame used for any arithmetic

Seed **3**, ruleset **standard**, shipped default opening scenario (no cutter in `starting_fleet`), horizon 365 days / 1460 ticks, available 75 hp utility tractor at condition 65 / 3200 h. Seed selection follows the committed reference's profitable seed; it is not evidence of cutter profitability. Used-condition arithmetic (`machineWorkRateFactor(58)=0.86`, `breakdownHazard(58,10)=0.073`, resale `630,000×58/100=365,400¢`) is source-derived, not probed.

## Trace boundary summary

- Tool surface: `tools/registry.ts#TOOL_REGISTRY` (380), `#TOOL_BY_NAME` (432), `#availableToolsForState` (498), `#providerVisibleTools` (520), `#exportToolSchemas` (586).
- Dispatch: `runner/dispatcher.ts#invokeTool` (798), validation at 1169, normalization at 1387 via `tools/registry-types.ts#normalizeToolArgKeys` (276).
- Catalog: `catalog/equipment.ts#parseEquipmentCatalog` (164), `#EQUIPMENT_OPERATIONS` (8); `catalog/data/equipment.json:626-656`.
- Machinery math: `engine/machinery.ts` (wear 175, hazard 201, rate 214, grounding 401, configure 463, crop scope 527, repair 554/585, resale 266, auction 1195/1300, fuel 971, cold 998/1011).
- Tick systems: `engine/machinery-system.ts#createMachinerySystem` (144), `#applyCalibrationConsequences` (620), `#applyCombineLoss` (736), `#applyMachineLayUp` (990), `#applyMachineColdExposure` (1064), `#runScheduledMaintenance` (1139).
- Scheduler: `engine/scheduler/index.ts` (540-839), `engine/scheduler/machine-capability.ts#machineCapabilityVerdict` (68), `scheduler/work-orders.ts#WORK_ORDER_OPERATIONS` (16), `#boundMachineIds` (1317).
- Work-order tools: `tools/registry-work-orders.ts#createOperationWorkOrder` (184), `#maybeActivateCropWorkOrder` (1453), `tools/registry-work-order-activation.ts` (800-884), `tools/registry-work-order-forage.ts` (29-171).
- Crop/forage: `engine/forage.ts` (29-36, 304-333, 448-560, 598-661), `engine/harvest.ts#foragePriceFactor` (385), `engine/crop-quality.ts#harvestQualityOverlay` (376), `engine/crop-completion.ts:905`, `engine/crop-operations.ts#applyCoverTermination` (963), `engine/intercropping.ts#terminateIntercrop` (354), `engine/storage-logistics.ts#storageCapacityAvailable` (229).
- Settlement: `engine/ledger.ts#postLedgerEntry`, `engine/effects.ts#applyEffects`, `engine/scoring.ts:461-464`, `engine/state/invariants.ts#assertStateInvariants`.

## Verdict accounting

| Stage | Verdict |
|---|---|
| 1 Identity/catalog | Fully functional |
| 2 Acquisition | Partially functional |
| 3 Work/compatibility | Partially functional |
| 4 Field conditions | Fully functional |
| 5 Settings/calibration | Partially functional |
| 6 Operation/capacity/refuel | Partially functional |
| 7 Wear/service/breakdown | Fully functional |
| 8 Repair/parts | Fully functional |
| 9 Lay-up/cold start | Partially functional |
| 10 Crop interaction | Partially functional |
| 11 Resale/auction/NAV | Fully functional |
| 12 Failure/recovery | Partially functional |
| 13 Profit/repeatability | Not verifiable |

Overall: **Partially functional**. Technical support: partially supported (wired core loop with dead/soft seams). Economic result: **not verifiable** (premium unwired; no runtime season; no entity-specific profit measurement). Findings: Critical 1, High 5, Medium 6, Low 3.
