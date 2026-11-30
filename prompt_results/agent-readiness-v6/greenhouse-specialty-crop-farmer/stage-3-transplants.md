# Transplants — greenhouse specialty crop farmer

**Verdict: Partially functional — batch selection fields hidden (GRH-05).** Evidence: source-verified (runtime not re-probed).

## Evidence matrix

| Gate / claim | Current source | Status | Evidence |
|---|---|---|---|
| Exposed | `raise_transplants`, `plant_transplants`, normal `plant_field` | registries live | source-verified |
| Executed | `raiseTransplants:121`, `useTransplantBatch:206` | consumed once at completion | source-verified |
| Gates | crop compatibility, batch dating/expiry, cell/capacity limits | live | source-verified |
| Bonus | establishment bonus reaches `applyCropWorkOrderCompletion` | live | source-verified |
| Disclosure | `transplantAlerts` (`greenhouse.ts:227`); no field-status expiry (GRH-05) | partial | source-verified |

## Trace

A ready batch is consumed once with a capped establishment bonus through normal planting settlement; the residual gap is that expiry/cells are not in field status (GRH-05).

## How to fix

Publish `expiryDay`/`cellsRemaining`/`compatibleCrops` and include them in expiry rejection data.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — GRH-05 remains open in current source. Current relevant symbols: `src/farmbench/engine/postharvest.ts#postharvestProduceGrade`. Historical stage analysis above is retained; no runtime probe was run.
