# Stage 3 — Acceptance

Evaluate `rotationAcceptance` and `yearsSinceHistoryCrop` per field and zone,
then prove which live planting/agronomy path consumes the result. Distinguish
advisory reasons from an actual gate, and check caller forgery.

Baseline (declared, not executed): seed 1 · `realism_v1` · `standard` opening ·
365-day horizon. Evidence class: **source-verified**; no runtime probe.

## Trace

| Element | Source | Live caller | Effect | Evidence |
|---|---|---|---|---|
| `yearsSinceHistoryCrop` | `field-history.ts#yearsSinceHistoryCrop`; also `crop-quality.ts#yearsSinceCrop` | `rotationAcceptance`, `collectPlantingWarnings`, `diseaseIntervalInoculum` | Returns years since the crop last appeared (or null on new ground); clamps at 0 | `source-verified` |
| `rotationAcceptance` | `field-history.ts#rotationAcceptance` (line 153) | `registry-work-order-planting.ts:1569` (**only** when `policy === 'strict'`), `crop-zones.ts#rotationPenaltyForZone` (zero src callers), `_elysia` dashboard `fieldHistoryView` | Default `policy: 'advisory'`: `accepted: true` always, priced `penaltyFactor = max(0.7, 1 − intervalPenalty − consecutivePenalty)`; with `policy:'strict'` returns `accepted:false`, `code:'ROTATION_REJECTED'`, `enablingTool:'plant_field'`, `advice`, `waitUntilYearIndex`, `alternativeCropId` | `source-verified` |
| Strict policy source | `strictPolicyFromInput(input, 'rotationPolicy')` (`registry-work-orders.ts:138`) | `plant_field` handler at `registry-work-order-planting.ts:1564` | Reads `strictPolicy`/`strict`/`strict_policy` then `rotationPolicy`; **all rejected by the closed `plant_field` schema** (`schemaWithExtraArgs` has none of them) — the strict gate is unreachable from the provider (R-01) | `source-verified` (validateToolArgs evaluation) |
| `plantingRotationQuality` | `field-history.ts:662` | `registry-work-order-planting.ts:1598` (whole-field), `:2173` (zoned) | Zoned fields with `zoneHistories` → `zonedRotationPenaltyFactor` (acre-weighted); otherwise `rotationAcceptance(...).penaltyFactor × legumePredecessorQualityCredit`; feeds `seedQuality = min(1, predictedSeedQuality × rotationQuality)` → `yieldPotential` (both whole-field and `plantZone` paths) | `source-verified` |
| `rotationAcceptance` per zone | `crop-zones.ts#rotationPenaltyForZone`; `field-history.ts#rotationPenaltyForFieldZone` / `zonedRotationPenaltyFactor` | `rotationPenaltyForFieldZone` and `zonedRotationPenaltyFactor` are called from `agronomy.ts` daily quality; `rotationPenaltyForZone` has no `src/` caller (R-12) | Zone series keyed by `fieldId:zoneId`, bounded to 4 seasons; newest record per year | `source-verified` |
| Audit of caller-forged history | Types | `FieldHistoryEntry` is engine-owned; `record_crop_plan`/`record_farm_plan`/`set_tillage_system` cannot write `fieldHistory`; planting warns but never persists a caller history | No public tool writes history directly; only harvest and the planting carry-over marker do | `source-verified` |

## Advisory versus gate

- **Gate (live):** only `rotationAcceptance({..., policy:'strict'})`. It is
  reached by `createPlantingWorkOrder` only when `rotationPolicy` resolves to
  `'strict'`, which the public closed schema cannot express — so in practice the
  live public loop is **advisory** (R-01).
- **Priced consequence (live):** the acceptance `penaltyFactor` is consumed by
  `plantingRotationQuality` into `seedQuality` → yield potential, and
  `rotationPenaltyForFieldZone` is consumed by the agronomy daily
  `managementQuality` (see `stage-5-penalties.md`).
- **Reasons:** `reasons[]` are returned at planting and in the dashboard view;
  the same facts are not in `get_field_status`/`get_observation`, so an agent
  must call `plant_field` to discover the accepted/strict verdict. A refused
  planting (strict, if reachable) returns the enabling tool and a
  non-destructive state (state is returned unchanged).

## Gate assessment

- **Exposed:** yes — `rotationAcceptance` is in the engine+public barrel.
- **Reachable:** the strict gate is **not** reachable from the provider surface
  (R-01). The advisory verdict is reachable.
- **Executed:** `plantingRotationQuality` runs in both whole-field and zoned
  planting; `rotationPenaltyForFieldZone` runs in the zone daily agronomy pass.
- **Effective:** tight rotations price yield potential and daily quality; no
  planting is refused under the default policy.
- **Observable/recoverable:** refusal codes are specific and non-destructive when
  reached; `waitUntilYearIndex` and `alternativeCropId` are published; the
  advisory reasons are not surfaced by read tools before a planting attempt.
- **Settled/durable:** no new cash postings from acceptance itself; the
  acceptance `penaltyFactor` persists only through the stand's `seedQuality`;
  history survives the next tick.

**Stage verdict:** partially functional — the acceptance mechanic is live but the
hard gate cannot be engaged through the public schema (R-01); zone history is
hidden (R-03). No runtime claim.


---

**Post-remediation status (2026-12-31):** findings in this stage were implemented and verified; see the Implementation status section of [findings-and-fixes.md](findings-and-fixes.md). The audit trace above is preserved as the pre-remediation snapshot.
