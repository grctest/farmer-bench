# Stage 3: Refuge — seed-supply and refuge farmer

## Stage verdict

Not functional (gate unreachable) — source-verified M-64-2/M-64-3.

## Scope

Order-time `refugeAcres`/`refugeTotalAcres` validation and the planting-side refuge gate; persisted evidence, required share, shortfall codes and recovery.

## Evidence matrix

| Gate | Current source | Evidence |
|---|---|---|
| Exposed | Refuge args admitted by `order_input` schema | source-verified |
| Reachable | **Blocked:** no programme document carries `refuge`, so no requirement attaches; no planting registration calls the check | source-verified |
| Executed | `seedOrderRefugeCheck` math and result codes exist but cannot be reached from a signed programme | source-verified |
| Effective | `refugeComplianceMet` computes share, but no persisted evidence seam consumes it at planting | source-verified |
| Observable | `SEED_REFUGE_SHORTFALL` notice claims a planting-side block | source-verified |
| Settled | No refuge gate posts at planting | source-verified |
| Repeatable | N/A (unreachable) | source-verified |

## Positive path (engine only)

Given a signed refuge programme, `seedOrderRefugeCheck` returns `REFUGE_SHORTFALL` below the published share.

## Negative / guard path

**M-64-2:** `programmeRequiresRefuge` always false because no document list contains `refuge`. **M-64-3:** the notice's claimed planting-side block is not implemented; a shortfall order can plant.

## Exact source citations

- src/farmbench/engine/input-market.ts#programmeRequiresRefuge#refugeRequirementForSeedProduct#seedOrderRefugeCheck#SEED_REFUGE_SHORTFALL
- src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS#refugeComplianceMet#REFUGE_REQUIRED_PCT
- src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder

## Evidence labels

**source-verified** throughout; no **runtime-probed** claim.

## Stage-specific findings

- **M-64-2 (Medium):** no refuge programme document.
- **M-64-3 (Medium):** false planting-side notice.
